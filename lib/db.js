import { createClient } from '@supabase/supabase-js';

// Verbindung zur Datenbank. Laeuft nur auf dem Server, der Schluessel kommt nie in den Browser.
export function db() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('SUPABASE_URL oder SUPABASE_SERVICE_ROLE_KEY fehlt.');
  return createClient(url, key, { auth: { persistSession: false } });
}

export function fmt(ts) {
  if (!ts) return '';
  return new Date(ts).toLocaleString('de-DE', {
    timeZone: 'Europe/Berlin', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
  });
}

export const STATUS_LABEL = {
  active: 'Läuft',
  replied: 'Geantwortet',
  finished: 'Durch',
  bounced: 'Bounce',
  unsubscribed: 'Gesperrt',
  draft: 'Entwurf',
  paused: 'Pausiert',
};
