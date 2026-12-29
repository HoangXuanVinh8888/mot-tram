'use server'

import { revalidatePath } from 'next/cache'
import { requireUser } from '@/server/auth/session'
import { loadLanguages } from './data'
import { answerLevel } from './level'

export async function respondToLevel(data: FormData): Promise<void> {
  const user = await requireUser()
  const code = data.get('language')
  const language = (await loadLanguages(user.id)).find((l) => l.code === code)
  if (language) await answerLevel(user, language, data.get('answer') === 'accept')
  revalidatePath('/')
}
