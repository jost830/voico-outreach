create view public.campaign_stats with (security_invoker = true) as
select c.id as campaign_id,
  count(distinct cl.id) as leads,
  count(distinct cl.id) filter (where cl.status = 'active') as aktiv,
  count(distinct cl.id) filter (where cl.status = 'replied') as geantwortet,
  count(distinct cl.id) filter (where cl.status = 'finished') as durch,
  count(distinct cl.id) filter (where cl.status in ('bounced','unsubscribed')) as gestoppt,
  count(se.id) as gesendet
from campaigns c
left join campaign_leads cl on cl.campaign_id = c.id
left join sent_emails se on se.campaign_lead_id = cl.id
group by c.id;
revoke all on public.campaign_stats from anon, authenticated;
