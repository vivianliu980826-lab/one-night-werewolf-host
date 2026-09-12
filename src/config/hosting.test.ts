import { describe, expect, it } from 'vitest'
import { HOST_TRANSITION_DURATION_MS } from './hosting'

describe('V1.2.2 主持节奏', () => {
  it('角色之间保留 350ms 的短过渡', () => {
    expect(HOST_TRANSITION_DURATION_MS).toBe(350)
  })
})
