import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { publicEnv, serverEnv } from "@/lib/env";
import { CHILD_COOKIE, decodeChildSession, isAdultOnlyPath } from "@/lib/child-session";
import { PREVIEW_COOKIE, isPreviewExempt, previewPassword, previewToken, sameText } from "@/lib/preview-gate";

/** Paths where the adult's Supabase session is refreshed. */
const SESSION_PATHS = /^\/(parent|student|admin|api)(\/|$)|^\/(sign-in|get-started)$/;

/**
 * Runs before every page request:
 * 0. On a private preview (PREVIEW_PASSWORD set), asks for the password first.
 * 1. Refreshes the adult's Supabase session cookie.
 * 2. Keeps a device in child mode out of parent, billing and admin areas.
 *    (In child mode the parent is signed out, so there is no adult session to refresh.)
 * These are fast, optimistic checks; every page and action checks again on the server.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const password = previewPassword();
  if (password && !isPreviewExempt(pathname)) {
    const expected = await previewToken(password, serverEnv().childModeSecret);
    const given = request.cookies.get(PREVIEW_COOKIE)?.value ?? "";
    if (!sameText(given, expected)) {
      if (pathname.startsWith("/api/")) return new NextResponse("Private preview", { status: 401 });
      const url = request.nextUrl.clone();
      url.pathname = "/preview-access";
      url.search = "";
      url.searchParams.set("next", pathname + request.nextUrl.search);
      return NextResponse.redirect(url);
    }
  }
  if (!SESSION_PATHS.test(pathname)) return NextResponse.next();

  // A genuine child cookie means this device is in child mode. Whether the
  // session is still open is decided on the server, by the database.
  const child = decodeChildSession(request.cookies.get(CHILD_COOKIE)?.value, serverEnv().childModeSecret);
  if (child && isAdultOnlyPath(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/student/grown-up";
    url.search = "";
    return NextResponse.redirect(url);
  }

  // Child mode means no grown-up is signed in on this device. A page load in
  // the child area clears any Supabase sign-in cookie left behind (for example
  // one re-set by a request that was still in flight when the parent handed
  // over the device). Server actions (POST) are left alone: the grown-up exit
  // signs a parent in from /student/grown-up.
  if (child && request.method === "GET" && (pathname === "/student" || pathname.startsWith("/student/"))) {
    const cleared = NextResponse.next({ request });
    for (const { name } of request.cookies.getAll()) if (name.startsWith("sb-")) cleared.cookies.delete(name);
    return cleared;
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(publicEnv.supabaseUrl, publicEnv.supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(toSet) {
        for (const { name, value } of toSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of toSet) response.cookies.set(name, value, options);
      },
    },
  });
  await supabase.auth.getUser();
  return response;
}

export const config = {
  // Every page except Next's own files and static files (anything with a file extension).
  matcher: ["/((?!_next/|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico|woff2?|txt|webmanifest)$).*)"],
};
