-- My Growth Journey, Phase Two (parent side): optional Every Ability course
-- suggestions saved with each plan ("You might also like"), never added to
-- the plan unless the parent taps Add.

alter table public.learning_plans
  add column suggestions jsonb not null default '[]'::jsonb
    check (jsonb_typeof(suggestions) = 'array' and jsonb_array_length(suggestions) <= 5);
