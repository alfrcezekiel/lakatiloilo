-- Fake starter data for local development and staging.
--
-- What it adds: the 8 place categories (the 9th, Cultural Sites & Museums, comes
-- from its migration), 13 destinations (3 mountains, 3 cultural sites,
-- 3 festivals, 4 others), 4 accommodations, one fake local admin login
-- (section 4: admin@lakat.local) and 8 shown FAQs (section 5 at the bottom).
-- Everything is invented. The places and festivals are fictional, although
-- they sit in real Iloilo towns so the map looks right. Phone numbers use a
-- made-up 555 range, emails use example.com, and photo links are placeholders
-- that do not load a real image.
--
-- `npx supabase db reset` runs this file automatically on the LOCAL database.
-- Never run it on production. Running it twice is safe: fixed ids plus
-- "on conflict do nothing" mean no duplicates.
--
-- You will not see a "location" column below. The database builds that PostGIS
-- point (a map coordinate it can search by distance) from latitude and
-- longitude. It also creates each place's first place_photos row by itself.

-- 1. Categories (must come first: places are checked against this list) ----

insert into public.place_categories (id, name, applies_to, icon) values
    ('mountain', 'Mountains', 'destination', 'mountain'),
    ('food', 'Food', 'destination', 'utensils'),
    ('festival', 'Festivals', 'destination', 'party'),
    ('walking', 'Walking Areas', 'destination', 'footprints'),
    ('nature', 'Nature & Parks', 'destination', 'trees'),
    ('heritage', 'Heritage Sites', 'destination', 'landmark'),
    ('hotel', 'Hotels', 'accommodation', 'hotel'),
    ('condominium', 'Condominiums', 'accommodation', 'building')
on conflict (id) do nothing;

-- 2. Destinations -----------------------------------------------------------

insert into public.destinations
    (id, name, address, latitude, longitude, photo_url, description, category, location_type)
values
    ('10000000-0000-4000-8000-000000000001', 'Mount Talabukon',
     'Sitio Talabukon, Igbaras, Iloilo', 10.7560, 122.2150,
     'https://example.com/lakat-seed/mount-talabukon.jpg',
     'A fictional day hike through upland farms to a grassy summit. Start early, bring two liters of water, and register at the barangay hall.',
     'mountain', 'iloilo_province'),
    ('10000000-0000-4000-8000-000000000002', 'Mount Hinagdanan Ridge',
     'Barangay Hinagdanan, Leon, Iloilo', 10.8240, 122.3180,
     'https://example.com/lakat-seed/mount-hinagdanan.jpg',
     'A fictional cool-weather ridge walk with wide views of the southern Iloilo lowlands. Trails can be slippery after rain.',
     'mountain', 'iloilo_province'),
    ('10000000-0000-4000-8000-000000000003', 'Mount Banwaon Peak',
     'Sitio Banwaon, Calinog, Iloilo', 11.1620, 122.4210,
     'https://example.com/lakat-seed/mount-banwaon.jpg',
     'A fictional two-day climb through mossy forest in the central highlands. Best for hikers with some experience and a local guide.',
     'mountain', 'iloilo_province'),
    ('10000000-0000-4000-8000-000000000004', 'Saad sang Suba Festival',
     'Riverside Plaza, Molo, Iloilo City', 10.6970, 122.5450,
     'https://example.com/lakat-seed/saad-sang-suba.jpg',
     'A fictional river festival with lantern boats, school drum groups and a night market along the water every February.',
     'festival', 'iloilo_city'),
    ('10000000-0000-4000-8000-000000000005', 'Pista sang Humay',
     'Town Plaza, Pototan, Iloilo', 10.9430, 122.6350,
     'https://example.com/lakat-seed/pista-sang-humay.jpg',
     'A fictional harvest celebration with rice-straw art, farm parades and shared meals in the plaza every October.',
     'festival', 'iloilo_province'),
    ('10000000-0000-4000-8000-000000000006', 'Bugsay Sea Festival',
     'Baybay Road, Estancia, Iloilo', 11.4530, 123.1500,
     'https://example.com/lakat-seed/bugsay-sea-festival.jpg',
     'A fictional coastal festival with paddle races, seafood stalls and street dancing by the port every May.',
     'festival', 'iloilo_province'),
    ('10000000-0000-4000-8000-000000000007', 'Kusina Baybayon Food Row',
     'Baybayon Street, Oton, Iloilo', 10.6930, 122.4780,
     'https://example.com/lakat-seed/kusina-baybayon.jpg',
     'A fictional row of family food stalls serving grilled fish, batchoy and native kakanin from late afternoon until night.',
     'food', 'iloilo_province'),
    ('10000000-0000-4000-8000-000000000008', 'Paseo Lagoon Walk',
     'Lagoon Road, Mandurriao, Iloilo City', 10.7170, 122.5400,
     'https://example.com/lakat-seed/paseo-lagoon.jpg',
     'A fictional shaded walking path around a city lagoon, with benches, bike lanes and coffee carts. Popular at sunrise.',
     'walking', 'iloilo_city'),
    ('10000000-0000-4000-8000-000000000009', 'Tubod Spring Nature Park',
     'Barangay Tubod, Lambunao, Iloilo', 11.0710, 122.4320,
     'https://example.com/lakat-seed/tubod-spring.jpg',
     'A fictional community-run park with a cold spring, bamboo picnic huts and a short forest loop suitable for families.',
     'nature', 'iloilo_province'),
    ('10000000-0000-4000-8000-000000000010', 'Casa Dalipe Heritage House',
     'Calle Dalipe, Jaro, Iloilo City', 10.7250, 122.5570,
     'https://example.com/lakat-seed/casa-dalipe.jpg',
     'A fictional restored ancestral house with capiz windows, old family furniture and a small museum of local weaving.',
     'heritage', 'iloilo_city'),
    -- Cultural Sites & Museums (ticket 174). The category itself comes from
    -- its migration, which runs before this file.
    ('10000000-0000-4000-8000-000000000011', 'Balay Hablon Weaving Museum',
     'Calle Real, Iloilo City Proper, Iloilo City', 10.6960, 122.5690,
     'https://example.com/lakat-seed/balay-hablon.jpg',
     'A fictional small museum of hablon weaving, with old looms, patterned cloth from Iloilo towns and a weaver at work on weekends.',
     'cultural', 'iloilo_city'),
    ('10000000-0000-4000-8000-000000000012', 'Sining Molo Gallery',
     'Plaza Molo, Molo, Iloilo City', 10.6970, 122.5450,
     'https://example.com/lakat-seed/sining-molo.jpg',
     'A fictional community art gallery showing paintings and photographs by Ilonggo artists, with a new exhibit every month.',
     'cultural', 'iloilo_city'),
    ('10000000-0000-4000-8000-000000000013', 'Panay Bukid Cultural Centre',
     'Poblacion, Janiuay, Iloilo', 10.9500, 122.5050,
     'https://example.com/lakat-seed/panay-bukid.jpg',
     'A fictional cultural centre about the upland communities of central Panay, with music, crafts and a Saturday storytelling hour.',
     'cultural', 'iloilo_province')
on conflict (id) do nothing;

-- Invented summit elevations for the three fictional mountains (ticket 182).
-- Only where there is none yet, so a value typed in /admin is kept.
update public.destinations d
set summit_elevation_m = sample.metres
from (values
    ('10000000-0000-4000-8000-000000000001'::uuid, 612),
    ('10000000-0000-4000-8000-000000000002'::uuid, 845),
    ('10000000-0000-4000-8000-000000000003'::uuid, 1234)
) as sample (id, metres)
where d.id = sample.id and d.summit_elevation_m is null;

-- 3. Accommodations ---------------------------------------------------------

insert into public.accommodations
    (id, name, address, phone, email, latitude, longitude, photo_url, description, type, location_type)
values
    ('20000000-0000-4000-8000-000000000001', 'Hotel Amihan Iloilo',
     '12 Amihan Avenue, City Proper, Iloilo City', '+63 33 555 0101', 'stay@amihan-hotel.example.com',
     10.6980, 122.5620,
     'https://example.com/lakat-seed/hotel-amihan.jpg',
     'A fictional mid-range city hotel with breakfast included, airport shuttle and a walkable location near the river.',
     'hotel', 'iloilo_city'),
    ('20000000-0000-4000-8000-000000000002', 'Balay Lantaw Inn',
     '8 Lantaw Road, Guimbal, Iloilo', '+63 33 555 0102', 'hello@balaylantaw.example.com',
     10.6640, 122.3220,
     'https://example.com/lakat-seed/balay-lantaw.jpg',
     'A fictional family-run seaside inn with eight rooms, home-cooked meals and an easy ride to the southern towns.',
     'hotel', 'iloilo_province'),
    ('20000000-0000-4000-8000-000000000003', 'Kabukiran Mountain Lodge',
     'Sitio Kabukiran, Leon, Iloilo', '+63 33 555 0103', 'book@kabukiran.example.com',
     10.7900, 122.3700,
     'https://example.com/lakat-seed/kabukiran-lodge.jpg',
     'A fictional simple lodge for hikers, with bunk rooms, hot showers and early breakfast before the trail.',
     'hotel', 'iloilo_province'),
    ('20000000-0000-4000-8000-000000000004', 'Mandurriao Parkview Residences',
     '25 Parkview Drive, Mandurriao, Iloilo City', '+63 33 555 0104', 'rentals@parkview.example.com',
     10.7190, 122.5370,
     'https://example.com/lakat-seed/parkview-residences.jpg',
     'A fictional condominium with furnished studio units for short stays, a kitchenette, Wi-Fi and a rooftop garden.',
     'condominium', 'iloilo_city')
on conflict (id) do nothing;


-- 4. A fake admin account, LOCAL ONLY ----------------------------------------
--
-- Why: every `npm run db:reset` wipes all local accounts, so the team had to
-- recreate an admin by hand after each reset. This brings one back each time.
--
--   Email:    admin@lakat.local
--   Password: lakat-local-admin
--
-- Both are fake and public (they are in this file). That is fine only because
-- this file runs on the LOCAL database. Never run this file on staging or
-- production: anyone who reads the repo could log in as this admin there.
-- (The Deploy workflow never runs seed.sql, so hosted databases are safe.)
--
-- An account needs two rows: one in auth.users (the login, with the password
-- stored scrambled by crypt) and one in auth.identities (says "this login uses
-- email and password"). The token columns must be '' rather than empty (null),
-- or Supabase's login service fails to read the account.

insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
) values (
    '00000000-0000-0000-0000-000000000000',
    '30000000-0000-4000-8000-000000000001',
    'authenticated', 'authenticated',
    'admin@lakat.local',
    extensions.crypt('lakat-local-admin', extensions.gen_salt('bf')),
    now(),
    '{"provider": "email", "providers": ["email"]}',
    '{"display_name": "Local Admin"}',
    now(), now(),
    '', '', '', ''
)
on conflict (id) do nothing;

insert into auth.identities (
    provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
) values (
    '30000000-0000-4000-8000-000000000001',
    '30000000-0000-4000-8000-000000000001',
    '{"sub": "30000000-0000-4000-8000-000000000001", "email": "admin@lakat.local", "email_verified": true}',
    'email', now(), now(), now()
)
on conflict (provider_id, provider) do nothing;

insert into public.admins (user_id) values
    ('30000000-0000-4000-8000-000000000001')
on conflict (user_id) do nothing;

-- 5. FAQs: 8 shown questions for localhost and staging ---------------------
-- The FAQs migration adds 10 starter questions, all hidden, so without
-- these the home page's FAQs section would be empty on localhost. These 8
-- come after the starters in each topic (positions 4 and up).
--
-- Safe where the team already has questions (code review 2026-11-30: it
-- stopped the whole seed): a question is left out when its id or its place
-- in the topic is taken, and only as many are shown as the database's limit
-- of 12 shown questions leaves room for; the rest are added hidden.

with seed (id, topic, position, question, answer) as (
    values
        ('40000000-0000-4000-8000-000000000001'::uuid, 'new_to_iloilo', 4,
         'Where can I find museums and cultural sites?',
         'Click the Cultural Sites & Museums chip under the search bar, or its card under "What do you want to explore?". Its list shows museums, galleries and cultural centres in Iloilo City and the province.'),
        ('40000000-0000-4000-8000-000000000002'::uuid, 'new_to_iloilo', 5,
         'What local food should I try first?',
         'Start with La Paz batchoy, a rich noodle soup, and pancit Molo, a dumpling soup. The Food chip and the Foods & Dine-ins list show places to eat them.'),
        ('40000000-0000-4000-8000-000000000003'::uuid, 'new_to_iloilo', 6,
         'Can I see Iloilo in one weekend?',
         'You can see a good part of it. Spend one day in Iloilo City for food, heritage houses and the Esplanade, and one day on a trip into the province for a mountain, a beach or an old church.'),
        ('40000000-0000-4000-8000-000000000004'::uuid, 'about_platform', 5,
         'Can I edit or delete my review?',
         'Yes. Log in, open the place, and find your review under Reviews. Edit changes your stars, words, photos or video; Delete removes it.'),
        ('40000000-0000-4000-8000-000000000005'::uuid, 'about_platform', 6,
         'How do I report a review?',
         'Log in and press Report on the review. The Lakat Iloilo team looks at every report. A review reported by three different travelers is hidden until the team has checked it.'),
        ('40000000-0000-4000-8000-000000000006'::uuid, 'about_platform', 7,
         'Can I book a hotel through Lakat Iloilo?',
         'Not yet. An accommodation''s page has a Call or email button when the place has shared its phone number or email, so you can book with them directly.'),
        ('40000000-0000-4000-8000-000000000007'::uuid, 'finding_places', 4,
         'How do I see where a place is?',
         'Open the place. Its page shows the address and a map under "Getting there". Press Get directions to see the way there.'),
        ('40000000-0000-4000-8000-000000000008'::uuid, 'finding_places', 5,
         'Why does a place show a drawing instead of a photo?',
         'We only show a photo once we know who took it and that we may use it. Until then, the place shows the Lakat Iloilo drawing instead.')
),
missing as (
    select seed.*, row_number() over (order by seed.id) as nth
    from seed
    where not exists (
        select 1 from public.faqs f
        where f.id = seed.id or (f.topic = seed.topic and f.position = seed.position)
    )
)
insert into public.faqs (id, topic, position, is_shown, question, answer)
select id, topic, position,
       nth <= 12 - (select count(*) from public.faqs where is_shown),
       question, answer
from missing;
