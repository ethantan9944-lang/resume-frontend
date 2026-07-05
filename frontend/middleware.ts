import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const url = request.nextUrl.clone();
  const pathname = url.pathname;
  const host = request.headers.get('host') || '';

  // When accessed via a Layer 7 HTTP proxy (e.g. Astrill OpenWeb VPN), the proxy
  // may prepend the destination IP/hostname to the request path, resulting in paths
  // like /166.88.114.4/bids. Using redirect() here would send the response back
  // through the same proxy, which mangles it again — creating an infinite loop.
  // Using rewrite() fixes the path internally without triggering a new HTTP request.
  if (host && pathname.includes(host)) {
    const actualPath = pathname.replace(new RegExp(`/${host.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'g'), '');
    url.pathname = actualPath || '/';
    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};

