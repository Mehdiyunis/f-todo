-- Run once in Supabase SQL Editor.
-- Lets a signed-in user delete their own auth account; related rows with
-- `on delete cascade` (for example public.todos) are removed automatically.
create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from auth.users where id = (select auth.uid());
end;
$$;

-- Supabase grants EXECUTE to PUBLIC, anon and authenticated by default.
-- Revoke from all three, then give it back only to signed-in users.
revoke all on function public.delete_own_account() from public, anon, authenticated;
grant execute on function public.delete_own_account() to authenticated;

-- Diagnostic: must return true.
select has_function_privilege(
  'authenticated',
  'public.delete_own_account()',
  'execute'
) as authenticated_can_call;
