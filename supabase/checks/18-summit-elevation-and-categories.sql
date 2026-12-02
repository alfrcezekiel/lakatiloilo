-- Check 18 — summit elevations and the cultural category.
--
-- READ-ONLY (SELECT only). Run on your LOCAL database (Supabase Studio,
-- http://127.0.0.1:54323 -> SQL Editor), after `npx supabase migration up`.
--
-- Why: tickets 174 and 182 added a built-in category and an optional
-- summit elevation. This looks at the rules and at the rows.
--
-- SAFE = every row says "ok" in "result".

select n, rule, case when fine then 'ok' else 'LOOK' end as result
from (
  select 1 as n, 'the elevation is a whole number and may be empty' as rule,
         exists (select 1 from information_schema.columns
                  where table_schema = 'public' and table_name = 'destinations'
                    and column_name = 'summit_elevation_m'
                    and data_type = 'integer' and is_nullable = 'YES') as fine
  union all
  select 2, 'the database allows only 1 to 3000',
         exists (select 1 from pg_constraint
                  where conname = 'destinations_summit_elevation' and convalidated
                    and pg_get_constraintdef(oid) like '%>= 1%<= 3000%')
  union all
  select 3, 'a logged-out visitor and the backend''s login may only read it',
         not exists (select 1 from information_schema.column_privileges
                      where table_schema = 'public' and table_name = 'destinations'
                        and column_name = 'summit_elevation_m'
                        and grantee in ('anon', 'PUBLIC', 'lakat_api')
                        and privilege_type in ('INSERT', 'UPDATE'))
  union all
  select 4, 'row level security is on for destinations',
         (select relrowsecurity from pg_class where oid = 'public.destinations'::regclass)
  union all
  select 5, 'every rule that lets someone change a destination asks is_admin()',
         not exists (select 1 from pg_policies
                      where schemaname = 'public' and tablename = 'destinations'
                        and cmd <> 'SELECT'
                        and coalesce(qual, '') || coalesce(with_check, '') not like '%is_admin()%')
  union all
  select 6, 'there is exactly one Cultural Sites category, with the id "cultural"',
         (select count(*) = 1 and bool_and(id = 'cultural') from public.place_categories
           where id = 'cultural' or lower(btrim(name)) in ('cultural sites & museums', 'cultural sites and museums'))
  union all
  select 7, 'no place points at a category that is not in the list',
         not exists (select 1 from public.destinations d
                      where not exists (select 1 from public.place_categories c where c.id = d.category))
) checks
order by n;
