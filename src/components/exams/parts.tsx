import { BriefcaseBusiness, Clock, GraduationCap, Info, ListChecks, type LucideIcon } from 'lucide-react'
import type { ExamKind } from '@/config/exams'
import { examText as t } from '@/i18n/exams'

const KIND_LOOK: Record<ExamKind, { tile: string; icon: LucideIcon | null }> = {
  toeic: { tile: 'bg-en-soft text-en', icon: BriefcaseBusiness },
  ielts: { tile: 'bg-en-soft text-en', icon: GraduationCap },
  hsk: { tile: 'bg-zh-soft text-zh', icon: null },
}

/** The coloured square that stands for an exam family. HSK shows a Chinese character instead of a drawing. */
export function KindTile({ kind, size = 44 }: { kind: ExamKind; size?: number }) {
  const { tile, icon: Icon } = KIND_LOOK[kind]
  return (
    <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-[14px] ${tile}`} style={{ width: size, height: size }}>
      {Icon ? (
        <Icon size={size * 0.5} />
      ) : (
        <span lang="zh-Hans" className="font-han font-bold" style={{ fontSize: size * 0.5, lineHeight: 1 }}>
          汉
        </span>
      )}
    </span>
  )
}

export function ExamMeta({ minutes, questions }: { minutes: number; questions: number }) {
  return (
    <span className="flex flex-wrap gap-2">
      <span className="chip">
        <Clock aria-hidden="true" size={15} />
        {t.minutes(minutes)}
      </span>
      <span className="chip">
        <ListChecks aria-hidden="true" size={15} />
        {t.questions(questions)}
      </span>
    </span>
  )
}

/** Said quietly wherever a paper is shown: nobody has checked it. */
export function Unreviewed({ className = '' }: { className?: string }) {
  return (
    <span className={`flex items-start gap-1.5 text-sm text-muted ${className}`}>
      <Info aria-hidden="true" size={16} className="mt-0.5 shrink-0" />
      {t.unreviewed}
    </span>
  )
}

/** The standing caveat about scores, as a quiet footnote. */
export function NotOfficial({ extra, className = '' }: { extra?: string | false; className?: string }) {
  return (
    <div className={`flex items-start gap-2.5 rounded-btn bg-raised p-3.5 text-sm text-muted ${className}`}>
      <Info aria-hidden="true" size={18} className="mt-0.5 shrink-0" />
      <div className="flex min-w-0 flex-col gap-1">
        {extra && <p>{extra}</p>}
        <p>{t.notOfficial}</p>
      </div>
    </div>
  )
}
