import { describe, expect, it } from 'vitest'
import { parseTranscript, TRANSCRIPT_LIMITS, videoId } from '@/modules/video/transcript'

describe('videoId', () => {
  it.each([
    'dQw4w9WgXcQ',
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10s',
    'youtube.com/watch?v=dQw4w9WgXcQ',
    'https://youtu.be/dQw4w9WgXcQ?si=abc',
    'https://m.youtube.com/shorts/dQw4w9WgXcQ',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
  ])('reads %s', (address) => expect(videoId(address)).toBe('dQw4w9WgXcQ'))
  it.each(['', 'hello', 'https://evil.example/watch?v=dQw4w9WgXcQ', 'https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ', 'https://youtube.com/watch?v=short', 'javascript:alert(1)'])(
    'refuses %s',
    (address) => expect(videoId(address)).toBeNull(),
  )
})

describe('parseTranscript', () => {
  it('reads an srt file, joining two-line captions', () => {
    expect(parseTranscript('1\r\n00:00:01,000 --> 00:00:03,500\r\nHello <i>there</i>,\r\nfriend.\r\n\r\n2\r\n00:01:00,000 --> 00:01:02,000\r\n42\r\n')).toEqual({
      ok: true,
      lines: [
        { start: 1, end: 3.5, text: 'Hello there, friend.' },
        { start: 60, end: 62, text: '42' },
      ],
    })
  })
  it('reads a vtt file and drops repeated scrolling captions', () => {
    const result = parseTranscript('WEBVTT\n\n00:01.000 --> 00:02.000 align:start\nHi\n\n00:02.000 --> 00:03.000\nHi\n\n00:03.000 --> 00:04.000\nBye')
    expect(result.ok && result.lines.map((line) => line.text)).toEqual(['Hi', 'Bye'])
  })
  it('reads the transcript copied from the YouTube page', () => {
    expect(parseTranscript('0:00\n[Music]\n0:05\n5 seconds\nwelcome back\n1:02:03 the end')).toEqual({
      ok: true,
      lines: [
        { start: 5, end: 3723, text: 'welcome back' },
        { start: 3723, end: 3728, text: 'the end' },
      ],
    })
  })
  it('keeps Chinese text', () => {
    const result = parseTranscript('0:01\n1秒钟\n你好\n0:03\n再见')
    expect(result.ok && result.lines.map((line) => line.text)).toEqual(['你好', '再见'])
  })
  it('reads a transcript whose times are glued to the words', () => {
    const copied = [
      'Phân cảnh 1: Giới thiệu',
      '0:000 giâyXin chào',
      'Phân cảnh 2: 1️⃣.Gặp Gỡ Bạn Mới',
      '0:1313 giâyHello. Are you a new student? Yes, I am.',
      '0:3535 giâytown. Are you from around here?',
      '1:011 phút, 1 giây5 people came',
      '2:002 phútNice to meet you',
      '1:02:031 giờ, 2 phút, 3 giâyBye',
    ].join('\n')
    const result = parseTranscript(copied)
    expect(result.ok && result.lines.map((line) => [line.start, line.text])).toEqual([
      [0, 'Xin chào'],
      [13, 'Hello. Are you a new student? Yes, I am.'],
      [35, 'town. Are you from around here?'],
      [61, '5 people came'],
      [120, 'Nice to meet you'],
      [3723, 'Bye'],
    ])
  })
  it('reads glued times in English and Chinese', () => {
    const texts = (input: string) => {
      const result = parseTranscript(input)
      return result.ok && result.lines.map((line) => line.text)
    }
    expect(texts('0:011 secondso it begins\n0:1111 secondssee you\n1:021 minute, 2 secondsyes')).toEqual(['so it begins', 'see you', 'yes'])
    expect(texts('0:1313秒钟你好\n1:021分钟2秒钟再见')).toEqual(['你好', '再见'])
  })
  it('keeps a caption that itself starts with a time in words', () => {
    const result = parseTranscript('0:07 5 seconds later')
    expect(result.ok && result.lines[0]!.text).toBe('5 seconds later')
  })
  it('says what is wrong', () => {
    expect(parseTranscript('  \n ')).toEqual({ ok: false, reason: 'empty' })
    expect(parseTranscript('Just some text\nwithout times')).toEqual({ ok: false, reason: 'no_times' })
    expect(parseTranscript('0:00\n[Music]')).toEqual({ ok: false, reason: 'empty' })
  })
  it('stops at the limits', () => {
    const long = Array.from({ length: 500 }, (_, i) => `0:${String(i % 60).padStart(2, '0')}\nline ${i} ${'x'.repeat(400)}`).join('\n')
    const result = parseTranscript(long)
    expect(result.ok && result.lines.length).toBe(TRANSCRIPT_LIMITS.lines)
    expect(result.ok && result.lines.every((line) => line.text.length <= TRANSCRIPT_LIMITS.lineLength)).toBe(true)
  })
})
