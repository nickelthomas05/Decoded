-- Check one daily-quiz answer in a single round trip: verify it's today's question, lock in the first answer,
-- and return the result plus the story's terms (and which the reader has already proven) for learned words.
create or replace function public.check_daily_answer(qid uuid, pick smallint)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  today date := private.latest_feed_date();
  q record;
  locked smallint;
  fresh boolean := false;
begin
  if uid is null then
    return jsonb_build_object('error', 'signin');
  end if;
  if pick is null or pick < 0 or pick > 3 then
    return jsonb_build_object('error', 'bad');
  end if;

  select qq.id, qq.question, qq.options, qq.answer_index, qq.explanation, qq.position, s.feed_date, s.id as story_id
    into q
    from public.quiz_questions qq
    join public.stories s on s.id = qq.story_id
   where qq.id = qid;
  if not found or q.position <> 0 or q.feed_date is distinct from today then
    return jsonb_build_object('error', 'stale');
  end if;

  -- An answer given earlier (one at a time, or in a quiz finished before instant answers existed) stays locked.
  select r.chosen into locked from public.quiz_responses r where r.user_id = uid and r.question_id = qid;
  if locked is null then
    select (a.answers ->> qid::text)::smallint into locked from public.quiz_attempts a where a.user_id = uid and a.feed_date = today;
  end if;
  if locked is null then
    insert into public.quiz_responses (user_id, question_id, feed_date, chosen, correct)
    values (uid, qid, today, pick, pick = q.answer_index)
    on conflict (user_id, question_id) do nothing
    returning chosen into locked;
    if locked is not null then
      fresh := true;
    else
      select r.chosen into locked from public.quiz_responses r where r.user_id = uid and r.question_id = qid;
    end if;
  end if;

  return jsonb_build_object(
    'chosen', locked,
    'answer_index', q.answer_index,
    'explanation', q.explanation,
    'fresh', fresh,
    'question', q.question,
    'options', q.options,
    'terms', coalesce((
      select jsonb_agg(jsonb_build_object(
        'slug', t.slug, 'term', t.term, 'definition', t.definition,
        'proven', exists (select 1 from public.learned_terms l where l.user_id = uid and l.term_slug = t.slug and l.source = 'quiz')))
        from public.story_terms st
        join public.terms t on t.slug = st.term_slug
       where st.story_id = q.story_id), '[]'::jsonb)
  );
end;
$$;

revoke execute on function public.check_daily_answer(uuid, smallint) from public;
grant execute on function public.check_daily_answer(uuid, smallint) to anon, authenticated;
