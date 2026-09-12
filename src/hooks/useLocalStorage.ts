import { useEffect, useState } from 'react'

export function useLocalStorage<T>(
  key: string,
  fallback: T,
  normalize?: (value: unknown) => T,
) {
  const [value, setValue] = useState<T>(() => {
    try {
      const stored = window.localStorage.getItem(key)
      const parsed: unknown = stored ? JSON.parse(stored) : fallback
      return normalize ? normalize(parsed) : (parsed as T)
    } catch {
      return fallback
    }
  })

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // 隐私模式或存储空间不足时，应用仍可在当前会话中使用。
    }
  }, [key, value])

  return [value, setValue] as const
}
