export type Limit = { max: number; minutes: number }

/** Remembers recent events per key. `now` is in milliseconds. */
export class Limiter {
  private events = new Map<string, number[]>()
  constructor(private readonly limit: Limit, private readonly maxKeys = 10_000) {}

  private recent(key: string, now: number): number[] {
    return (this.events.get(key) ?? []).filter((at) => at > now - this.limit.minutes * 60_000)
  }

  blocked(key: string, now: number): boolean {
    return this.recent(key, now).length >= this.limit.max
  }

  add(key: string, now: number): void {
    const recent = [...this.recent(key, now), now]
    // Newest keys last, so the oldest are dropped first when there are too many.
    this.events.delete(key)
    this.events.set(key, recent)
    if (this.events.size > this.maxKeys) this.events.delete(this.events.keys().next().value!)
  }

  clear(key: string): void {
    this.events.delete(key)
  }
}

/** One home or phone usually owns a whole /64 of IPv6 addresses, so they count as one visitor. */
export function visitorKey(address: string): string {
  const mapped = address.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i)
  if (mapped) return mapped[1]!
  if (!address.includes(':')) return address
  const [head = '', tail] = address.toLowerCase().split('::')
  const left = head ? head.split(':') : []
  const right = tail ? tail.split(':') : []
  const all = tail === undefined ? left : [...left, ...new Array<string>(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right]
  return `${all.slice(0, 4).map((part) => part.replace(/^0+(?=.)/, '')).join(':')}::`
}
