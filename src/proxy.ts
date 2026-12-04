import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { publicEnv, serverEnv } from "@/lib/env";
import { CHILD_COOKIE, decodeChildSession, isAdultOnlyPath } from "@/lib/child-session";

/**
 * Runs before every page request:
 * 1. Refreshes the adult's Supabase session cookie.
 * 2. Keeps a device in child mode out of parent, billing and admin areas.
 *    (In child mode the parent is signed out, so there is no adult session to refresh.)
 * These are fast, optimistic checks; every page and action checks again on the server.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  // A genuine child cookie means this device is in child mode. Whether the
  // session is still open is decided on the server, by the database.
  const child = decodeChildSession(request.cookies.get(CHILD_COOKIE)?.value, serverEnv().childModeSecret);
  if (child && isAdultOnlyPath(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/student/grown-up";
    url.search = "";
    return NextResponse.redirect(url);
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
  matcher: ["/parent/:path*", "/student/:path*", "/admin/:path*", "/api/:path*", "/sign-in", "/get-started"],
};
