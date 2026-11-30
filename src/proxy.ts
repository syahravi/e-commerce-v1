import { NextResponse, type NextRequest } from 'next/server';
import { getSessionCookie } from 'better-auth/cookies';

// Hanya pengalihan cepat bagi tamu. Ini BUKAN pengecekan keamanan (hanya melihat ada tidaknya cookie):
// sesi dan role diperiksa ulang di setiap halaman dan Server Action lewat requireRole().
export function proxy(request: NextRequest) {
	if (!getSessionCookie(request)) return NextResponse.redirect(new URL('/masuk', request.url));
	return NextResponse.next();
}

export const config = { matcher: ['/admin/:path*', '/keranjang', '/pesanan/:path*'] };
