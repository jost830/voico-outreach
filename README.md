# Voico Outreach

Eigenes Outreach-Tool nach dem Vorbild von Instantly. Wird eigenständig gebaut und später in die Zentrale übernommen.

## Was es kann (Stufe 1)

- **Postfächer:** Absender mit eigenem Tageslimit
- **Leads:** CSV-Upload in Listen, Dubletten werden übersprungen, Sperrliste
- **Kampagnen:** Sequenz aus mehreren Mails mit Wartetagen, Platzhalter `{{vorname}}`, `{{nachname}}`, `{{firma}}`, `{{email}}`, Versandzeiten (z. B. werktags 8 bis 17 Uhr)
- **Versandmotor:** läuft alle 5 Minuten in Supabase, hält Limits, Versandzeiten und Sperrliste ein und stoppt bei Antwort
- **Testmodus:** Es wird nichts wirklich verschickt, jede Mail landet nur im Protokoll. Live geht nichts ohne Deans OK.

## Aufbau

| Teil | Wo | Was |
|---|---|---|
| Datenbank und Versandmotor | Supabase-Projekt `voico-outreach` | `supabase/migrations/` |
| Oberfläche | Vercel | `app/` (Next.js) |

Die Zentrale-Datenbank wird nicht angefasst.

## Einrichten auf Vercel

Umgebungsvariablen (siehe `.env.example`):

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY` (Supabase, Projekt voico-outreach, Project Settings, API Keys)
- `APP_PASSWORD` (Passwort für die Oberfläche)

## Nächste Stufen

- **Stufe 2:** echter Versand über Postfächer auf einer eigenen Kaltakquise-Domain, Antworten automatisch erkennen, mehrere Postfächer im Wechsel, Posteingang
- **Stufe 3:** Warm-up, KI-Personalisierung pro Lead, Integration in die Zentrale
