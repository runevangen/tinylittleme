-- R398: «SLETT DET JEG HAR SENDT» på personvernsiden. Bare koder spillet har laget selv (s- + 10 tegn); koder fra Rune slettes for hånd.
create or replace function public.tlm_delete_mine(c text) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare k text := lower(trim(coalesce(c, ''))); n int := 0; m int := 0;
begin
  if k !~ '^s-[a-z0-9]{10}$' then return jsonb_build_object('ok', false, 'reason', 'kode'); end if;
  delete from public.tlm_replies where tester_code = k;
  delete from public.tlm_feedback where tester_code = k; get diagnostics n = row_count;
  delete from public.tlm_bridges where tester_code = k; get diagnostics m = row_count; n := n + m;
  delete from public.tlm_change_checks where tester_code = k;
  delete from public.tlm_rooms where owner = k; get diagnostics m = row_count; n := n + m;
  if not exists (select 1 from public.tlm_le_usage where tester_code = k) and not exists (select 1 from public.tlm_le_jobs where tester_code = k) then
    delete from public.tlm_testers where code = k;
  end if;
  return jsonb_build_object('ok', true, 'deleted', n);
end $$;
revoke all on function public.tlm_delete_mine(text) from public;
grant execute on function public.tlm_delete_mine(text) to anon;
