import type { LanguageCode } from '@/config/learning'

export type PlanLanguage = { code: LanguageCode; isPrimary: boolean; share: number }

/** The language furthest behind its weekly share. `done` counts this week's finished sessions. */
export function pickLanguage(languages: PlanLanguage[], done: Partial<Record<string, number>>): LanguageCode | null {
  const total = languages.reduce((sum, l) => sum + (done[l.code] ?? 0), 0)
  const behind = (l: PlanLanguage) => (l.share / 100) * (total + 1) - (done[l.code] ?? 0)
  const ordered = [...languages].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary))
  return ordered.reduce<PlanLanguage | null>((best, l) => (!best || behind(l) > behind(best) + 1e-9 ? l : best), null)?.code ?? null
}
