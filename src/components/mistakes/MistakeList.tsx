'use client'

import { useState } from 'react'
import type { MistakeItem } from '@/server/mistakes/queries'
import { MistakeCard } from './MistakeCard'

/** One card is open for a retry at a time, so there is one thing to do on the screen. */
export function MistakeList({ items }: { items: MistakeItem[] }) {
  const [openId, setOpenId] = useState<string | null>(null)
  return (
    <ul className="flex flex-col gap-3">
      {items.map((item) => (
        <MistakeCard key={item.id} item={item} open={openId === item.id} onToggle={() => setOpenId(openId === item.id ? null : item.id)} />
      ))}
    </ul>
  )
}
