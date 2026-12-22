-- Gallery management: only the owner can create designs and manage their images.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

create function pg_temp.login(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
end $$;

insert into storage.objects (bucket_id, name)
values ('designs', '00000000-0000-4000-8000-000000000001/gallery-test.jpg');

select pg_temp.login('10000000-0000-4000-8000-000000000001');
select lives_ok($$ insert into public.designs (category_id, title, image_paths)
  select id, 'Owner design', array['00000000-0000-4000-8000-000000000001/gallery-test.jpg'] from public.design_categories limit 1 $$,
  'owner can add a design');
select is((select count(*)::int from storage.objects where bucket_id = 'designs'), 1, 'owner can see gallery image objects (needed to delete them)');
select lives_ok($$ update public.designs set is_published = false where title = 'Owner design' $$, 'owner can hide a design');

select pg_temp.login('10000000-0000-4000-8000-000000000003');
select is((select count(*)::int from public.designs where title = 'Owner design'), 0, 'customers do not see hidden designs');
select is((select count(*)::int from storage.objects where bucket_id = 'designs'), 0, 'customers cannot list gallery objects via the API');
select throws_ok($$ insert into public.designs (category_id, title) select id, 'Hack' from public.design_categories limit 1 $$,
  '42501', null, 'customers cannot add designs');
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('designs', '00000000-0000-4000-8000-000000000001/x.jpg') $$,
  '42501', null, 'customers cannot upload gallery images');

select pg_temp.login('10000000-0000-4000-8000-000000000002');
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('designs', '00000000-0000-4000-8000-000000000001/y.jpg') $$,
  '42501', null, 'staff cannot upload gallery images');

select * from finish();
rollback;
