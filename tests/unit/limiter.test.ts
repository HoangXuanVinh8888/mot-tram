import { describe, expect, it } from 'vitest'
import { Limiter, visitorKey } from '@/modules/account/limiter'

const MINUTE = 60_000

describe('Limiter', () => {
  it('blocks after the maximum and lets go when the time has passed', () => {
    const limiter = new Limiter({ max: 2, minutes: 10 })
    limiter.add('a', 0)
    expect(limiter.blocked('a', 1)).toBe(false)
    limiter.add('a', MINUTE)
    expect(limiter.blocked('a', 2 * MINUTE)).toBe(true)
    expect(limiter.blocked('b', 2 * MINUTE)).toBe(false)
    expect(limiter.blocked('a', 10 * MINUTE + 1)).toBe(false)
  })
  it('forgets a key when cleared, and the oldest key when full', () => {
    const limiter = new Limiter({ max: 1, minutes: 10 }, 2)
    limiter.add('a', 0)
    limiter.clear('a')
    expect(limiter.blocked('a', 1)).toBe(false)
    for (const key of ['a', 'b', 'c']) limiter.add(key, 1)
    expect(['a', 'b', 'c'].map((key) => limiter.blocked(key, 2))).toEqual([false, true, true])
  })
})

describe('visitorKey', () => {
  it.each([
    ['203.0.113.7', '203.0.113.7'],
    ['::ffff:203.0.113.7', '203.0.113.7'],
    ['2001:db8:1:2:aaaa:bbbb:cccc:dddd', '2001:db8:1:2::'],
    ['2001:0db8:1:2::1', '2001:db8:1:2::'],
    ['2001:db8::1', '2001:db8:0:0::'],
  ])('%s counts as %s', (address, key) => expect(visitorKey(address)).toBe(key))
})
