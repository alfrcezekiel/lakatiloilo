-- Cultural sites & museums round (ticket 174, 2026-11-29, team request).
--
-- What it changes:
--   1. Allows a 17th card icon, "museum" (a clay jar on the home page).
--   2. Adds "Cultural Sites & Museums" as a ninth built-in destination
--      category, with the museum icon.
--
-- Why a migration and not seed.sql: seed.sql never runs on production, and
-- the team wants this category on the live site without typing it in.
--
-- The website knows this category by its id, "cultural", so that row must
-- always exist. The team may already have added one like it from the
-- dashboard, under another id ("Cultural Sites & Museums" or "Cultural Sites
-- and Museums", any capitals). Then its places move to "cultural", its icon
-- and card photo are kept, and the old row goes, so there are never two on
-- the home page (code review 2026-11-30: skipping instead showed both). No
-- place is deleted. If "cultural" is already there, it is left as it is.
--
-- Row Level Security on place_categories is unchanged: anyone may read;
-- only admins may add, rename, change the icon or photo, and delete.

-- 1. The icon list: the same 16 icons as before, plus "museum".
alter table public.place_categories
    drop constraint place_categories_icon_check;

alter table public.place_categories
    add constraint place_categories_icon_check check (
        icon is null or icon = any (array[
            'mountain', 'utensils', 'footprints', 'party', 'trees', 'landmark',
            'hotel', 'building', 'waves', 'tent', 'coffee', 'church', 'camera',
            'ship', 'palm', 'pin', 'museum'
        ])
    );

-- 2. The category itself.
do $$
declare
    lookalike public.place_categories;
begin
    -- A name is used once (place_categories_name_once), so there is at most
    -- one of each spelling; the loop covers both.
    for lookalike in
        select * from public.place_categories
        where id <> 'cultural'
          and applies_to = 'destination'
          and lower(btrim(name)) in ('cultural sites & museums', 'cultural sites and museums')
        order by created_at
    loop
        -- Its name is free again before the built-in row takes it.
        update public.place_categories set name = 'Moving ' || left(md5(lookalike.id), 12)
        where id = lookalike.id;

        insert into public.place_categories (id, name, applies_to, icon)
        values ('cultural', 'Cultural Sites & Museums', 'destination', coalesce(lookalike.icon, 'museum'))
        on conflict (id) do nothing;

        update public.destinations set category = 'cultural' where category = lookalike.id;

        -- The card photo must be one of the category's own places, so it is
        -- set after they moved.
        update public.place_categories set photo_place_id = lookalike.photo_place_id
        where id = 'cultural' and photo_place_id is null and lookalike.photo_place_id is not null
          and exists (select 1 from public.destinations where id = lookalike.photo_place_id and category = 'cultural');

        delete from public.place_categories where id = lookalike.id;
    end loop;

    insert into public.place_categories (id, name, applies_to, icon)
    values ('cultural', 'Cultural Sites & Museums', 'destination', 'museum')
    on conflict (id) do nothing;
end
$$;

-- Checks the team can run afterwards (read-only):
--
--   select id, name, applies_to, icon
--   from public.place_categories
--   order by created_at;
--   -- expect one row like this, and no other "Cultural Sites…" row:
--   -- cultural | Cultural Sites & Museums | destination | museum
--
--   select pg_get_constraintdef(oid)
--   from pg_constraint
--   where conname = 'place_categories_icon_check';
--   -- expect 'museum' at the end of the list
--
--   select policyname, cmd from pg_policies where tablename = 'place_categories';
--   -- expect the same policies as before this file
