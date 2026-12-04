import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

/** Email links (sign-up confirmation, password reset) land here and become a session. */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const code = searchParams.get("code");
  const nextParam = searchParams.get("next") ?? "/parent";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/parent";
  const supabase = await createClient();

  let ok = false;
  if (tokenHash && type) ok = !(await supabase.auth.verifyOtp({ type, token_hash: tokenHash })).error;
  else if (code) ok = !(await supabase.auth.exchangeCodeForSession(code)).error;

  const url = request.nextUrl.clone();
  url.search = "";
  url.pathname = ok ? next : "/sign-in";
  if (!ok) url.searchParams.set("error", "link");
  return NextResponse.redirect(url);
}
