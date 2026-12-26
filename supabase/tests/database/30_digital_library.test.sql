-- Digital Library: drafts stay private, plans open books, certificates are earned.
begin;
create extension if not exists pgtap with schema extensions;
select plan(37);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a1111111-1111-1111-1111-111111111111', 'free.parent@example.test', '{"display_name":"Free"}', 'authenticated', 'authenticated'),
  ('a2222222-2222-2222-2222-222222222222', 'premium.parent@example.test', '{"display_name":"Premium"}', 'authenticated', 'authenticated'),
  ('a3333333-3333-3333-3333-333333333333', 'book.editor@example.test', '{"display_name":"Editor"}', 'authenticated', 'authenticated'),
  ('a4444444-4444-4444-4444-444444444444', 'book.reviewer@example.test', '{"display_name":"Reviewer"}', 'authenticated', 'authenticated');
insert into public.staff_roles (user_id, role) values ('a3333333-3333-3333-3333-333333333333', 'content_editor'), ('a4444444-4444-4444-4444-444444444444', 'content_reviewer');

create temporary table t as select
  (select id from public.households where created_by = 'a1111111-1111-1111-1111-111111111111') as free_house,
  (select id from public.households where created_by = 'a2222222-2222-2222-2222-222222222222') as paid_house,
  (select id from public.storybooks where slug = 'the-first-class') as book;
grant select on t to anon, authenticated;
insert into public.consent_records (household_id, given_by, notice_version, method, signer_name)
select free_house, 'a1111111-1111-1111-1111-111111111111'::uuid, 'test', 'email_plus'::public.consent_method, 'Free Parent' from t union all
select paid_house, 'a2222222-2222-2222-2222-222222222222'::uuid, 'test', 'email_plus'::public.consent_method, 'Premium Parent' from t;
insert into public.child_profiles (household_id, nickname, birth_year, division_id)
select free_house, 'Freya', 2017, (select id from public.divisions where slug = 'junior') from t union all
select paid_house, 'Percy', 2017, (select id from public.divisions where slug = 'junior') from t;
insert into public.subscriptions (household_id, plan_id, status) select paid_house, (select id from public.plans where slug = 'premium'), 'active' from t;
create temporary table tok (who text, token text);
grant select, insert on tok to anon, authenticated;
set local role authenticated;
set local request.jwt.claims = '{"sub":"a1111111-1111-1111-1111-111111111111","role":"authenticated"}';
insert into tok select 'free', public.child_session_open((select id from public.child_profiles where nickname = 'Freya'));
set local request.jwt.claims = '{"sub":"a2222222-2222-2222-2222-222222222222","role":"authenticated"}';
insert into tok select 'paid', public.child_session_open((select id from public.child_profiles where nickname = 'Percy'));

-- The seed holds the illustrated edition as a draft; everyone still reads edition 1.
reset role; set local role anon; set local request.jwt.claims = '{"role":"anon"}';
select is((select edition from public.library_books() where slug = 'the-first-class'), 1, 'the old edition is still live');
select is((select count(*)::int from public.storybook_pages where edition = 2), 0, 'visitors cannot see draft pages');
select is((select count(*)::int from public.activities where edition = 2), 0, 'visitors cannot see draft activities');
select ok(not public.storybook_file_allowed('the-first-class', 2, 'cover.webp'), 'a draft cover is private');
select throws_ok('select * from public.storybook_editions', '42501', null, 'visitors cannot list editions');
select throws_ok($$select public.storybook_import('{}'::jsonb)$$, '42501', null, 'visitors cannot load books');

-- Editors load and change drafts but cannot publish. Two-step sign-in is required.
reset role; set local role authenticated;
set local request.jwt.claims = '{"sub":"a3333333-3333-3333-3333-333333333333","role":"authenticated","aal":"aal1"}';
select throws_ok($$select public.storybook_import('{"slug":"x-book"}'::jsonb)$$, '42501', null, 'staff need two-step sign-in');
set local request.jwt.claims = '{"sub":"a3333333-3333-3333-3333-333333333333","role":"authenticated","aal":"aal2"}';
select is((select count(*)::int from public.storybook_pages where edition = 2 and storybook_id = (select book from t)), 40, 'an editor sees the 40 draft pages');
select throws_ok(format('select public.storybook_publish(%L, 2, ''free'', 0)', (select book from t)), '42501', null, 'an editor cannot publish');
select ok(public.can_edit_book_file('the-first-class/2/cover.webp'), 'an editor may add draft files');
select ok(not public.can_edit_book_file('the-first-class/1/cover.webp'), 'an editor may not change a live edition''s files');
select ok(not public.can_edit_book_file('the-first-class/2/../cover.webp'), 'only plain file names');
update public.storybook_pages set layout = 'story' where edition = 1 and page_number = 2 and storybook_id = (select book from t);
select is((select layout from public.storybook_pages where edition = 1 and page_number = 2 and storybook_id = (select book from t)), 'intro', 'an editor cannot change a live page');

-- Publishing needs every picture.
set local request.jwt.claims = '{"sub":"a4444444-4444-4444-4444-444444444444","role":"authenticated","aal":"aal2"}';
select is(cardinality(public.storybook_missing_files((select book from t), 2)), 48, 'all 48 pictures are missing at first');
select throws_ok(format('select public.storybook_publish(%L, 2, ''premium'', 6)', (select book from t)), 'P0001', null, 'no publishing without pictures');
reset role;
insert into storage.objects (bucket_id, name)
select 'books', 'the-first-class/2/' || f from (
  select 'cover.webp' as f union select content -> 'picture' ->> 'file' from public.storybook_pages where edition = 2 and content ? 'picture'
  union select x #>> '{}' from public.activities a, jsonb_path_query(a.config, '$.**.file') x where a.edition = 2) q;
set local role authenticated;
select lives_ok(format('select public.storybook_publish(%L, 2, ''premium'', 6, now() + interval ''1 day'')', (select book from t)), 'a reviewer can schedule it');
select is((select edition from public.library_books() where slug = 'the-first-class'), 1, 'a scheduled edition waits');
select lives_ok(format('select public.storybook_publish(%L, 2, ''premium'', 6)', (select book from t)), 'a reviewer can publish it now');

-- Live for Premium: a free family gets six pages, a paying one the whole book.
reset role; set local role anon; set local request.jwt.claims = '{"role":"anon"}';
select is((select page_count from public.library_books() where slug = 'the-first-class'), 40, 'the 40-page edition is live');
select is((select count(*)::int from public.storybook_pages where storybook_id = (select book from t)), 0, 'its pages cannot be read around the lock');
select is(jsonb_array_length(public.read_storybook('the-first-class', (select token from tok where who = 'free')) -> 'pages'), 6, 'a free family reads the preview');
select is(jsonb_array_length(public.read_storybook('the-first-class', (select token from tok where who = 'paid')) -> 'pages'), 40, 'a premium family reads it all');
select ok(not public.storybook_file_allowed('the-first-class', 2, 'page-07.webp', (select token from tok where who = 'free')), 'a locked picture stays locked');
select ok(public.storybook_file_allowed('the-first-class', 2, 'page-06.webp', (select token from tok where who = 'free')), 'a preview picture opens');
select ok(public.storybook_file_allowed('the-first-class', 2, 'page-07.webp', (select token from tok where who = 'paid')), 'a premium family''s picture opens');
select ok(public.storybook_file_allowed('the-first-class', 2, 'cover.webp') and public.storybook_file_allowed('the-first-class', 2, 'p33-a.webp'), 'covers and companion pictures are open');
select ok(not public.storybook_file_allowed('the-first-class', 2, 'book.pdf', (select token from tok where who = 'paid')), 'downloads are for signed-in parents');
select ok(not public.child_save_reading((select token from tok where who = 'free'), (select book from t), 7, 40, false), 'progress stops at the preview');
select ok(not public.child_save_reading((select token from tok where who = 'paid'), (select book from t), 3, 3, true), 'a made-up book length is refused');

-- The certificate needs the last page and all five activities.
select ok(public.child_save_reading((select token from tok where who = 'paid'), (select book from t), 40, 40, true), 'the last page is saved');
select is(jsonb_array_length(public.child_certificates((select token from tok where who = 'paid'))), 0, 'reading alone is not enough');
do $$ declare a uuid; begin
  for a in select id from public.activities where edition = 2 order by sort_order loop
    perform public.child_record_activity((select token from tok where who = 'paid'), a, false);
  end loop; end $$;
select is(public.child_certificates((select token from tok where who = 'paid')) -> 0 ->> 'kind', 'book', 'trying every activity earns it');

-- Free for everyone, then taken back.
reset role; set local role authenticated; set local request.jwt.claims = '{"sub":"a4444444-4444-4444-4444-444444444444","role":"authenticated","aal":"aal2"}';
select lives_ok(format('select public.storybook_set_access(%L, 2, ''free'', 0)', (select book from t)), 'a reviewer can open it to everyone');
select is(jsonb_array_length(public.read_storybook('the-first-class', (select token from tok where who = 'free')) -> 'pages'), 40, 'then a free family reads it all');
select lives_ok(format('select public.storybook_unpublish(%L, 2)', (select book from t)), 'a reviewer can take it back');
select is((select edition from public.library_books() where slug = 'the-first-class'), 1, 'the edition before returns');
select is(public.child_reading((select token from tok where who = 'paid')) -> 0 ->> 'page_number', '1', 'a place in another edition starts over');

select * from finish();
rollback;
