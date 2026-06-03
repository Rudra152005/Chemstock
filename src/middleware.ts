import { withAuth } from 'next-auth/middleware';
import { NextResponse } from 'next/server';

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const role = token?.role;
    const pathname = req.nextUrl.pathname;

    // 1. If trying to access admin pages but is not an ADMIN, redirect to seller dashboard
    if (pathname.startsWith('/admin') && role !== 'ADMIN') {
      return NextResponse.redirect(new URL('/dashboard', req.url));
    }

    // 2. If trying to access seller pages but is an ADMIN, redirect to admin dashboard
    if (pathname.startsWith('/dashboard') && role === 'ADMIN') {
      return NextResponse.redirect(new URL('/admin', req.url));
    }
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token,
    },
  }
);

// Protect both routes and all sub-routes
export const config = {
  matcher: ['/admin/:path*', '/dashboard/:path*'],
};
