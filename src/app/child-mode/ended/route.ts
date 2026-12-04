import { NextResponse, type NextRequest } from "next/server";
import { CHILD_COOKIE } from "@/lib/child-session";

/**
 * Where a device lands when its child session has ended or expired: the cookie
 * is cleared and a grown-up signs in again. Clearing it does not open anything.
 */
export function GET(request: NextRequest) {
  const response = NextResponse.redirect(new URL("/sign-in?ended=1", request.url));
  response.cookies.delete(CHILD_COOKIE);
  return response;
}
