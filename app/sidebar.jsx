'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const I = {
  send: <path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z" />,
  inbox: <><path d="M22 12h-6l-2 3h-4l-2-3H2" /><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" /></>,
  mail: <><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-10 6L2 7" /></>,
};

function Icon({ d }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{d}</svg>
  );
}

const NAV = [
  { href: '/', label: 'Kampagnen', icon: I.send, match: (p) => p === '/' || p.startsWith('/kampagnen') },
  { href: '/leads', label: 'Leads', icon: I.inbox, match: (p) => p.startsWith('/leads') },
  { href: '/postfaecher', label: 'Postfächer', icon: I.mail, match: (p) => p.startsWith('/postfaecher') },
];

export default function Sidebar() {
  const path = usePathname();
  return (
    <aside className="side">
      <div className="brand">
        <span className="brand-mark">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="#0d1114">
            <rect x="2" y="6" width="2" height="6" rx="1" /><rect x="5.5" y="3" width="2" height="12" rx="1" />
            <rect x="9" y="5" width="2" height="8" rx="1" /><rect x="12.5" y="7" width="2" height="4" rx="1" />
          </svg>
        </span>
        <span className="brand-name">VOICO</span>
      </div>
      <div className="side-label">Outreach</div>
      <nav>
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} className={n.match(path) ? 'active' : ''}>
            <Icon d={n.icon} /> {n.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
