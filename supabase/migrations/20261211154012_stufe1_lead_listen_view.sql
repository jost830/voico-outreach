create view public.lead_lists with (security_invoker = true) as
select list_name, count(*)::int as anzahl, max(created_at) as zuletzt
from public.leads group by list_name;
revoke all on public.lead_lists from anon, authenticated;
