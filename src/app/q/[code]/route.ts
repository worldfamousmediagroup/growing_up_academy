import { NextResponse, type NextRequest } from "next/server";
import { createPublicClient } from "@/lib/supabase/server";

/**
 * Permanent QR code links printed in books, e.g. /q/b1. The destination is
 * managed in the admin center, so printed codes never need to change.
 * Only an anonymous scan count is recorded.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const fallback = new URL("/books", request.url);
  if (!/^[a-z0-9-]{2,40}$/.test(code)) return NextResponse.redirect(fallback, 302);
  const { data } = await createPublicClient().rpc("resolve_qr", { scan_code: code });
  const destination = typeof data === "string" && data.startsWith("/") && !data.startsWith("//") ? data : null;
  return NextResponse.redirect(new URL(destination ?? "/books", request.url), 302);
}
