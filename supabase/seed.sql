-- =====================================================================
-- WoodCraft Pro – LOCAL DEVELOPMENT SEED
-- Runs on `supabase db reset` only. Never push this to production.
-- Everything here other than the business row and design categories is
-- clearly labelled DEMO.
-- =====================================================================

insert into public.businesses (id, name, tagline, phone, whatsapp, email, city, state)
values ('00000000-0000-4000-8000-000000000001', 'WoodCraft Pro', 'Crafting Spaces. Creating Excellence.',
        '+91 90000 00000', '+91 90000 00000', 'hello@woodcraft.test', 'Chennai', 'Tamil Nadu');

insert into public.business_settings (business_id, quotation_terms, invoice_terms)
values ('00000000-0000-4000-8000-000000000001',
        E'1. 50% advance on approval, balance on installation.\n2. Prices valid until the expiry date.\n3. Any change in design or size will be re-quoted.',
        E'Payment due by the due date. UPI / bank transfer / cash accepted.');

insert into public.design_categories (business_id, slug, name_en, name_ta, sort_order) values
  ('00000000-0000-4000-8000-000000000001', 'wooden-doors',       'Wooden doors',       'மரக் கதவுகள்', 1),
  ('00000000-0000-4000-8000-000000000001', 'wooden-windows',     'Wooden windows',     'மர ஜன்னல்கள்', 2),
  ('00000000-0000-4000-8000-000000000001', 'bedroom-wardrobes',  'Bedroom wardrobes',  'படுக்கையறை அலமாரிகள்', 3),
  ('00000000-0000-4000-8000-000000000001', 'kitchen-cabinets',   'Kitchen cabinets',   'சமையலறை அலமாரிகள்', 4),
  ('00000000-0000-4000-8000-000000000001', 'tv-showcases',       'TV showcases',       'டிவி ஷோகேஸ்', 5),
  ('00000000-0000-4000-8000-000000000001', 'wall-showcases',     'Wall showcases',     'சுவர் ஷோகேஸ்', 6),
  ('00000000-0000-4000-8000-000000000001', 'modular-kitchens',   'Modular kitchens',   'மாடுலர் சமையலறை', 7),
  ('00000000-0000-4000-8000-000000000001', 'plywood-furniture',  'Plywood furniture',  'ப்ளைவுட் தளபாடங்கள்', 8),
  ('00000000-0000-4000-8000-000000000001', 'living-room',        'Living room interiors', 'வரவேற்பறை உள்அலங்காரம்', 9),
  ('00000000-0000-4000-8000-000000000001', 'bedroom-interiors',  'Bedroom interiors',  'படுக்கையறை உள்அலங்காரம்', 10),
  ('00000000-0000-4000-8000-000000000001', 'custom-furniture',   'Custom furniture',   'தனிப்பயன் தளபாடங்கள்', 11);

-- DEMO designs (no photographs; the apps render a labelled placeholder).
insert into public.designs (business_id, category_id, title, title_ta, description, dimensions, material_info,
                            price_estimate_min, price_estimate_max, is_demo)
select '00000000-0000-4000-8000-000000000001', c.id, d.title, d.title_ta, d.description, d.dimensions, d.material,
       d.pmin, d.pmax, true
from (values
  ('wooden-doors', '[DEMO] Teak panel main door', '[டெமோ] தேக்கு பேனல் முதன்மைக் கதவு',
     'Demo listing. Six-panel solid teak main door with brass hardware.', '7 ft × 3.5 ft', 'Solid teak, PU polish', 45000, 85000),
  ('bedroom-wardrobes', '[DEMO] Three-door sliding wardrobe', '[டெமோ] மூன்று கதவு ஸ்லைடிங் அலமாரி',
     'Demo listing. Sliding wardrobe with loft and internal drawers.', '7 ft × 6 ft × 2 ft', 'BWP plywood, 1 mm laminate', 60000, 120000),
  ('modular-kitchens', '[DEMO] L-shaped modular kitchen', '[டெமோ] L-வடிவ மாடுலர் சமையலறை',
     'Demo listing. L-shaped kitchen with tall unit and soft-close hinges.', '10 ft + 8 ft', 'Marine plywood, acrylic shutters', 150000, 320000),
  ('tv-showcases', '[DEMO] Floating TV unit with fluted panel', '[டெமோ] ஃப்ளூட்டட் பேனலுடன் டிவி யூனிட்',
     'Demo listing. Wall-mounted TV unit with fluted back panel and LED profile.', '8 ft × 7 ft', 'Plywood, veneer, PU finish', 40000, 90000)
) as d(slug, title, title_ta, description, dimensions, material, pmin, pmax)
join public.design_categories c on c.slug = d.slug and c.business_id = '00000000-0000-4000-8000-000000000001';

-- DEMO login accounts for local testing (password: WoodCraft#2026).
-- The on_auth_user_created trigger creates their profile + customer rows.
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                        confirmation_token, recovery_token, email_change_token_new, email_change)
values
  ('00000000-0000-0000-0000-000000000000', '10000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated',
   'owner@demo.woodcraft.test', extensions.crypt('WoodCraft#2026', extensions.gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Demo Owner"}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '10000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated',
   'staff@demo.woodcraft.test', extensions.crypt('WoodCraft#2026', extensions.gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Demo Staff"}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '10000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated',
   'customer@demo.woodcraft.test', extensions.crypt('WoodCraft#2026', extensions.gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Demo Customer","language":"ta"}', now(), now(), '', '', '', '');

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id, u.id::text,
       jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
       'email', now(), now(), now()
from auth.users u where u.email like '%@demo.woodcraft.test';

-- Promote demo owner/staff (seed runs as postgres, bypassing RLS).
update public.profiles set role = 'OWNER' where id = '10000000-0000-4000-8000-000000000001';
update public.profiles set role = 'STAFF' where id = '10000000-0000-4000-8000-000000000002';
update public.customers set deleted_at = now(), profile_id = null
 where profile_id in ('10000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002');
insert into public.workers (business_id, profile_id, full_name, trade)
values ('00000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', 'Demo Staff', 'CARPENTER');
