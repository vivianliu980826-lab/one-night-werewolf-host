import { useEffect, useState } from 'react'
import {
  getSpeechVoices,
  subscribeToSpeechVoices,
  type SpeechVoiceOption,
} from '../services/speech'

export function useSpeechVoices() {
  const [voices, setVoices] = useState<SpeechVoiceOption[]>(getSpeechVoices)

  useEffect(() => subscribeToSpeechVoices(setVoices), [])

  return voices
}
