// Loads shared content into the local database: node scripts/seed.mjs
// Safe to run again: rows are matched by slug or key and updated, so people keep their progress.
// Rows changed on the website (edited_at) are left as they are; hiding and "reviewed" marks are never undone.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { psql } from './db.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const read = (dir) =>
  existsSync(`${root}${dir}`)
    ? readdirSync(`${root}${dir}`).filter((f) => f.endsWith('.json')).sort().map((f) => JSON.parse(readFileSync(`${root}${dir}/${f}`, 'utf8')))
    : []
const literal = (value) => `$seed$${JSON.stringify(value).replaceAll('$seed$', '')}$seed$::jsonb`

const decks = read('content/decks')
const labels = existsSync(`${root}content/object-labels.json`) ? JSON.parse(readFileSync(`${root}content/object-labels.json`, 'utf8')) : []
const exams = read('content/private/exams')

psql(`begin;
create temp table d on commit drop as select value as j from jsonb_array_elements(${literal(decks)});
insert into decks (slug, language_code, title, description, level, topic, position, reviewed)
  select j->>'slug', j->>'language', j->>'title', coalesce(j->>'description',''), j->>'level', coalesce(j->>'topic',''), coalesce((j->>'position')::int,0), coalesce((j->>'reviewed')::boolean,false) from d
  on conflict (slug) do update set title=excluded.title, description=excluded.description, level=excluded.level, topic=excluded.topic, position=excluded.position, reviewed=excluded.reviewed where decks.edited_at is null;
create temp table w on commit drop as
  select j->>'slug' as slug, j->>'language' as language, j->>'level' as level, coalesce((j->>'reviewed')::boolean,false) as reviewed, x.value as j, x.ordinality as n,
    (j->>'language') || ':' || (x.value->>'term') || ':' || coalesce(x.value->>'sense','1') as key
  from d, jsonb_array_elements(j->'words') with ordinality x;
insert into words (key, language_code, term, reading, meaning_vi, example, example_reading, example_vi, emoji, level, reviewed)
  select distinct on (key) key, language, j->>'term', coalesce(j->>'reading',''), j->>'meaning', coalesce(j->>'example',''), coalesce(j->>'exampleReading',''), coalesce(j->>'exampleVi',''), coalesce(j->>'emoji',''), coalesce(j->>'level', level), reviewed from w order by key, slug
  on conflict (key) do update set reading=excluded.reading, meaning_vi=excluded.meaning_vi, example=excluded.example, example_reading=excluded.example_reading, example_vi=excluded.example_vi, emoji=excluded.emoji, level=excluded.level, reviewed=excluded.reviewed where words.edited_at is null;
delete from deck_words using decks where decks.id = deck_id and decks.words_edited_at is null and decks.slug in (select j->>'slug' from d);
insert into deck_words (deck_id, word_id, position)
  select decks.id, words.id, min(w.n) from w join decks on decks.slug = w.slug join words on words.key = w.key group by 1, 2
  on conflict (deck_id, word_id) do nothing;

insert into object_labels (class_index, name_en, name_zh, pinyin, name_vi)
  select (j->>'index')::int, j->>'en', j->>'zh', j->>'pinyin', j->>'vi' from jsonb_array_elements(${literal(labels)}) j
  on conflict (class_index) do update set name_en=excluded.name_en, name_zh=excluded.name_zh, pinyin=excluded.pinyin, name_vi=excluded.name_vi;

create temp table e on commit drop as select value as j from jsonb_array_elements(${literal(exams)});
insert into exams (slug, kind, language_code, title, description, minutes, reviewed, position)
  select j->>'slug', j->>'kind', j->>'language', j->>'title', coalesce(j->>'description',''), (j->>'minutes')::int, coalesce((j->>'reviewed')::boolean,false), coalesce((j->>'position')::int,0) from e
  on conflict (slug) do update set title=excluded.title, description=excluded.description, minutes=excluded.minutes, reviewed=exams.reviewed or excluded.reviewed, position=excluded.position;
insert into exam_passages (exam_id, key, skill, title, body, position)
  select exams.id, p.value->>'key', p.value->>'skill', coalesce(p.value->>'title',''), p.value->>'body', p.ordinality
  from e join exams on exams.slug = e.j->>'slug', jsonb_array_elements(coalesce(e.j->'passages','[]')) with ordinality p
  on conflict (exam_id, key) do update set skill=excluded.skill, title=excluded.title, body=excluded.body, position=excluded.position where exam_passages.edited_at is null;
create temp table q on commit drop as
  select exams.id as exam_id, x.value as j, x.ordinality as n from e join exams on exams.slug = e.j->>'slug', jsonb_array_elements(e.j->'questions') with ordinality x;
insert into exam_questions (exam_id, passage_id, key, part, skill, kind, prompt, choices, position)
  select q.exam_id, p.id, q.j->>'key', q.j->>'part', q.j->>'skill', q.j->>'kind', q.j->>'prompt', coalesce(q.j->'choices','[]'), q.n
  from q left join exam_passages p on p.exam_id = q.exam_id and p.key = q.j->>'passage'
  on conflict (exam_id, key) do update set passage_id=excluded.passage_id, part=excluded.part, skill=excluded.skill, kind=excluded.kind, prompt=excluded.prompt, choices=excluded.choices, position=excluded.position where exam_questions.edited_at is null;
insert into exam_answers (question_id, accepted, explanation)
  select x.id, q.j->'accepted', coalesce(q.j->>'explanation','') from q join exam_questions x on x.exam_id = q.exam_id and x.key = q.j->>'key' and x.edited_at is null
  on conflict (question_id) do update set accepted=excluded.accepted, explanation=excluded.explanation;
commit;`)
console.log(psql(`select (select count(*) from decks where slug is not null) as bo_tu, (select count(*) from words where key is not null) as tu, (select count(*) from object_labels) as do_vat, (select count(*) from exams) as de;`))
