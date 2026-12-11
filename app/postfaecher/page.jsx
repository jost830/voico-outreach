import { db } from '@/lib/db';
import { addMailbox, toggleMailbox, updateMailboxLimit } from '../actions';

export const dynamic = 'force-dynamic';

export default async function Postfaecher() {
  const { data: boxes } = await db().from('mailboxes').select('*').order('created_at');
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const { data: sent } = await db().from('sent_emails').select('mailbox_id').gte('sent_at', since);
  const count = {};
  (sent || []).forEach((s) => { count[s.mailbox_id] = (count[s.mailbox_id] || 0) + 1; });

  return (
    <>
      <h1>Postfächer</h1>
      <p className="muted">Absender-Adressen auf der Kaltakquise-Domain. Jedes Postfach hat ein eigenes Tageslimit, damit die Domain nicht im Spam landet.</p>
      <form action={addMailbox} className="card row">
        <input type="email" name="email" placeholder="jost@voico-mail.de" required />
        <input type="text" name="from_name" placeholder="Absendername" required />
        <input type="number" name="daily_limit" defaultValue={30} min={1} max={200} style={{ width: 90 }} />
        <button className="dark">Postfach hinzufügen</button>
      </form>
      <table>
        <thead><tr><th>Adresse</th><th>Name</th><th>Letzte 24 Std.</th><th>Tageslimit</th><th>Aktiv</th></tr></thead>
        <tbody>
          {(boxes || []).map((b) => (
            <tr key={b.id}>
              <td>{b.email}</td>
              <td>{b.from_name}</td>
              <td>{count[b.id] || 0}</td>
              <td>
                <form action={updateMailboxLimit} className="row">
                  <input type="hidden" name="id" value={b.id} />
                  <input type="number" name="daily_limit" defaultValue={b.daily_limit} min={1} max={200} style={{ width: 80 }} />
                  <button className="ghost">Speichern</button>
                </form>
              </td>
              <td>
                <form action={toggleMailbox}>
                  <input type="hidden" name="id" value={b.id} />
                  <input type="hidden" name="active" value={String(!b.active)} />
                  <button className="ghost">{b.active ? 'Aktiv, pausieren' : 'Pausiert, aktivieren'}</button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
