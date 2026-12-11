import { db } from '@/lib/db';
import { addSuppression } from '../actions';
import Upload from './upload';

export const dynamic = 'force-dynamic';

export default async function Leads() {
  const { data: listRows } = await db().from('lead_lists').select('*').order('zuletzt', { ascending: false });
  const { data: supp } = await db().from('suppressions').select('*').order('created_at', { ascending: false }).limit(50);

  return (
    <>
      <h1>Leads</h1>
      <Upload />

      <h2>Listen</h2>
      <table>
        <thead><tr><th>Liste</th><th>Leads</th></tr></thead>
        <tbody>
          {(listRows || []).map((l) => (
            <tr key={l.list_name}><td>{l.list_name}</td><td>{l.anzahl}</td></tr>
          ))}
          {!listRows?.length && <tr><td colSpan={2} className="muted">Noch keine Leads.</td></tr>}
        </tbody>
      </table>

      <h2>Sperrliste</h2>
      <p className="muted">Adressen hier bekommen nie eine Mail, egal in welcher Kampagne.</p>
      <form action={addSuppression} className="card row">
        <input type="email" name="email" placeholder="adresse@firma.de" required />
        <button className="dark">Sperren</button>
      </form>
      <table>
        <thead><tr><th>Adresse</th><th>Grund</th></tr></thead>
        <tbody>
          {(supp || []).map((s) => <tr key={s.email}><td>{s.email}</td><td>{s.reason}</td></tr>)}
        </tbody>
      </table>
    </>
  );
}
