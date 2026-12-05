-- Academy World Phase Four (1 of 4): "The Grocery Store Challenge" in the
-- Academy Market, inside the Money Lab.
--
-- Two new step types, checked here exactly like the browser checks them
-- (src/world/missions/schema.ts):
-- - sort: every card in its group (answer {"placements": {item: group}}).
-- - shop: a pretend basket (answer {"basket": [item, ...]}) that holds every
--   needed item, no unknown or repeated items, and fits the budget. Prices are
--   whole cents, so the sum is exact.

create or replace function public.world_check_step(step jsonb, answer jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case step ->> 'type'
    when 'talk' then true
    when 'pause' then true
    when 'choose' then exists (
      select 1 from jsonb_array_elements(step -> 'choices') c
      where (c ->> 'best')::boolean and c ->> 'id' = answer ->> 'choice')
    when 'reflect' then exists (
      select 1 from jsonb_array_elements(step -> 'choices') c
      where c ->> 'id' = answer ->> 'choice')
    when 'place' then
      jsonb_typeof(answer -> 'placements') = 'object'
      and (select count(*) from jsonb_object_keys(answer -> 'placements')) = jsonb_array_length(step -> 'items')
      and not exists (
        select 1 from jsonb_array_elements(step -> 'items') i
        where (answer -> 'placements' ->> (i ->> 'id')) is distinct from i ->> 'slot')
    when 'sequence' then
      jsonb_typeof(answer -> 'order') = 'array'
      and jsonb_array_length(answer -> 'order') = jsonb_array_length(step -> 'items')
      and not exists (
        select 1 from jsonb_array_elements(step -> 'items') with ordinality i (item, n)
        where (answer -> 'order' ->> (n::int - 1)) is distinct from item ->> 'id')
    when 'sort' then
      jsonb_typeof(answer -> 'placements') = 'object'
      and (select count(*) from jsonb_object_keys(answer -> 'placements')) = jsonb_array_length(step -> 'items')
      and not exists (
        select 1 from jsonb_array_elements(step -> 'items') i
        where (answer -> 'placements' ->> (i ->> 'id')) is distinct from i ->> 'bin')
    when 'shop' then
      coalesce(jsonb_typeof(answer -> 'basket') = 'array', false)
      -- No repeats, and nothing that isn't in the store.
      and (select count(distinct b) from jsonb_array_elements_text(answer -> 'basket') b) = jsonb_array_length(answer -> 'basket')
      and not exists (
        select 1 from jsonb_array_elements_text(answer -> 'basket') b
        where not exists (select 1 from jsonb_array_elements(step -> 'items') i where i ->> 'id' = b))
      -- Every needed item is in the basket.
      and not exists (
        select 1 from jsonb_array_elements(step -> 'items') i
        where (i ->> 'need')::boolean and not (answer -> 'basket') @> jsonb_build_array(i ->> 'id'))
      -- And it fits the budget.
      and coalesce((
        select sum((i ->> 'price')::int) from jsonb_array_elements(step -> 'items') i
        where (answer -> 'basket') @> jsonb_build_array(i ->> 'id')), 0) <= (step ->> 'budget')::int
    else false
  end;
$$;

-- ---------------------------------------------------------------------------
-- The mission. Its definition must match
-- src/world/missions/grocery-store-challenge.json exactly (a unit test checks).
-- Draft wording: published so it can be tested behind the academy_world flag.
-- Premium (approved decision 8: only the starter adventure is free).
-- ---------------------------------------------------------------------------
insert into public.world_missions (slug, title, program_slug, scene, is_premium, current_version, status)
values ('grocery-store-challenge', 'The Grocery Store Challenge', 'money-masters', 'grocery', true, 1, 'published')
on conflict (slug) do nothing;

insert into public.world_mission_versions (mission_id, version, definition)
select m.id, 1, $mission${"slug":"grocery-store-challenge","version":1,"title":"The Grocery Store Challenge","status_note":"DRAFT WORDING for Jay's review. Pretend money only. Needs educator review before children use it.","program":"money-masters","scene":"grocery","characters":["cameron"],"age_band":"6-11","minutes":10,"is_premium":true,"objective":"Practice a grocery trip with a pretend budget: tell needs from wants, compare prices, stay within the budget, add up the total, count the change and thank the cashier.","assessment":"Each step checks one answer. A wrong answer gets a kind explanation and another try. Finishing shows practice, not mastery: the parent-verified Money Masters challenges do that.","accessibility":"Every step also works as picture cards in Classic Mode, with no 3D, no timers and no reading speed. Prices are whole dollars. Lines can be read aloud, repeated or skipped.","parent_follow_up":"Write a short shopping list together, mark the needs first, and let your child find one price on your next trip.","reward":{"stamp":"grocery-store-challenge","title":"Smart Shopper stamp","icon":"🛒"},"follow_up":{"title":"Try it at home","text":"Help your grown-up write the next shopping list. Put the needs at the top!","badge":"money-masters","number":9},"steps":[{"id":"welcome","type":"talk","animation":"wave","lines":["Hey, welcome to the Academy Market! I'm so glad you came!","We're shopping for a picnic lunch, and we have 10 pretend dollars to spend.","I get excited in stores and want to grab everything. Let's slow down and plan together."]},{"id":"needs-wants","type":"sort","prompt":"First, our list! Which things do we need for lunch, and which are just nice to have?","bins":[{"id":"need","icon":"✅","label":"Need for lunch"},{"id":"want","icon":"💭","label":"Nice to have"}],"items":[{"id":"bread","icon":"🍞","label":"Bread","bin":"need"},{"id":"apples","icon":"🍎","label":"Apples","bin":"need"},{"id":"cheese","icon":"🧀","label":"Cheese","bin":"need"},{"id":"water","icon":"💧","label":"Water","bin":"need"},{"id":"candy","icon":"🍬","label":"Candy","bin":"want"},{"id":"toy","icon":"🚗","label":"Toy car","bin":"want"},{"id":"balloons","icon":"🎈","label":"Balloons","bin":"want"}],"hint":"A need is something we must have for lunch. Could we have a picnic without it?","explanation":"Bread, apples, cheese and water are our needs. Candy, toys and balloons are fun, but lunch works without them."},{"id":"compare","type":"choose","prompt":"Two bottles of water are the same size. One costs $1 and the other costs $3. Which one is the smart buy?","choices":[{"id":"one","icon":"💧","text":"The $1 bottle.","best":true,"response":"Smart shopping! Same water, and we keep $2 for something else."},{"id":"three","icon":"✨","text":"The $3 bottle, because it has a shiny label.","best":false,"response":"That label is pretty! But inside it's the same water. Which one leaves more money for lunch?"},{"id":"both","icon":"🧺","text":"Both bottles.","best":false,"response":"We only need one bottle for our picnic. Which one costs less?"}],"hint":"When two things are the same, look at the price tags."},{"id":"basket","type":"shop","prompt":"Now fill the basket! Get everything we need, and stay inside our 10 dollars.","budget":1000,"items":[{"id":"bread","icon":"🍞","label":"Bread","price":200,"need":true},{"id":"apples","icon":"🍎","label":"Apples","price":300,"need":true},{"id":"cheese","icon":"🧀","label":"Cheese","price":300,"need":true},{"id":"water","icon":"💧","label":"Water","price":100,"need":true},{"id":"candy","icon":"🍬","label":"Candy","price":200,"need":false},{"id":"toy","icon":"🚗","label":"Toy car","price":500,"need":false},{"id":"sticker","icon":"⭐","label":"Sticker","price":100,"need":false}],"hint":"Put in the four needs first: bread, apples, cheese and water. Then see how much is left.","explanation":"Great job! Every need is in the basket and we stayed inside our budget."},{"id":"total","type":"choose","prompt":"Let's add up the needs: bread $2, apples $3, cheese $3 and water $1. What is the total?","choices":[{"id":"nine","icon":"🧮","text":"$9","best":true,"response":"Yes! 2 + 3 + 3 + 1 makes 9 dollars."},{"id":"eight","icon":"🧮","text":"$8","best":false,"response":"So close! Try adding them one at a time: 2, then 3 more, then 3 more, then 1 more."},{"id":"ten","icon":"🧮","text":"$10","best":false,"response":"That's how much we brought. Let's add just the prices: 2 + 3 + 3 + 1."}],"hint":"Count up: 2... 5... 8... and one more."},{"id":"change","type":"choose","prompt":"At the checkout we pay with a $10 bill. Our needs cost $9. How much change should we get back?","choices":[{"id":"one","icon":"💵","text":"$1","best":true,"response":"Exactly! 10 take away 9 leaves 1 dollar. Always check your change."},{"id":"zero","icon":"🤷","text":"Nothing","best":false,"response":"We paid a bit more than the total, so some money comes back. How much more did we pay?"},{"id":"nine","icon":"💵","text":"$9","best":false,"response":"Nine is what we spent. What is left from 10 after we spend 9?"}],"hint":"Start at 9 and count up to 10."},{"id":"cashier","type":"choose","prompt":"The cashier hands you the bag and your change. What do you say?","choices":[{"id":"thanks","icon":"😊","text":"\"Thank you! Have a nice day.\"","best":true,"response":"So kind! Cashiers help lots of people every day, and a thank-you makes their day brighter."},{"id":"grab","icon":"🏃","text":"Grab the bag and run to the door.","best":false,"response":"You're ready for the picnic! First, what could you say to the person who helped you?"},{"id":"count","icon":"🔢","text":"Count the change and walk away without a word.","best":false,"response":"Counting your change is smart! Can you add a kind word too?"}],"hint":"Which answer uses kind words?"},{"id":"trip-order","type":"sequence","prompt":"Put a smart shopping trip in order. Tap them from first to last.","items":[{"id":"list","icon":"📝","text":"Make a list with the needs first"},{"id":"budget","icon":"💵","text":"Check how much money we have"},{"id":"compare","icon":"🔍","text":"Find our things and compare prices"},{"id":"pay","icon":"🛒","text":"Pay at the checkout and say thank you"},{"id":"change","icon":"🪙","text":"Check our change"}],"hint":"What do we do before we even go into the store? And what happens after we pay?","explanation":"List, budget, compare, pay, check the change. That's a smart shopper!"},{"id":"reflect","type":"reflect","prompt":"What would you like to help with on your family's next shopping trip?","choices":[{"id":"list","icon":"📝","text":"Writing the list"},{"id":"prices","icon":"🔍","text":"Finding prices"},{"id":"change","icon":"🪙","text":"Counting the change"}],"response":"Great choice! Your grown-up will love having a smart shopper on the team."},{"id":"goodbye","type":"talk","animation":"nod","lines":["We did it! Our picnic basket is ready, and we still have a dollar left over.","You sorted needs and wants, compared prices, stayed in budget and checked the change.","Here is your Smart Shopper stamp. Now help with a shopping list at home!"]}]}$mission$::jsonb
from public.world_missions m where m.slug = 'grocery-store-challenge'
on conflict (mission_id, version) do nothing;
