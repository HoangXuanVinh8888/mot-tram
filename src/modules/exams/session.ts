import { EXAM } from '@/config/exams'

export type Mode = 'exam' | 'practice'

const endsAt = (startedAt: string, minutes: number) => Date.parse(startedAt) + minutes * 60_000

export function remainingSeconds(startedAt: string, minutes: number, now: Date): number {
  return Math.max(0, Math.ceil((endsAt(startedAt, minutes) - now.getTime()) / 1000))
}

export function isTooLate(startedAt: string, minutes: number, now: Date): boolean {
  return now.getTime() > endsAt(startedAt, minutes) + EXAM.graceSeconds * 1000
}

/** A transcript without the "W:" or "男：" labels, which would otherwise be read aloud. */
export function playableText(body: string): string {
  return body.replace(/^\s*(?:M|W|Man|Woman|男|女)\s*[:：]\s*/gm, '')
}
