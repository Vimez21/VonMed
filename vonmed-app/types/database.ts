export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      consultations: {
        Row: {
          channel: string;
          chief_complaint: string;
          created_at: string;
          doctor_id: string | null;
          follow_up_at: string | null;
          id: string;
          notes: string | null;
          patient_id: string;
          plan_id: string | null;
          scheduled_for: string | null;
          source: string;
          status:
            | "new"
            | "triage"
            | "awaiting_images"
            | "in_review"
            | "follow_up"
            | "closed";
          updated_at: string;
        };
        Insert: {
          channel?: string;
          chief_complaint: string;
          created_at?: string;
          doctor_id?: string | null;
          follow_up_at?: string | null;
          id?: string;
          notes?: string | null;
          patient_id: string;
          plan_id?: string | null;
          scheduled_for?: string | null;
          source?: string;
          status?:
            | "new"
            | "triage"
            | "awaiting_images"
            | "in_review"
            | "follow_up"
            | "closed";
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["consultations"]["Insert"]>;
        Relationships: [];
      };
      doctors: {
        Row: {
          availability: Json;
          bio: string | null;
          created_at: string;
          crm: string;
          id: string;
          specialty: string;
          user_id: string;
        };
        Insert: {
          availability?: Json;
          bio?: string | null;
          created_at?: string;
          crm: string;
          id?: string;
          specialty: string;
          user_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["doctors"]["Insert"]>;
        Relationships: [];
      };
      images: {
        Row: {
          consultation_id: string;
          created_at: string;
          id: string;
          metadata: Json;
          quality_score: number;
          storage_path: string;
          type: "skin" | "throat" | "eye" | "edema" | "exam" | "other";
          url: string;
          user_id: string;
        };
        Insert: {
          consultation_id: string;
          created_at?: string;
          id?: string;
          metadata?: Json;
          quality_score?: number;
          storage_path: string;
          type?: "skin" | "throat" | "eye" | "edema" | "exam" | "other";
          url: string;
          user_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["images"]["Insert"]>;
        Relationships: [];
      };
      messages: {
        Row: {
          body: string;
          consultation_id: string;
          created_at: string;
          id: string;
          metadata: Json;
          message_type: "text" | "image" | "system" | "ai";
          sender_id: string;
        };
        Insert: {
          body: string;
          consultation_id: string;
          created_at?: string;
          id?: string;
          metadata?: Json;
          message_type?: "text" | "image" | "system" | "ai";
          sender_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["messages"]["Insert"]>;
        Relationships: [];
      };
      plans: {
        Row: {
          billing_interval: "one_time" | "monthly";
          code: string;
          created_at: string;
          description: string;
          features: Json;
          id: string;
          is_active: boolean;
          name: string;
          price_cents: number;
        };
        Insert: {
          billing_interval?: "one_time" | "monthly";
          code: string;
          created_at?: string;
          description: string;
          features?: Json;
          id?: string;
          is_active?: boolean;
          name: string;
          price_cents: number;
        };
        Update: Partial<Database["public"]["Tables"]["plans"]["Insert"]>;
        Relationships: [];
      };
      users: {
        Row: {
          active_plan_id: string | null;
          avatar_url: string | null;
          created_at: string;
          email: string;
          full_name: string;
          id: string;
          role: "patient" | "doctor" | "admin";
          updated_at: string;
          whatsapp: string | null;
        };
        Insert: {
          active_plan_id?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          email: string;
          full_name: string;
          id: string;
          role?: "patient" | "doctor" | "admin";
          updated_at?: string;
          whatsapp?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["users"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_consultation_participant: {
        Args: {
          target_consultation_id: string;
        };
        Returns: boolean;
      };
    };
    Enums: {
      app_role: "patient" | "doctor" | "admin";
      billing_interval: "one_time" | "monthly";
      consultation_status:
        | "new"
        | "triage"
        | "awaiting_images"
        | "in_review"
        | "follow_up"
        | "closed";
      image_type: "skin" | "throat" | "eye" | "edema" | "exam" | "other";
      message_type: "text" | "image" | "system" | "ai";
    };
    CompositeTypes: Record<string, never>;
  };
};
