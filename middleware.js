import { NextResponse } from 'next/server';

// Einfacher Passwortschutz fuer die ganze App (Browser-Login-Fenster).
export function middleware(req) {
  const password = process.env.APP_PASSWORD;
  if (!password) {
    return new NextResponse('APP_PASSWORD ist nicht gesetzt.', { status: 500 });
  }
  const auth = req.headers.get('authorization') || '';
  if (auth.startsWith('Basic ')) {
    const decoded = atob(auth.slice(6));
    const given = decoded.slice(decoded.indexOf(':') + 1);
    if (given === password) return NextResponse.next();
  }
  return new NextResponse('Login erforderlich', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="Voico Outreach"' },
  });
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };
