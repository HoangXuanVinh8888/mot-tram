import { CircleAlert, CircleCheck, Info, WifiOff } from 'lucide-react'
import type { ReactNode } from 'react'

type Tone = 'error' | 'info' | 'offline' | 'ok'

type Props = {
  /** `error` interrupts screen readers, the others wait. `offline` is the network banner, `ok` confirms. */
  tone: Tone
  children: ReactNode
}

const LOOK: Record<Tone, { box: string; icon: string; Icon: typeof Info }> = {
  error: { box: 'border-danger bg-danger-soft', icon: 'text-danger', Icon: CircleAlert },
  info: { box: 'border-en/40 bg-en-soft', icon: 'text-en', Icon: Info },
  offline: { box: 'border-gold bg-gold-soft', icon: 'text-gold-ink', Icon: WifiOff },
  ok: { box: 'border-ok/40 bg-ok-soft', icon: 'text-ok', Icon: CircleCheck },
}

export function Alert({ tone, children }: Props) {
  const { box, icon, Icon } = LOOK[tone]
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`flex items-start gap-3 rounded-btn border p-3.5 ${box}`}>
      <Icon aria-hidden="true" size={22} className={`mt-0.5 shrink-0 ${icon}`} />
      <div className="min-w-0">{children}</div>
    </div>
  )
}
