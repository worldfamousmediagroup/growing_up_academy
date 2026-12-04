import { NextResponse, type NextRequest } from "next/server";
import { serverEnv } from "@/lib/env";
import { PREVIEW_COOKIE, PREVIEW_COOKIE_MAX_AGE, previewPassword, previewToken, safeNext, sameText } from "@/lib/preview-gate";
import { takeLimit, clientIp } from "@/lib/rate-limit";

/** Checks the preview password and, if it matches, remembers this browser. */
export async function POST(request: NextRequest) {
  const form = await request.formData();
  const next = safeNext(form.get("next"));
  const password = previewPassword();
  const back = (error: string) => {
    const url = new URL("/preview-access", request.url);
    url.searchParams.set("error", error);
    url.searchParams.set("next", next);
    return NextResponse.redirect(url, 303);
  };
  if (!password) return NextResponse.redirect(new URL(next, request.url), 303);
  if (!(await takeLimit("previewAccessIp", await clientIp()))) return back("slow");

  const given = String(form.get("password") ?? "");
  const secret = serverEnv().childModeSecret;
  if (!sameText(await previewToken(given, secret), await previewToken(password, secret))) return back("wrong");

  const response = NextResponse.redirect(new URL(next, request.url), 303);
  response.cookies.set(PREVIEW_COOKIE, await previewToken(password, secret), {
    httpOnly: true,
    secure: request.nextUrl.protocol === "https:",
    sameSite: "lax",
    path: "/",
    maxAge: PREVIEW_COOKIE_MAX_AGE,
  });
  return response;
}
