import Link from 'next/link';
import { db, STATUS_LABEL } from '@/lib/db';
import { createCampaign, runTickNow } from './actions';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const [{ data: campaigns }, { data: stats }, { data: settings }] = await Promise.all([
    db().from('campaigns').select('*').order('created_at', { ascending: false }),
    db().from('campaign_stats').select('*'),
    db().from('app_settings').select('test_mode').single(),
  ]);
  const byId = Object.fromEntries((stats || []).map((s) => [s.campaign_id, s]));
  const sum = (k) => (stats || []).reduce((a, s) => a + Number(s[k] || 0), 0);
  const totalLeads = sum('leads');
  const totalQuote = totalLeads ? Math.round((100 * sum('geantwortet')) / totalLeads) : 0;
  const aktiv = (campaigns || []).filter((c) => c.status === 'active').length;

  return (
    <>
      {settings?.test_mode && (
        <div className="banner">
          <span><span className="dot" /><b>Testmodus:</b> Es wird nichts wirklich verschickt. Jede Mail landet nur im Protokoll.</span>
          <form action={runTickNow}>
            <input type="hidden" name="back" value="/" />
            <button className="ghost">Versandlauf jetzt starten</button>
          </form>
        </div>
      )}

      <h1>Kampagnen</h1>
      <div className="kpis">
        <div className="kpi"><span>Aktive Kampagnen</span><b>{aktiv}</b></div>
        <div className="kpi"><span>Leads in Kampagnen</span><b>{totalLeads.toLocaleString('de-DE')}</b></div>
        <div className="kpi"><span>Mails gesendet</span><b>{sum('gesendet').toLocaleString('de-DE')}</b></div>
        <div className="kpi"><span>Antworten</span><b>{sum('geantwortet')}</b></div>
        <div className="kpi"><span>Antwortquote</span><b>{totalQuote} %</b></div>
      </div>
      <form action={createCampaign} className="card row">
        <input type="text" name="name" placeholder="Name der neuen Kampagne" required />
        <button className="dark">Kampagne anlegen</button>
      </form>

      <table>
        <thead>
          <tr><th>Kampagne</th><th>Status</th><th>Leads</th><th>Gesendet</th><th>Geantwortet</th><th>Antwortquote</th></tr>
        </thead>
        <tbody>
          {(campaigns || []).map((c) => {
            const s = byId[c.id] || {};
            const quote = s.leads ? Math.round((100 * s.geantwortet) / s.leads) : 0;
            return (
              <tr key={c.id}>
                <td><Link href={`/kampagnen/${c.id}`}>{c.name}</Link></td>
                <td><span className={`pill ${c.status}`}>{STATUS_LABEL[c.status]}</span></td>
                <td>{s.leads || 0}</td>
                <td>{s.gesendet || 0}</td>
                <td>{s.geantwortet || 0}</td>
                <td>{quote} %</td>
              </tr>
            );
          })}
          {!campaigns?.length && <tr><td colSpan={6} className="muted">Noch keine Kampagnen.</td></tr>}
        </tbody>
      </table>
      <p className="muted">Der Versandmotor läuft automatisch alle 5 Minuten und hält Versandzeiten, Tageslimits und Sperrliste ein.</p>
    </>
  );
}
