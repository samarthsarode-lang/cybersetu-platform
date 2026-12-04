import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifySessionToken, AUTH_COOKIE_NAME } from "./lib/auth";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const user = token ? await verifySessionToken(token) : null;

  // Protect Admin Routes
  if (pathname.startsWith("/admin")) {
    if (!user) {
      const loginUrl = new URL("/", request.url);
      loginUrl.searchParams.set("auth", "required");
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (user.role !== "ADMIN") {
      return NextResponse.redirect(new URL("/?error=unauthorized_admin", request.url));
    }
  }

  // Protect Operator Routes
  if (pathname.startsWith("/operator")) {
    if (!user) {
      const loginUrl = new URL("/", request.url);
      loginUrl.searchParams.set("auth", "required");
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (user.role !== "ADMIN" && user.role !== "OPERATOR") {
      return NextResponse.redirect(new URL("/?error=unauthorized_operator", request.url));
    }
  }

  // Protect Customer Orders & Applications
  if (pathname.startsWith("/dashboard") || pathname.startsWith("/apply")) {
    if (!user) {
      const loginUrl = new URL("/", request.url);
      loginUrl.searchParams.set("auth", "required");
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  // Set response headers for user context if authenticated
  const response = NextResponse.next();
  if (user) {
    response.headers.set("x-user-id", user.userId);
    response.headers.set("x-user-role", user.role);
  }

  return response;
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/operator/:path*",
    "/dashboard/:path*",
    "/apply/:path*",
    "/api/admin/:path*",
  ],
};
