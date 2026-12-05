-- Academy World (3D Adventure Mode), Phase One: the switch only.
-- Off by default: the world page returns 404 for children until the owner
-- turns it on in Admin > Feature flags. Later phases add world_preferences,
-- world_missions and the other tables in docs/world/GROWING_UP_ACADEMY_WORLD.md.
insert into public.feature_flags (key, description, enabled)
values ('academy_world', 'Academy World, the optional 3D Adventure Mode (draft). Keep off for children until Jay approves.', false)
on conflict (key) do nothing;
