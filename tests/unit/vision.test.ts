import { describe, expect, it } from 'vitest'
import { photoMime, typedCard } from '@/modules/vision/card'
import { decode, iou, nmsPerClass, type DecodeOptions } from '@/modules/vision/detect'
import { fold, searchLabels } from '@/modules/vision/labels'
import { fitWithin, letterbox, toPhoto, toPlanar } from '@/modules/vision/letterbox'
import classes from '../../scripts/model/classes.json'
import labelFile from '../../content/object-labels.json'

describe('letterbox', () => {
  it('pads the short side and maps boxes back', () => {
    const fit = letterbox({ width: 1280, height: 640 }, 640)
    expect(fit).toEqual({ scale: 0.5, width: 640, height: 320, padX: 0, padY: 160 })
    expect(toPhoto({ x: 100, y: 200, width: 50, height: 60 }, fit, { width: 1280, height: 640 })).toEqual({ x: 200, y: 80, width: 100, height: 120 })
  })
  it('cuts boxes that reach into the padding', () => {
    const photo = { width: 320, height: 640 }
    const fit = letterbox(photo, 640)
    expect(toPhoto({ x: 0, y: -10, width: 640, height: 700 }, fit, photo)).toEqual({ x: 0, y: 0, width: 320, height: 640 })
  })
  it('never enlarges', () => {
    expect(fitWithin({ width: 100, height: 50 }, 320)).toEqual({ width: 100, height: 50 })
    expect(fitWithin({ width: 1000, height: 500 }, 320)).toEqual({ width: 320, height: 160 })
  })
  it('splits colours into planes', () => {
    expect([...toPlanar(new Uint8ClampedArray([255, 0, 0, 9]), 1)]).toEqual([1, 0, 0])
  })
})

/** Builds an output tensor with three classes from [cx, cy, w, h, s0, s1, s2] columns. */
function tensor(columns: number[][]) {
  const out = new Float32Array(7 * columns.length)
  columns.forEach((values, c) => values.forEach((value, row) => (out[row * columns.length + c] = value)))
  return out
}
const options: DecodeOptions = { classCount: 3, allowed: [0, 1, 2], minScore: 0.25, nmsIou: 0.45, sameObjectIou: 0.7, maxObjects: 5, guesses: 3 }

describe('decoding', () => {
  it('measures overlap', () => {
    const a = { x: 0, y: 0, width: 10, height: 10 }
    expect(iou(a, a)).toBe(1)
    expect(iou(a, { x: 20, y: 0, width: 10, height: 10 })).toBe(0)
    expect(iou(a, { x: 5, y: 0, width: 10, height: 10 })).toBeCloseTo(1 / 3)
  })
  it('suppresses only within a class', () => {
    const box = { x: 0, y: 0, width: 10, height: 10 }
    const kept = nmsPerClass([{ box, classIndex: 1, score: 0.5 }, { box, classIndex: 1, score: 0.9 }, { box, classIndex: 2, score: 0.4 }], 0.45)
    expect(kept.map((c) => [c.classIndex, c.score])).toEqual([[1, 0.9], [2, 0.4]])
  })
  it('merges names of one object and keeps others apart', () => {
    const found = decode(tensor([
      [50, 50, 20, 20, 0.9, 0.1, 0.05],
      [51, 50, 20, 20, 0.1, 0.6, 0.05],
      [200, 200, 30, 30, 0.0, 0.0, 0.3],
      [300, 300, 30, 30, 0.2, 0.2, 0.2],
    ]), options)
    expect(found).toHaveLength(2)
    expect(found[0]!.box).toEqual({ x: 40, y: 40, width: 20, height: 20 })
    expect(found[0]!.guesses.map((g) => g.classIndex)).toEqual([0, 1, 2])
    expect(found[1]!.guesses[0]!.classIndex).toBe(2)
  })
  it('ignores classes that are not worth learning', () => {
    const found = decode(tensor([[50, 50, 20, 20, 0.9, 0.3, 0.0]]), { ...options, allowed: [1, 2] })
    expect(found[0]!.guesses.map((g) => g.classIndex)).toEqual([1, 2])
  })
  it('finds nothing in a quiet picture and refuses a strange shape', () => {
    expect(decode(tensor([[1, 1, 1, 1, 0.1, 0.1, 0.1]]), options)).toEqual([])
    expect(() => decode(new Float32Array(10), options)).toThrow()
  })
})

describe('labels and cards', () => {
  const sample = [
    { index: 1, en: 'mouse', zh: '鼠标', pinyin: 'shǔbiāo', vi: 'chuột máy tính' },
    { index: 2, en: 'mug', zh: '马克杯', pinyin: 'mǎkèbēi', vi: 'cốc có quai' },
    { index: 3, en: 'lamp', zh: '灯', pinyin: 'dēng', vi: 'đèn' },
  ]
  it('searches without accents in every language', () => {
    for (const query of ['chuot', 'Mouse', '鼠', 'shu biao']) expect(searchLabels(sample, query, 5)[0]?.index).toBe(1)
    expect(searchLabels(sample, 'den', 5)[0]?.index).toBe(3)
    expect(searchLabels(sample, '  ', 5)).toEqual([])
  })
  it('keeps the languages being learned', () => {
    const typed = { vi: ' ổ  cắm ', en: 'socket', zh: '插座', pinyin: 'chāzuò' }
    expect(typedCard(typed, ['en'])).toEqual({ vi: 'ổ cắm', words: [{ language: 'en', term: 'socket', reading: '' }] })
    expect(typedCard({ ...typed, vi: ' ' }, ['en'])).toBe('meaning')
    expect(typedCard({ ...typed, zh: '' }, ['zh'])).toBe('term')
    expect(typedCard({ ...typed, en: 'x'.repeat(81) }, ['en'])).toBe('long')
  })
  it('reads the picture type from its bytes', () => {
    expect(photoMime(new Uint8Array([0xff, 0xd8, 0xff, 0, 0, 0, 0, 0, 0, 0, 0, 0]))).toBe('image/jpeg')
    expect(photoMime(new TextEncoder().encode('RIFF0000WEBPVP8 '))).toBe('image/webp')
    expect(photoMime(new TextEncoder().encode('<svg></svg>   '))).toBeNull()
    expect(photoMime(new Uint8Array(100_001).fill(0xff))).toBeNull()
  })
})

describe('object labels', () => {
  const labels = labelFile
  it('uses real class numbers, once each', () => {
    const indexes = labels.map((label) => label.index)
    expect(new Set(indexes).size).toBe(indexes.length)
    for (const index of indexes) expect(classes[index]).toBeDefined()
    // People, body parts and weapons are never offered.
    const banned = /^(Human .*|Person|Man|Woman|Boy|Girl|Weapon|Handgun|Rifle|Shotgun|Sword|Dagger|Bomb|Cannon|Missile|Tank)$/
    expect(indexes.map((index) => classes[index]!).filter((name) => banned.test(name))).toEqual([])
  })
  it('has one pinyin syllable for every character', () => {
    const wrong = labels.filter((label) => (fold(label.pinyin).match(/[aeiou]+/g)?.length ?? 0) !== [...label.zh].length)
    expect(wrong).toEqual([])
    for (const label of labels) expect(label.zh).toMatch(/^\p{Script=Han}+$/u)
  })
  it('never gives two objects the same name', () => {
    for (const key of ['en', 'zh', 'vi'] as const) expect(new Set(labels.map((label) => label[key])).size).toBe(labels.length)
  })
})
