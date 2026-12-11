-- Lead-Listen und gerenderte Mail im Protokoll
alter table public.leads add column list_name text not null default 'Allgemein';
create index on public.leads (list_name);
alter table public.sent_emails add column subject text, add column body text;
alter table public.campaign_leads add column replied_at timestamptz;

-- Globale Einstellungen (Testmodus)
create table public.app_settings (
  id int primary key default 1 check (id = 1),
  test_mode boolean not null default true
);
insert into public.app_settings default values;
alter table public.app_settings enable row level security;

-- Platzhalter ersetzen: {{vorname}} {{nachname}} {{firma}} {{email}}
create or replace function public.render_template(tpl text, l public.leads)
returns text language sql immutable set search_path = public as $$
  select replace(replace(replace(replace(tpl,
    '{{vorname}}', coalesce(l.first_name, '')),
    '{{nachname}}', coalesce(l.last_name, '')),
    '{{firma}}', coalesce(l.company, '')),
    '{{email}}', l.email);
$$;

-- Ein Versandlauf: verarbeitet faellige Leads
create or replace function public.run_send_tick(max_per_tick int default 50)
returns int language plpgsql security definer set search_path = public as $$
declare
  r record; mb record; st record; nxt record; ld public.leads;
  sent int := 0; local_ts timestamp; is_test boolean;
begin
  select test_mode into is_test from app_settings where id = 1;
  if not coalesce(is_test, true) then
    -- Echter Versand ist in Stufe 1 noch nicht eingebaut
    raise notice 'Live-Versand noch nicht verfuegbar';
    return 0;
  end if;

  for r in
    select cl.id, cl.campaign_id, cl.lead_id, cl.mailbox_id, cl.next_step,
           c.send_from_hour, c.send_to_hour, c.weekdays_only, c.timezone
    from campaign_leads cl
    join campaigns c on c.id = cl.campaign_id
    where cl.status = 'active' and c.status = 'active' and cl.next_send_at <= now()
    order by cl.next_send_at
    limit max_per_tick
    for update of cl skip locked
  loop
    -- Versandfenster
    local_ts := now() at time zone r.timezone;
    if extract(hour from local_ts) < r.send_from_hour
       or extract(hour from local_ts) >= r.send_to_hour then continue; end if;
    if r.weekdays_only and extract(isodow from local_ts) > 5 then continue; end if;

    select * into ld from leads where id = r.lead_id;

    -- Sperrliste
    if exists (select 1 from suppressions s where lower(s.email) = lower(ld.email)) then
      update campaign_leads set status = 'unsubscribed', next_send_at = null where id = r.id;
      continue;
    end if;

    select * into st from campaign_steps where campaign_id = r.campaign_id and step_number = r.next_step;
    if not found then
      update campaign_leads set status = 'finished', next_send_at = null where id = r.id;
      continue;
    end if;

    -- Postfach mit freiem Tageslimit (Lead bleibt beim selben Postfach)
    select m.* into mb from mailboxes m
    where m.active
      and (r.mailbox_id is null or m.id = r.mailbox_id)
      and (select count(*) from sent_emails se
           where se.mailbox_id = m.id
             and se.sent_at >= (date_trunc('day', local_ts) at time zone r.timezone)) < m.daily_limit
    order by (select count(*) from sent_emails se
              where se.mailbox_id = m.id and se.sent_at >= now() - interval '1 day')
    limit 1;
    if not found then continue; end if;

    insert into sent_emails (campaign_lead_id, mailbox_id, step_number, message_id, status, subject, body)
    values (r.id, mb.id, st.step_number, 'test-' || gen_random_uuid(), 'sent',
            render_template(st.subject, ld), render_template(st.body, ld));

    select * into nxt from campaign_steps where campaign_id = r.campaign_id and step_number = r.next_step + 1;
    if found then
      update campaign_leads set mailbox_id = mb.id, next_step = r.next_step + 1,
        next_send_at = now() + make_interval(days => nxt.delay_days) where id = r.id;
    else
      update campaign_leads set mailbox_id = mb.id, next_step = r.next_step + 1,
        status = 'finished', next_send_at = null where id = r.id;
    end if;
    sent := sent + 1;
  end loop;
  return sent;
end $$;

-- Stopp bei Antwort
create or replace function public.mark_replied(p_campaign_lead_id uuid)
returns void language sql security definer set search_path = public as $$
  update campaign_leads set status = 'replied', replied_at = now(), next_send_at = null
  where id = p_campaign_lead_id and status = 'active';
$$;

-- Nur unser Server darf die Funktionen aufrufen
revoke execute on function public.run_send_tick(int) from public, anon, authenticated;
revoke execute on function public.mark_replied(uuid) from public, anon, authenticated;
revoke execute on function public.render_template(text, public.leads) from public, anon, authenticated;
grant execute on function public.run_send_tick(int) to service_role;
grant execute on function public.mark_replied(uuid) to service_role;

-- Zeitplan: alle 5 Minuten ein Versandlauf
create extension if not exists pg_cron;
select cron.schedule('outreach-send-tick', '*/5 * * * *', $$select public.run_send_tick();$$);
