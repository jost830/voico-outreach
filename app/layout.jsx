import './globals.css';
import Link from 'next/link';

export const metadata = { title: 'Voico Outreach' };

export default function RootLayout({ children }) {
  return (
    <html lang="de">
      <body>
        <header className="top">
          <strong>Voico Outreach</strong>
          <nav>
            <Link href="/">Kampagnen</Link>
            <Link href="/leads">Leads</Link>
            <Link href="/postfaecher">Postfächer</Link>
          </nav>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
