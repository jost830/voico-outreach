import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db, fmt, STATUS_LABEL } from '@/lib/db';
import {
  updateCampaign, setCampaignStatus, saveStep, addStep, deleteLastStep,
  addListToCampaign, markReplied, runTickNow,
} from '../../actions';

export const dynamic = 'force-dynamic';

export default async function Kampagne({ params }) {
  const { id } = await params;
  const { data: c } = await db().from('campaigns').select('*').eq('id', id).maybeSingle();
  if (!c) notFound();

  const [{ data: steps }, { data: stats }, { data: leads }, { data: allLeads }, { data: log }] = await Promise.all([
    db().from('campaign_steps').select('*').eq('campaign_id', id).order('step_number'),
    db().from('campaign_stats').select('*').eq('campaign_id', id).maybeSingle(),
    db().from('campaign_leads').select('id, status, next_step, next_send_at, leads(email, first_name, company)')
      .eq('campaign_id', id).order('created_at').limit(500),
    db().from('lead_lists').select('list_name'),
    db().from('sent_emails').select('sent_at, step_number, subject, status, mailboxes(email), campaign_leads!inner(campaign_id, leads(email))')
      .eq('campaign_leads.campaign_id', id).order('sent_at', { ascending: false }).limit(50),
  ]);
  const lists = (allLeads || []).map((l) => l.list_name);
  const s = stats || {};
  const back = `/kampagnen/${id}`;

  return (
    <>
      <p><Link href="/" className="back">← Zurück zu den Kampagnen</Link></p>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h1>{c.name} <span className={`pill ${c.status}`}>{STATUS_LABEL[c.status]}</span></h1>
        <div className="row">
          <form action={setCampaignStatus}>
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="status" value={c.status === 'active' ? 'paused' : 'active'} />
            <button className={c.status === 'active' ? 'ghost' : ''}>{c.status === 'active' ? 'Pausieren' : 'Kampagne starten'}</button>
          </form>
          <form action={runTickNow}>
            <input type="hidden" name="back" value={back} />
            <button className="ghost">Versandlauf jetzt</button>
          </form>
        </div>
      </div>

      <div className="stats" style={{ marginBottom: 8 }}>
        <div><b>{s.leads || 0}</b>Leads</div>
        <div><b>{s.gesendet || 0}</b>Mails gesendet</div>
        <div><b>{s.aktiv || 0}</b>laufen noch</div>
        <div><b>{s.geantwortet || 0}</b>geantwortet</div>
        <div><b>{s.durch || 0}</b>Sequenz durch</div>
        <div><b>{s.gestoppt || 0}</b>gestoppt</div>
      </div>

      <h2>Einstellungen</h2>
      <form action={updateCampaign} className="card row">
        <input type="hidden" name="id" value={id} />
        <input type="text" name="name" defaultValue={c.name} />
        <label>Versand von <input type="number" name="send_from_hour" defaultValue={c.send_from_hour} min={0} max={23} style={{ width: 64 }} /></label>
        <label>bis <input type="number" name="send_to_hour" defaultValue={c.send_to_hour} min={1} max={24} style={{ width: 64 }} /> Uhr</label>
        <label><input type="checkbox" name="weekdays_only" defaultChecked={c.weekdays_only} /> nur werktags</label>
        <button className="ghost">Speichern</button>
      </form>

      <h2>Sequenz</h2>
      <p className="muted">Platzhalter: {'{{vorname}}'} {'{{nachname}}'} {'{{firma}}'} {'{{email}}'}. Wer antwortet, bekommt automatisch keine weiteren Mails.</p>
      {(steps || []).map((st) => (
        <form key={st.id} action={saveStep} className="card">
          <input type="hidden" name="id" value={st.id} />
          <input type="hidden" name="campaign_id" value={id} />
          <div className="step-head">
            <span className="step-no">{st.step_number}</span>
            <b>{st.step_number === 1 ? 'Erste Mail' : `Follow-up ${st.step_number - 1}`}</b>
            {st.step_number > 1 ? (
              <label><input type="number" name="delay_days" defaultValue={st.delay_days} min={0} style={{ width: 64 }} /> Tage nach der vorherigen Mail</label>
            ) : (
              <input type="hidden" name="delay_days" value={0} />
            )}
          </div>
          <input type="text" name="subject" defaultValue={st.subject} style={{ width: '100%', marginBottom: 8 }} />
          <textarea name="body" defaultValue={st.body} />
          <button className="ghost" style={{ marginTop: 8 }}>Mail {st.step_number} speichern</button>
        </form>
      ))}
      <div className="row">
        <form action={addStep}><input type="hidden" name="campaign_id" value={id} /><button className="ghost">Follow-up hinzufügen</button></form>
        {(steps || []).length > 1 && (
          <form action={deleteLastStep}><input type="hidden" name="campaign_id" value={id} /><button className="ghost">Letzte Mail entfernen</button></form>
        )}
      </div>

      <h2>Leads</h2>
      <form action={addListToCampaign} className="card row">
        <input type="hidden" name="campaign_id" value={id} />
        <select name="list_name" required>
          {lists.map((l) => <option key={l} value={l}>{l}</option>)}
        </select>
        <button className="ghost">Liste zur Kampagne hinzufügen</button>
        <span className="muted">Leads, die schon drin sind, werden übersprungen.</span>
      </form>
      <table>
        <thead><tr><th>Lead</th><th>Firma</th><th>Status</th><th>Nächste Mail</th><th>Wann</th><th></th></tr></thead>
        <tbody>
          {(leads || []).map((cl) => (
            <tr key={cl.id}>
              <td>{cl.leads?.first_name} <span className="muted">{cl.leads?.email}</span></td>
              <td>{cl.leads?.company}</td>
              <td><span className={`pill ${cl.status}`}>{STATUS_LABEL[cl.status]}</span></td>
              <td>{cl.status === 'active' ? `Mail ${cl.next_step}` : ''}</td>
              <td>{cl.status === 'active' ? fmt(cl.next_send_at) : ''}</td>
              <td>
                {cl.status === 'active' && (
                  <form action={markReplied}>
                    <input type="hidden" name="id" value={cl.id} />
                    <input type="hidden" name="campaign_id" value={id} />
                    <button className="ghost">Hat geantwortet</button>
                  </form>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>Protokoll</h2>
      <table>
        <thead><tr><th>Zeit</th><th>An</th><th>Mail</th><th>Betreff</th><th>Von</th></tr></thead>
        <tbody>
          {(log || []).map((e, i) => (
            <tr key={i}>
              <td>{fmt(e.sent_at)}</td>
              <td>{e.campaign_leads?.leads?.email}</td>
              <td>{e.step_number}</td>
              <td>{e.subject}</td>
              <td>{e.mailboxes?.email}</td>
            </tr>
          ))}
          {!log?.length && <tr><td colSpan={5} className="muted">Noch nichts verschickt.</td></tr>}
        </tbody>
      </table>
    </>
  );
}
