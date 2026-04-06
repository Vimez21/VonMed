import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { sanitizeNextPath } from "@/utils/auth";

const supportedOtpTypes = new Set<EmailOtpType>([
  "signup",
  "recovery",
  "invite",
  "email",
  "email_change",
]);

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const tokenHash = requestUrl.searchParams.get("token_hash");
  const otpType = requestUrl.searchParams.get("type") as EmailOtpType | null;
  const nextPath = sanitizeNextPath(
    requestUrl.searchParams.get("next"),
    "/dashboard",
  );

  if (!tokenHash || !otpType || !supportedOtpTypes.has(otpType)) {
    return NextResponse.redirect(
      new URL("/auth?error=invalid-confirmation", requestUrl.origin),
    );
  }

  const supabase = await createClient();

  if (!supabase) {
    return NextResponse.redirect(
      new URL("/auth?error=configure-supabase", requestUrl.origin),
    );
  }

  const { error } = await supabase.auth.verifyOtp({
    token_hash: tokenHash,
    type: otpType,
  });

  if (error) {
    return NextResponse.redirect(
      new URL("/auth?error=invalid-confirmation", requestUrl.origin),
    );
  }

  return NextResponse.redirect(
    new URL(`${nextPath}?success=verified`, requestUrl.origin),
  );
}
