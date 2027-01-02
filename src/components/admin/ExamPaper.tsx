'use client'

import { Check, Pencil, Plus, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Problem } from '@/components/plan/Problem'
import { useAction } from '@/components/plan/useAction'
import { EXAM_LIMITS } from '@/config/admin'
import { adminText as t } from '@/i18n/admin'
import { checkPassage, checkQuestion, type QuestionDraft } from '@/modules/admin/checks'
import type { AdminError } from '@/server/quan-tri/common'
import { editPassage, editQuestion } from '@/server/quan-tri/exam-actions'
import { errorText } from './AdminButton'

type Skill = 'listening' | 'reading'
type Question = QuestionDraft & { id: string; passageId: string | null; number: number; part: string; skill: Skill; kind: 'choice' | 'text'; edited: boolean }
type Passage = { id: string; skill: Skill; title: string; body: string; edited: boolean }

const TEXT = 'whitespace-pre-wrap [overflow-wrap:anywhere]'
const AREA = 'input !h-auto py-2.5'
const EDIT = 'btn btn-ghost btn-auto btn-sm shrink-0 text-muted'

function Buttons({ pending, ready, onClose }: { pending: boolean; ready: boolean; onClose: () => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      <button type="submit" className="btn btn-sm btn-auto" disabled={!ready}>
        {pending ? t.saving : t.save}
      </button>
      <button type="button" className="btn btn-sm btn-ghost btn-auto" onClick={onClose}>
        {t.cancel}
      </button>
    </div>
  )
}

function PassageForm({ passage, onClose }: { passage: Passage; onClose: () => void }) {
  const [draft, setDraft] = useState({ title: passage.title, body: passage.body })
  const [refused, setRefused] = useState(false)
  const { run, pending, error, ready } = useAction<AdminError>()
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const valid = checkPassage(draft).ok
    setRefused(!valid)
    if (valid) run(() => editPassage(passage.id, draft), onClose)
  }
  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3 rounded-card border border-line bg-raised p-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="passage-title" className="font-semibold">
          {t.exams.passageTitle}
        </label>
        <input id="passage-title" className="input" value={draft.title} maxLength={EXAM_LIMITS.passageTitle} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="passage-body" className="font-semibold">
          {t.exams.passageBody}
        </label>
        <textarea id="passage-body" className={AREA} rows={12} autoFocus value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} />
      </div>
      <p className="text-sm text-muted">{t.exams.resultsNote}</p>
      <Problem online message={refused ? t.exams.passageProblem : errorText(error)} />
      <Buttons pending={pending} ready={ready} onClose={onClose} />
    </form>
  )
}

function QuestionForm({ question, onClose }: { question: Question; onClose: () => void }) {
  const choice = question.kind === 'choice'
  const [prompt, setPrompt] = useState(question.prompt)
  const [choices, setChoices] = useState(question.choices.length ? question.choices : ['', ''])
  const [right, setRight] = useState(question.choices.indexOf(question.accepted[0] ?? ''))
  const [accepted, setAccepted] = useState(question.accepted.join('\n'))
  const [explanation, setExplanation] = useState(question.explanation)
  const [problem, setProblem] = useState<ReturnType<typeof checkQuestion>['problem']>(null)
  const { run, pending, error, ready } = useAction<AdminError>()

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const draft: QuestionDraft = {
      prompt,
      choices: choice ? choices : [],
      accepted: choice ? (choices[right] !== undefined ? [choices[right]] : []) : accepted.split('\n').filter((line) => line.trim()),
      explanation,
    }
    const checked = checkQuestion(question.kind, draft)
    setProblem(checked.problem)
    if (!checked.problem) run(() => editQuestion(question.id, draft), onClose)
  }
  const removeChoice = (index: number) => {
    setChoices(choices.filter((_, i) => i !== index))
    setRight(right === index ? -1 : right > index ? right - 1 : right)
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3 rounded-card border border-line bg-raised p-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="q-prompt" className="font-semibold">
          {t.exams.prompt}
        </label>
        <textarea id="q-prompt" className={AREA} rows={3} autoFocus value={prompt} onChange={(e) => setPrompt(e.target.value)} />
      </div>
      {choice ? (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 font-semibold">{t.exams.choices}</legend>
          <p className="text-sm text-muted">{t.exams.right}:</p>
          {choices.map((value, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                type="radio"
                name={`right-${question.id}`}
                className="size-6 shrink-0"
                checked={right === i}
                aria-label={t.exams.isRight(i + 1)}
                title={t.exams.right}
                onChange={() => setRight(i)}
              />
              <input
                className="input"
                aria-label={t.exams.choice(i + 1)}
                value={value}
                onChange={(e) => setChoices(choices.map((one, at) => (at === i ? e.target.value : one)))}
              />
              {choices.length > 2 && (
                <button type="button" className={`${EDIT} !px-0`} aria-label={t.exams.removeChoice(i + 1)} title={t.exams.removeChoice(i + 1)} onClick={() => removeChoice(i)}>
                  <X aria-hidden="true" size={18} />
                </button>
              )}
            </div>
          ))}
          <p className="text-sm text-muted">{t.exams.choiceNote}</p>
          {choices.length < EXAM_LIMITS.choices && (
            <button type="button" className="btn btn-ghost btn-auto btn-sm self-start" onClick={() => setChoices([...choices, ''])}>
              <Plus aria-hidden="true" size={17} />
              {t.exams.addChoice}
            </button>
          )}
        </fieldset>
      ) : (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="q-accepted" className="font-semibold">
            {t.exams.accepted}
          </label>
          <textarea id="q-accepted" className={AREA} rows={3} aria-describedby="q-accepted-hint" value={accepted} onChange={(e) => setAccepted(e.target.value)} />
          <p id="q-accepted-hint" className="text-sm text-muted">
            {t.exams.acceptedHint}
          </p>
        </div>
      )}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="q-explanation" className="font-semibold">
          {t.exams.explanation}
        </label>
        <textarea id="q-explanation" className={AREA} rows={3} value={explanation} onChange={(e) => setExplanation(e.target.value)} />
      </div>
      <p className="text-sm text-muted">{t.exams.resultsNote}</p>
      <Problem online message={problem ? t.exams.problems[problem] : errorText(error)} />
      <Buttons pending={pending} ready={ready} onClose={onClose} />
    </form>
  )
}

function QuestionView({ question, onEdit }: { question: Question; onEdit: () => void }) {
  return (
    <>
      <div className="flex items-start justify-between gap-2">
        <h3 className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold">
          {t.exams.question(question.number)}
          <span className="text-sm font-normal text-muted">
            {question.part}, {t.exams.skills[question.skill]}
          </span>
          {question.edited && <span className="chip">{t.edited}</span>}
        </h3>
        <button type="button" className={EDIT} aria-label={t.exams.editQuestion(question.number)} onClick={onEdit}>
          <Pencil aria-hidden="true" size={17} />
          {t.edit}
        </button>
      </div>
      <p className={TEXT}>{question.prompt}</p>
      {question.kind === 'choice' ? (
        <ul className="mt-1.5 flex flex-col gap-0.5">
          {question.choices.map((one, i) => {
            const right = question.accepted.includes(one)
            return (
              <li key={i} className={`flex items-start gap-2 [overflow-wrap:anywhere] ${right ? 'font-semibold text-ok' : ''}`}>
                <span className="mt-1 flex size-4 shrink-0 items-center justify-center">{right ? <Check aria-hidden="true" size={16} strokeWidth={3} /> : <span aria-hidden="true" className="size-1.5 rounded-full bg-line-strong" />}</span>
                <span className="min-w-0">
                  {one}
                  {right && <span className="sr-only"> ({t.exams.right})</span>}
                </span>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="mt-1.5 [overflow-wrap:anywhere]">
          <span className="text-muted">{t.exams.answer}: </span>
          <strong className="font-semibold text-ok">{question.accepted.join(' / ')}</strong>
        </p>
      )}
      {question.accepted.length === 0 && <p className="font-semibold text-danger">{t.exams.noAnswer}</p>}
      <p className={`mt-1.5 text-sm text-muted ${TEXT}`}>
        <span className="font-semibold">{t.exams.explanation}: </span>
        {question.explanation}
      </p>
    </>
  )
}

/**
 * The whole paper with answers. Only one form exists at a time (`open` is the id being edited),
 * so a paper of a hundred questions is a hundred short blocks of text and nothing more.
 */
export function ExamPaper({ passages, list }: { passages: Passage[]; list: Question[] }) {
  const [open, setOpen] = useState<string | null>(null)
  const close = () => setOpen(null)
  const byId = new Map(passages.map((passage) => [passage.id, passage]))
  const groups: { passage: Passage | null; questions: Question[] }[] = []
  for (const question of list) {
    const last = groups.at(-1)
    if (last && (last.passage?.id ?? null) === question.passageId) last.questions.push(question)
    else groups.push({ passage: (question.passageId && byId.get(question.passageId)) || null, questions: [question] })
  }

  return (
    <div className="flex flex-col gap-4">
      {groups.map(({ passage, questions }) => (
        <section key={questions[0]!.id} aria-label={passage ? passage.title || t.exams.passageUntitled : t.exams.loose} className="card flex flex-col gap-4 !p-4 sm:!p-5">
          {passage &&
            (open === passage.id ? (
              <PassageForm passage={passage} onClose={close} />
            ) : (
              <div className="rounded-btn bg-raised p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[1.0625rem]">
                    {passage.title || t.exams.passageUntitled}
                    <span className="text-sm font-normal text-muted">
                      {t.exams.passage}, {t.exams.skills[passage.skill]}
                    </span>
                    {passage.edited && <span className="chip !bg-surface">{t.edited}</span>}
                  </h2>
                  <button type="button" className={EDIT} aria-label={`${t.exams.editPassage}: ${passage.title || t.exams.passageUntitled}`} onClick={() => setOpen(passage.id)}>
                    <Pencil aria-hidden="true" size={17} />
                    {t.edit}
                  </button>
                </div>
                <p className={`mt-1 ${TEXT}`}>{passage.body}</p>
              </div>
            ))}
          <ol className="flex flex-col divide-y divide-line">
            {questions.map((question) => (
              <li key={question.id} className="py-3 first:pt-0 last:pb-0">
                {open === question.id ? <QuestionForm question={question} onClose={close} /> : <QuestionView question={question} onEdit={() => setOpen(question.id)} />}
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  )
}
