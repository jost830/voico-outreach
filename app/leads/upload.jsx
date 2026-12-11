'use client';

import { useState } from 'react';
import Papa from 'papaparse';
import { uploadLeads } from '../actions';

// Erkennt typische Spaltennamen aus Pipedrive, Apollo, Excel usw.
const MAP = {
  email: ['email', 'e-mail', 'mail', 'emailadresse', 'e-mail-adresse'],
  first_name: ['vorname', 'first_name', 'firstname', 'first name'],
  last_name: ['nachname', 'last_name', 'lastname', 'last name'],
  company: ['firma', 'company', 'unternehmen', 'organisation', 'organization', 'company name'],
};

function pick(row, keys) {
  for (const k of Object.keys(row)) {
    if (keys.includes(k.trim().toLowerCase())) return String(row[k]).trim();
  }
  return '';
}

export default function Upload() {
  const [listName, setListName] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  function onFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setMsg('Lese Datei ...');
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (res) => {
        const rows = res.data.map((r) => ({
          email: pick(r, MAP.email),
          first_name: pick(r, MAP.first_name),
          last_name: pick(r, MAP.last_name),
          company: pick(r, MAP.company),
        }));
        try {
          const out = await uploadLeads(listName || file.name.replace(/\.csv$/i, ''), rows);
          setMsg(`${out.gelesen} Zeilen gelesen, ${out.neu} neue Leads, ${out.doppelt} schon vorhanden, ${out.gelesen - out.gueltig} ohne gültige Adresse.`);
        } catch (err) {
          setMsg('Fehler: ' + err.message);
        }
        setBusy(false);
        e.target.value = '';
      },
    });
  }

  return (
    <div className="card">
      <div className="row">
        <input type="text" placeholder="Name der Liste, z. B. Autohäuser NRW" value={listName} onChange={(e) => setListName(e.target.value)} />
        <input type="file" accept=".csv" onChange={onFile} disabled={busy} />
      </div>
      <p className="muted">CSV mit den Spalten E-Mail, Vorname, Nachname, Firma. Doppelte Adressen werden automatisch übersprungen.</p>
      {msg && <p>{msg}</p>}
    </div>
  );
}
