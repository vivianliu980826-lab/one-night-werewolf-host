import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

const sampleRate = 22_050
const duration = 48
const frameCount = sampleRate * duration
const outputPath = resolve('public/audio/bgm/moonlit-conversation.wav')

const left = new Float32Array(frameCount)
const right = new Float32Array(frameCount)

const chords = [
  [48, 52, 55, 62], // Cmaj9
  [53, 57, 60, 64], // Fmaj7
  [48, 52, 55, 57], // C6
  [55, 57, 62, 64], // Gsus2(add6)
  [53, 57, 60, 64], // Fmaj7
  [48, 52, 55, 62], // Cmaj9，首尾同和弦以便自然循环
]

const chimeEvents = [
  { time: 4, midi: 72, pan: -0.35 },
  { time: 12, midi: 76, pan: 0.3 },
  { time: 20, midi: 79, pan: -0.15 },
  { time: 28, midi: 81, pan: 0.35 },
  { time: 36, midi: 79, pan: -0.3 },
  { time: 41, midi: 76, pan: 0.2 },
]

const tau = Math.PI * 2
const blockDuration = duration / chords.length
const crossfadeDuration = 2.2

function smoothstep(value) {
  const clamped = Math.min(1, Math.max(0, value))
  return clamped * clamped * (3 - 2 * clamped)
}

function loopSafeFrequency(midi) {
  const frequency = 440 * 2 ** ((midi - 69) / 12)
  return Math.round(frequency * duration) / duration
}

const oscillator = (midi, time, phase) => {
  const frequency = loopSafeFrequency(midi)
  const angle = tau * frequency * time + phase
  return Math.sin(angle) + Math.sin(angle * 2 + phase * 0.7) * 0.09
}

function chordSample(chord, time, channelPhase) {
  return chord.reduce((sum, midi, index) => {
    const voiceGain = [0.46, 0.4, 0.34, 0.24][index]
    const phase = channelPhase + midi * 0.071 + index * 0.37
    return sum + oscillator(midi, time, phase) * voiceGain
  }, 0)
}

function chimeSample(time, channel) {
  let sample = 0

  for (const event of chimeEvents) {
    const age = time - event.time
    if (age < 0 || age > 7) continue

    const attack = Math.min(1, age / 0.12)
    const decay = Math.exp(-Math.max(0, age - 0.12) / 2.15)
    const envelope = attack * decay
    const panGain = channel === 'left' ? (1 - event.pan) / 2 : (1 + event.pan) / 2
    const frequency = loopSafeFrequency(event.midi)
    const angle = tau * frequency * time
    const bell =
      Math.sin(angle) * 0.72 +
      Math.sin(angle * 2.01 + 0.4) * 0.2 +
      Math.sin(angle * 3.99 + 1.1) * 0.08

    sample += bell * envelope * panGain * 0.24
  }

  return sample
}

for (let frame = 0; frame < frameCount; frame += 1) {
  const time = frame / sampleRate
  const block = Math.floor(time / blockDuration)
  const blockTime = time - block * blockDuration
  const fadeStart = blockDuration - crossfadeDuration
  const mix = smoothstep((blockTime - fadeStart) / crossfadeDuration)
  const currentChord = chords[block]
  const nextChord = chords[(block + 1) % chords.length]
  const breathing = 0.94 + Math.sin((tau * 3 * time) / duration) * 0.06

  const padLeft =
    chordSample(currentChord, time, 0.18) * (1 - mix) +
    chordSample(nextChord, time, 0.18) * mix
  const padRight =
    chordSample(currentChord, time, 0.31) * (1 - mix) +
    chordSample(nextChord, time, 0.31) * mix

  const softAir =
    Math.sin(tau * (37 / duration) * time + 0.3) * 0.016 +
    Math.sin(tau * (61 / duration) * time + 1.7) * 0.011 +
    Math.sin(tau * (89 / duration) * time + 2.4) * 0.008

  left[frame] = padLeft * breathing * 0.26 + chimeSample(time, 'left') + softAir
  right[frame] = padRight * breathing * 0.26 + chimeSample(time, 'right') + softAir
}

let peak = 0
for (let frame = 0; frame < frameCount; frame += 1) {
  peak = Math.max(peak, Math.abs(left[frame]), Math.abs(right[frame]))
}

const scale = peak > 0 ? 0.72 / peak : 1
const dataSize = frameCount * 2 * 2
const wav = Buffer.alloc(44 + dataSize)

wav.write('RIFF', 0)
wav.writeUInt32LE(36 + dataSize, 4)
wav.write('WAVE', 8)
wav.write('fmt ', 12)
wav.writeUInt32LE(16, 16)
wav.writeUInt16LE(1, 20)
wav.writeUInt16LE(2, 22)
wav.writeUInt32LE(sampleRate, 24)
wav.writeUInt32LE(sampleRate * 4, 28)
wav.writeUInt16LE(4, 32)
wav.writeUInt16LE(16, 34)
wav.write('data', 36)
wav.writeUInt32LE(dataSize, 40)

for (let frame = 0; frame < frameCount; frame += 1) {
  const offset = 44 + frame * 4
  wav.writeInt16LE(Math.round(left[frame] * scale * 32_767), offset)
  wav.writeInt16LE(Math.round(right[frame] * scale * 32_767), offset + 2)
}

mkdirSync(dirname(outputPath), { recursive: true })
writeFileSync(outputPath, wav)

const seamLeft = Math.abs(left[0] - left[frameCount - 1]) * scale
const seamRight = Math.abs(right[0] - right[frameCount - 1]) * scale

console.log(
  JSON.stringify({
    outputPath,
    duration,
    sampleRate,
    peakAfterNormalization: 0.72,
    seamDelta: Math.max(seamLeft, seamRight),
  }),
)
