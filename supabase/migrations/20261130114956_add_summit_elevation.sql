-- A mountain's summit elevation (ticket 182, 3D maps round, 2026-11-30).
--
-- Why: the Lakat Iloilo team types a mountain's height in /admin, and
-- travelers see it on that mountain's map.
--
-- What changes: destinations gains summit_elevation_m, a whole number of
-- metres above sea level from 1 to 3000, or empty (null). Every place
-- starts empty; nothing is made up.
--
-- Who may do what: the table's existing rules (Row Level Security stays on)
-- cover the new column. Anyone may read a place that is not in the Trash,
-- and so may the backend (lakat_api), through the table-wide "select" both
-- already have. Only an admin may write it: the two grants below let a
-- logged-in person name the column, and the policies "admins can add
-- destinations" and "admins can edit destinations" refuse everyone else.
--
-- Safe to run on a database that has data: it only adds an empty column, so
-- the website and backend that are live before this push keep working.

alter table public.destinations
  add column summit_elevation_m integer
  constraint destinations_summit_elevation
    check (summit_elevation_m between 1 and 3000);

grant insert (summit_elevation_m), update (summit_elevation_m)
  on public.destinations to authenticated;

-- Check it worked (read-only).
-- The column, and its rule:
-- select column_name, data_type, is_nullable from information_schema.columns
-- where table_schema = 'public' and table_name = 'destinations'
--   and column_name = 'summit_elevation_m';
-- select pg_get_constraintdef(oid) from pg_constraint
-- where conname = 'destinations_summit_elevation';
-- Who may use it: "anon" and "lakat_api" read only; "authenticated" may also
-- insert and update (and the admin policies decide):
-- select grantee, privilege_type from information_schema.column_privileges
-- where table_schema = 'public' and table_name = 'destinations'
--   and column_name = 'summit_elevation_m' order by 1, 2;
-- Row Level Security is still on:
-- select relrowsecurity from pg_class where oid = 'public.destinations'::regclass;
