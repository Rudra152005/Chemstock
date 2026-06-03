import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

// Routes accessible only to ADMIN
const ADMIN_ONLY_PATTERNS = [
  /^\/dashboard\/products\/new/,
  /^\/dashboard\/products\/.*\/edit/,
  /^\/dashboard\/inventory/,
];

// Routes accessible only to SELLER
const SELLER_ONLY_PATTERNS = [/^\/dashboard\/quotations\/new/];

export default auth((req) => {
  const { nextUrl, auth: session } = req as typeof req & {
    auth: { user?: { role?: string } } | null;
  };
  const pathname = nextUrl.pathname;

  // ─── Unauthenticated users ──────────────────────────────────────────────
  if (!session?.user) {
    // Allow public routes
    if (pathname === "/login" || pathname === "/register" || pathname === "/") {
      return NextResponse.next();
    }
    const loginUrl = new URL("/login", nextUrl.origin);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const role = session.user.role;

  // ─── Redirect authenticated users away from login/register ───────────────────────
  if (pathname === "/login" || pathname === "/register" || pathname === "/") {
    return NextResponse.redirect(new URL("/dashboard", nextUrl.origin));
  }

  // ─── ADMIN-only route guard ─────────────────────────────────────────────
  if (ADMIN_ONLY_PATTERNS.some((p) => p.test(pathname))) {
    if (role !== "ADMIN") {
      return NextResponse.redirect(new URL("/dashboard", nextUrl.origin));
    }
  }

  // ─── SELLER-only route guard ────────────────────────────────────────────
  if (SELLER_ONLY_PATTERNS.some((p) => p.test(pathname))) {
    if (role !== "SELLER") {
      return NextResponse.redirect(new URL("/dashboard", nextUrl.origin));
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/((?!api/auth|_next/static|_next/image|favicon.ico|.*\\.png$).*)",
  ],
};
