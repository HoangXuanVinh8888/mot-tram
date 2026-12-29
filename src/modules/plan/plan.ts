import { LANGUAGES, LEARNING, LEVELS, SELF_RATED_LEVEL, SESSION_MINUTES, type LanguageCode, type SessionMinutes } from '@/config/learning'

export const HABIT_MAX = 80
export const SELF_CHOICES = ['beginner', 'some', 'master'] as const
export type SelfChoice = (typeof SELF_CHOICES)[number]

export type Plan = {
  primary: LanguageCode
  secondary: LanguageCode | null
  /** Percent of the week for the main language. */
  primaryShare: number
  daysPerWeek: number
  minutes: SessionMinutes
  habit: string
}

export const DEFAULT_PLAN: Plan = {
  primary: 'en',
  secondary: null,
  primaryShare: LEARNING.defaultPrimaryShare,
  daysPerWeek: 4,
  minutes: 10,
  habit: '',
}

export const isLanguage = (value: unknown): value is LanguageCode => LANGUAGES.includes(value as LanguageCode)
export const isSelfChoice = (value: unknown): value is SelfChoice => SELF_CHOICES.includes(value as SelfChoice)

const whole = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max

/** Checks what the browser sent. Returns null when anything is off. */
export function parsePlan(input: unknown): Plan | null {
  if (typeof input !== 'object' || input === null) return null
  const { primary, secondary, primaryShare, daysPerWeek, minutes, habit } = input as Record<string, unknown>
  if (!isLanguage(primary)) return null
  if (secondary !== null && (!isLanguage(secondary) || secondary === primary)) return null
  if (!whole(primaryShare, 1, 99)) return null
  if (!whole(daysPerWeek, 1, 7)) return null
  if (!SESSION_MINUTES.includes(minutes as SessionMinutes)) return null
  if (typeof habit !== 'string') return null
  const clean = habit.trim().replace(/\s+/g, ' ')
  if ([...clean].length > HABIT_MAX) return null
  return { primary, secondary, primaryShare, daysPerWeek, minutes: minutes as SessionMinutes, habit: clean }
}

export type Share = { language: LanguageCode; isPrimary: boolean; share: number }

/** The languages of a plan with shares that always add up to 100. */
export function sharesOf(plan: Pick<Plan, 'primary' | 'secondary' | 'primaryShare'>): Share[] {
  if (!plan.secondary) return [{ language: plan.primary, isPrimary: true, share: 100 }]
  return [
    { language: plan.primary, isPrimary: true, share: plan.primaryShare },
    { language: plan.secondary, isPrimary: false, share: 100 - plan.primaryShare },
  ]
}

export const beginnerLevel = (language: LanguageCode) => SELF_RATED_LEVEL[language].beginner
export const levelFor = (language: LanguageCode, choice: SelfChoice) => SELF_RATED_LEVEL[language][choice]

/** Which of the three answers gives this level; null for levels only the test can set. */
export const choiceFor = (language: LanguageCode, level: string): SelfChoice | null =>
  SELF_CHOICES.find((choice) => SELF_RATED_LEVEL[language][choice] === level) ?? null

export const isLevel = (language: LanguageCode, level: string) => LEVELS[language].includes(level)
