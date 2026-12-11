'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';

function check(error) {
  if (error) throw new Error(error.message);
}

// ---------- Postfaecher ----------
export async function addMailbox(formData) {
  const { error } = await db().from('mailboxes').insert({
    email: String(formData.get('email')).trim().toLowerCase(),
    from_name: String(formData.get('from_name')).trim(),
    daily_limit: Number(formData.get('daily_limit') || 30),
  });
  check(error);
  revalidatePath('/postfaecher');
}

export async function toggleMailbox(formData) {
  const { error } = await db().from('mailboxes')
    .update({ active: formData.get('active') === 'true' })
    .eq('id', formData.get('id'));
  check(error);
  revalidatePath('/postfaecher');
}

export async function updateMailboxLimit(formData) {
  const { error } = await db().from('mailboxes')
    .update({ daily_limit: Number(formData.get('daily_limit')) })
    .eq('id', formData.get('id'));
  check(error);
  revalidatePath('/postfaecher');
}

// ---------- Leads ----------
export async function uploadLeads(listName, rows) {
  const clean = [];
  const seen = new Set();
  for (const r of rows) {
    const email = String(r.email || '').trim().toLowerCase();
    if (!email.includes('@') || seen.has(email)) continue;
    seen.add(email);
    clean.push({
      email,
      first_name: r.first_name || null,
      last_name: r.last_name || null,
      company: r.company || null,
      list_name: listName || 'Allgemein',
    });
  }
  let neu = 0;
  for (let i = 0; i < clean.length; i += 500) {
    const { data, error } = await db().from('leads')
      .upsert(clean.slice(i, i + 500), { onConflict: 'email', ignoreDuplicates: true })
      .select('id');
    check(error);
    neu += data.length;
  }
  revalidatePath('/leads');
  return { gelesen: rows.length, gueltig: clean.length, neu, doppelt: clean.length - neu };
}

export async function addSuppression(formData) {
  const { error } = await db().from('suppressions').upsert({
    email: String(formData.get('email')).trim().toLowerCase(),
    reason: 'manuell',
  });
  check(error);
  revalidatePath('/leads');
}

// ---------- Kampagnen ----------
export async function createCampaign(formData) {
  const { data, error } = await db().from('campaigns')
    .insert({ name: String(formData.get('name')).trim() || 'Neue Kampagne' })
    .select('id').single();
  check(error);
  await db().from('campaign_steps').insert({
    campaign_id: data.id, step_number: 1, delay_days: 0,
    subject: 'Kurze Frage an {{firma}}', body: 'Hallo {{vorname}},\n\n...',
  });
  redirect(`/kampagnen/${data.id}`);
}

export async function updateCampaign(formData) {
  const id = formData.get('id');
  const { error } = await db().from('campaigns').update({
    name: formData.get('name'),
    send_from_hour: Number(formData.get('send_from_hour')),
    send_to_hour: Number(formData.get('send_to_hour')),
    weekdays_only: formData.get('weekdays_only') === 'on',
  }).eq('id', id);
  check(error);
  revalidatePath(`/kampagnen/${id}`);
}

export async function setCampaignStatus(formData) {
  const id = formData.get('id');
  const { error } = await db().from('campaigns').update({ status: formData.get('status') }).eq('id', id);
  check(error);
  revalidatePath(`/kampagnen/${id}`);
  revalidatePath('/');
}

export async function saveStep(formData) {
  const campaignId = formData.get('campaign_id');
  const { error } = await db().from('campaign_steps').update({
    subject: formData.get('subject'),
    body: formData.get('body'),
    delay_days: Number(formData.get('delay_days')),
  }).eq('id', formData.get('id'));
  check(error);
  revalidatePath(`/kampagnen/${campaignId}`);
}

export async function addStep(formData) {
  const campaignId = formData.get('campaign_id');
  const { data: steps } = await db().from('campaign_steps')
    .select('step_number').eq('campaign_id', campaignId)
    .order('step_number', { ascending: false }).limit(1);
  const next = (steps?.[0]?.step_number || 0) + 1;
  const { error } = await db().from('campaign_steps').insert({
    campaign_id: campaignId, step_number: next, delay_days: 3,
    subject: 'Re: Kurze Frage an {{firma}}', body: '{{vorname}}, ...',
  });
  check(error);
  revalidatePath(`/kampagnen/${campaignId}`);
}

export async function deleteLastStep(formData) {
  const campaignId = formData.get('campaign_id');
  const { data: steps } = await db().from('campaign_steps')
    .select('id, step_number').eq('campaign_id', campaignId)
    .order('step_number', { ascending: false }).limit(1);
  if (steps?.[0] && steps[0].step_number > 1) {
    const { error } = await db().from('campaign_steps').delete().eq('id', steps[0].id);
    check(error);
  }
  revalidatePath(`/kampagnen/${campaignId}`);
}

export async function addListToCampaign(formData) {
  const campaignId = formData.get('campaign_id');
  const listName = formData.get('list_name');
  let ids = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db().from('leads').select('id')
      .eq('list_name', listName).range(from, from + 999);
    check(error);
    ids = ids.concat(data.map((d) => d.id));
    if (data.length < 1000) break;
  }
  const now = new Date().toISOString();
  for (let i = 0; i < ids.length; i += 500) {
    const { error } = await db().from('campaign_leads').upsert(
      ids.slice(i, i + 500).map((lead_id) => ({ campaign_id: campaignId, lead_id, next_send_at: now })),
      { onConflict: 'campaign_id,lead_id', ignoreDuplicates: true },
    );
    check(error);
  }
  revalidatePath(`/kampagnen/${campaignId}`);
}

// Stopp bei Antwort (im Testmodus per Klick, spaeter automatisch aus dem Postfach)
export async function markReplied(formData) {
  const { error } = await db().rpc('mark_replied', { p_campaign_lead_id: formData.get('id') });
  check(error);
  revalidatePath(`/kampagnen/${formData.get('campaign_id')}`);
}

// Versandlauf sofort starten (laeuft sonst automatisch alle 5 Minuten)
export async function runTickNow(formData) {
  const { error } = await db().rpc('run_send_tick');
  check(error);
  const back = formData.get('back') || '/';
  revalidatePath(back);
}
