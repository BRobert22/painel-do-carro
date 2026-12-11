import { describe, expect, it } from 'vitest'
import { GET } from './route'

describe('GET /api/saude', () => {
  it('responde 200 quando o banco está acessível', async () => {
    const res = await GET()
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ status: 'ok' })
  })
})
