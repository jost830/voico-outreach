import './globals.css';
import Sidebar from './sidebar';

export const metadata = { title: 'VOICO Outreach' };

export default function RootLayout({ children }) {
  return (
    <html lang="de">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@300..700&display=swap" rel="stylesheet" />
      </head>
      <body>
        <div className="shell">
          <Sidebar />
          <div className="content">
            <header className="topbar">
              <span className="crumb">Marketing <span className="muted">/</span> Outreach</span>
            </header>
            <main>{children}</main>
          </div>
        </div>
      </body>
    </html>
  );
}
