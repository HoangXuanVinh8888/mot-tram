'use client'

import { Unreachable } from '@/components/ui/Unreachable'

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return <Unreachable retry={retry} />
}
