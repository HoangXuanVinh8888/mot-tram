'use client'

import { useSyncExternalStore } from 'react'

/**
 * Short sounds for a right answer, a wrong one and a finished round, made with the Web Audio API:
 * no files, nothing to download. They only repeat what the screen already says in words, icon and colour.
 */
export type Sound = 'right' | 'wrong' | 'done'

/** One note: pitch in Hz, when it starts and how long it rings in seconds, and how loud (1 is full scale). */
type Note = [frequency: number, start: number, length: number, peak: number]
type Tune = { wave: OscillatorType; attack: number; shine: number; notes: Note[] }

const C5 = 523.25
const E5 = 659.25
const G5 = 783.99
const C6 = 1046.5

export const TUNES: Record<Sound, Tune> = {
  // Three bright rising notes.
  right: { wave: 'sine', attack: 0.012, shine: 0.2, notes: [[E5, 0, 0.16, 0.18], [G5, 0.09, 0.16, 0.18], [C6, 0.18, 0.28, 0.2]] },
  // A soft falling pair, like a kind "aww". Never a buzzer.
  wrong: { wave: 'triangle', attack: 0.03, shine: 0, notes: [[392, 0, 0.24, 0.2], [329.63, 0.2, 0.3, 0.2]] },
  // A small fanfare: three steps up, then the chord.
  done: {
    wave: 'sine',
    attack: 0.012,
    shine: 0.2,
    notes: [[C5, 0, 0.2, 0.12], [E5, 0.11, 0.2, 0.12], [G5, 0.22, 0.2, 0.12], [C5, 0.36, 0.8, 0.06], [E5, 0.36, 0.8, 0.06], [G5, 0.36, 0.8, 0.06], [C6, 0.36, 0.86, 0.11]],
  },
}

/** Every note fades to nothing this long after its length, so nothing clicks. */
const RELEASE = 0.03
export const lengthOf = (name: Sound) => Math.max(...TUNES[name].notes.map(([, start, length]) => start + length)) + RELEASE

/** Writes one sound into any audio context, starting at `at`. Also used to measure the levels offline. */
export function scheduleSound(context: BaseAudioContext, name: Sound, at: number) {
  const { wave, attack, shine, notes } = TUNES[name]
  // One exit per sound, removed again when the last note has ended.
  const out = context.createGain()
  out.connect(context.destination)
  const voice = (type: OscillatorType, frequency: number, peak: number, start: number, length: number) => {
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = type
    oscillator.frequency.value = frequency
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(peak, start + attack)
    gain.gain.exponentialRampToValueAtTime(0.001, start + length)
    gain.gain.linearRampToValueAtTime(0, start + length + RELEASE - 0.005)
    oscillator.connect(gain).connect(out)
    oscillator.start(start)
    oscillator.stop(start + length + RELEASE)
    return oscillator
  }
  let last: OscillatorNode | null = null
  let end = 0
  for (const [frequency, start, length, peak] of notes) {
    const oscillator = voice(wave, frequency, peak, at + start, length)
    // A quiet octave above makes the note sparkle a little.
    if (shine) voice('sine', frequency * 2, peak * shine, at + start, length * 0.7)
    if (start + length >= end) {
      end = start + length
      last = oscillator
    }
  }
  if (last) last.onended = () => out.disconnect()
}

const KEY = 'sound'
const listeners = new Set<() => void>()

function soundOn(): boolean {
  try {
    return localStorage.getItem(KEY) !== 'off'
  } catch {
    return true
  }
}

/** Only for this page when the choice cannot be stored (private mode). */
let unsaved: boolean | null = null
const isOn = () => unsaved ?? soundOn()

let shared: AudioContext | null = null

function context(): AudioContext | null {
  if (shared) return shared
  try {
    const Maker = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    shared = Maker ? new Maker() : null
  } catch {
    shared = null
  }
  return shared
}

/**
 * Phones only start audio inside a tap or a key press, and our results come back from the server later.
 * So every gesture wakes the one shared context; it is then ready when the result arrives.
 */
function wake() {
  if (!isOn()) return
  const audio = context()
  // iOS also has "interrupted" (after a call, or another app took the sound).
  if (audio && audio.state !== 'running' && audio.state !== 'closed') audio.resume().catch(() => {})
}

if (typeof window !== 'undefined') {
  // Touch counts as a gesture when the finger lifts, the mouse when it goes down.
  for (const type of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(type, wake, { capture: true, passive: true })
}

/** A result older than this is not worth a sound any more. */
const FRESH_MS = 400

/** Plays a sound if sounds are on and the device allows it. Never throws, never plays late. */
export function playSound(name: Sound) {
  try {
    if (typeof window === 'undefined' || !isOn() || document.visibilityState === 'hidden') return
    const audio = context()
    if (!audio || audio.state === 'closed') return
    const play = () => scheduleSound(audio, name, audio.currentTime + 0.02)
    if (audio.state === 'running') return play()
    const asked = performance.now()
    audio
      .resume()
      .then(() => {
        if (audio.state === 'running' && performance.now() - asked < FRESH_MS && document.visibilityState !== 'hidden') play()
      })
      .catch(() => {})
  } catch {
    // No audio on this device: the screen already says everything.
  }
}

/** Turns the sounds on or off and remembers it on this device. Call it from a click or a key press. */
export function setSoundOn(on: boolean) {
  try {
    if (on) localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, 'off')
    unsaved = null
  } catch {
    unsaved = on
  }
  for (const listener of listeners) listener()
  if (on) {
    wake()
    // So the person hears what they have just switched on.
    playSound('right')
  }
}

function watch(change: () => void) {
  listeners.add(change)
  // Another tab changed it.
  window.addEventListener('storage', change)
  return () => {
    listeners.delete(change)
    window.removeEventListener('storage', change)
  }
}

/** Whether sounds are on. True on the server and while hydrating: that is the default. */
export function useSoundOn(): boolean {
  return useSyncExternalStore(watch, isOn, () => true)
}
