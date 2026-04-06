create extension if not exists "pgcrypto";

do $$
begin
  if not exists (select 1 from pg_type where typname = 'app_role') then
    create type public.app_role as enum ('patient', 'doctor', 'admin');
  end if;

  if not exists (select 1 from pg_type where typname = 'consultation_status') then
    create type public.consultation_status as enum (
      'new',
      'triage',
      'awaiting_images',
      'in_review',
      'follow_up',
      'closed'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'message_type') then
    create type public.message_type as enum ('text', 'image', 'system', 'ai');
  end if;

  if not exists (select 1 from pg_type where typname = 'image_type') then
    create type public.image_type as enum (
      'skin',
      'throat',
      'eye',
      'edema',
      'exam',
      'other'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'billing_interval') then
    create type public.billing_interval as enum ('one_time', 'monthly');
  end if;
end
$$;

create table if not exists public.plans (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  billing_interval public.billing_interval not null default 'monthly',
  price_cents integer not null check (price_cents >= 0),
  description text not null,
  features jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.app_role not null default 'patient',
  full_name text not null,
  email text not null unique,
  whatsapp text,
  avatar_url text,
  active_plan_id uuid references public.plans (id),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.doctors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.users (id) on delete cascade,
  crm text not null unique,
  specialty text not null,
  bio text,
  availability jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.consultations (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.users (id) on delete cascade,
  doctor_id uuid references public.doctors (id) on delete set null,
  plan_id uuid references public.plans (id) on delete set null,
  status public.consultation_status not null default 'new',
  channel text not null default 'platform',
  source text not null default 'app',
  chief_complaint text not null,
  notes text,
  scheduled_for timestamptz,
  follow_up_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  consultation_id uuid not null references public.consultations (id) on delete cascade,
  sender_id uuid not null references public.users (id) on delete cascade,
  body text not null,
  message_type public.message_type not null default 'text',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.images (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  consultation_id uuid not null references public.consultations (id) on delete cascade,
  url text not null,
  storage_path text not null unique,
  type public.image_type not null default 'other',
  quality_score integer not null default 0 check (quality_score between 0 and 100),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists consultations_patient_id_idx on public.consultations (patient_id, created_at desc);
create index if not exists consultations_doctor_id_idx on public.consultations (doctor_id, created_at desc);
create index if not exists messages_consultation_id_idx on public.messages (consultation_id, created_at asc);
create index if not exists images_consultation_id_idx on public.images (consultation_id, created_at desc);
create index if not exists images_user_id_idx on public.images (user_id, created_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists users_set_updated_at on public.users;
create trigger users_set_updated_at
before update on public.users
for each row
execute function public.set_updated_at();

drop trigger if exists consultations_set_updated_at on public.consultations;
create trigger consultations_set_updated_at
before update on public.consultations
for each row
execute function public.set_updated_at();

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  incoming_role public.app_role;
begin
  incoming_role = coalesce((new.raw_user_meta_data ->> 'role')::public.app_role, 'patient');

  insert into public.users (id, role, full_name, email, whatsapp)
  values (
    new.id,
    incoming_role,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    new.email,
    new.raw_user_meta_data ->> 'whatsapp'
  )
  on conflict (id) do update
    set role = excluded.role,
        full_name = excluded.full_name,
        email = excluded.email,
        whatsapp = excluded.whatsapp;

  if incoming_role = 'doctor' then
    insert into public.doctors (user_id, crm, specialty, bio)
    values (
      new.id,
      coalesce(new.raw_user_meta_data ->> 'crm', 'PENDENTE'),
      coalesce(new.raw_user_meta_data ->> 'specialty', 'Clínica Geral'),
      'Perfil clínico inicial criado automaticamente.'
    )
    on conflict (user_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_auth_user();

alter table public.users enable row level security;
alter table public.doctors enable row level security;
alter table public.consultations enable row level security;
alter table public.messages enable row level security;
alter table public.images enable row level security;
alter table public.plans enable row level security;

create or replace function public.is_consultation_participant(target_consultation_id uuid)
returns boolean
language sql
stable
as $$
  select exists (
    select 1
    from public.consultations consultations
    left join public.doctors doctors on doctors.id = consultations.doctor_id
    where consultations.id = target_consultation_id
      and (
        consultations.patient_id = auth.uid()
        or doctors.user_id = auth.uid()
      )
  );
$$;

drop policy if exists "plans readable by authenticated users" on public.plans;
create policy "plans readable by authenticated users"
on public.plans
for select
to authenticated
using (true);

drop policy if exists "users can read own profile" on public.users;
create policy "users can read own profile"
on public.users
for select
to authenticated
using (
  id = auth.uid()
  or (
    role = 'patient'
    and exists (
      select 1
      from public.consultations consultations
      left join public.doctors doctors on doctors.id = consultations.doctor_id
      where consultations.patient_id = users.id
        and doctors.user_id = auth.uid()
    )
  )
);

drop policy if exists "users can update own profile" on public.users;
create policy "users can update own profile"
on public.users
for update
to authenticated
using (id = auth.uid())
with check (id = auth.uid());

drop policy if exists "doctors visible to authenticated users" on public.doctors;
create policy "doctors visible to authenticated users"
on public.doctors
for select
to authenticated
using (true);

drop policy if exists "consultations visible to participants" on public.consultations;
create policy "consultations visible to participants"
on public.consultations
for select
to authenticated
using (
  patient_id = auth.uid()
  or exists (
    select 1 from public.doctors doctors
    where doctors.id = consultations.doctor_id
      and doctors.user_id = auth.uid()
  )
);

drop policy if exists "patients can create consultations" on public.consultations;
create policy "patients can create consultations"
on public.consultations
for insert
to authenticated
with check (patient_id = auth.uid());

drop policy if exists "participants can update consultations" on public.consultations;
create policy "participants can update consultations"
on public.consultations
for update
to authenticated
using (public.is_consultation_participant(id))
with check (public.is_consultation_participant(id));

drop policy if exists "messages visible to participants" on public.messages;
create policy "messages visible to participants"
on public.messages
for select
to authenticated
using (public.is_consultation_participant(consultation_id));

drop policy if exists "participants can insert messages" on public.messages;
create policy "participants can insert messages"
on public.messages
for insert
to authenticated
with check (
  sender_id = auth.uid()
  and public.is_consultation_participant(consultation_id)
);

drop policy if exists "images visible to participants" on public.images;
create policy "images visible to participants"
on public.images
for select
to authenticated
using (public.is_consultation_participant(consultation_id));

drop policy if exists "participants can insert images" on public.images;
create policy "participants can insert images"
on public.images
for insert
to authenticated
with check (
  user_id = auth.uid()
  and public.is_consultation_participant(consultation_id)
);

insert into public.plans (code, name, billing_interval, price_cents, description, features)
values
  (
    'single-consultation',
    'Consulta Avulsa',
    'one_time',
    14990,
    'Atendimento clínico único com chat e análise de imagem.',
    '["1 consulta", "Chat durante 7 dias", "Análise de imagens", "Resumo com IA"]'::jsonb
  ),
  (
    'care-plus',
    'Plano Care Plus',
    'monthly',
    59990,
    'Acompanhamento contínuo com follow-up e prioridade de atendimento.',
    '["Consultas recorrentes", "Follow-up automático", "Histórico longitudinal", "Prioridade para revisão médica"]'::jsonb
  )
on conflict (code) do nothing;

insert into storage.buckets (id, name, public)
values ('consultation-images', 'consultation-images', false)
on conflict (id) do nothing;

drop policy if exists "authenticated users can read consultation images bucket" on storage.objects;
create policy "authenticated users can read consultation images bucket"
on storage.objects
for select
to authenticated
using (bucket_id = 'consultation-images');

drop policy if exists "authenticated users can upload consultation images bucket" on storage.objects;
create policy "authenticated users can upload consultation images bucket"
on storage.objects
for insert
to authenticated
with check (bucket_id = 'consultation-images');
