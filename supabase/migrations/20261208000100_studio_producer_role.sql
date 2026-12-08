-- Animation Studio, Phase 2: a production-team role.
-- Kept in its own migration because Postgres cannot use a new enum value in
-- the same transaction that adds it. A producer can work in the Animation
-- Studio only: no family data, billing, plans or curriculum publishing.
alter type public.staff_role add value if not exists 'producer';
