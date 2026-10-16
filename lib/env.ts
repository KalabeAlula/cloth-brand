/**
 * Public environment — the only env module a client component may import.
 *
 * Each variable is read as a *literal* member expression (`process.env.NEXT_PUBLIC_SUPABASE_URL`)
 * rather than iterated. That is not stylistic: Next replaces `process.env.NEXT_PUBLIC_X` textually
 * at build time when it appears as a literal, and a `for (const [k, v] of Object.entries(process.env))`
 * loop is invisible to that transform — it would compile to an empty object in the browser bundle and
 * every Supabase request would silently go to `undefined`.
 *
 * Secrets live in `lib/env.server.ts`, which is `server-only` and never reaches a bundle.
 *
 * Validation is lazy on purpose. `next build` prerenders `/`, which is static and needs no Supabase
 * at all; throwing at import time would fail the whole deploy over a variable that page never reads.
 * So a missing value throws the moment something actually asks for it, naming the variable.
 */
import { z } from 'zod'

const httpsUrl = z
  .string()
  .min(1)
  .refine((v) => /^https?:\/\//.test(v), 'must start with http:// or https://')
  .transform((v) => v.replace(/\/+$/, ''))

const schema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: httpsUrl,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  NEXT_PUBLIC_SITE_URL: httpsUrl,
  NEXT_PUBLIC_TELEBIRR_NUMBER: z.string().default(''),
})

type PublicEnv = z.infer<typeof schema>

function collect(): PublicEnv {
  const result = schema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000',
    NEXT_PUBLIC_TELEBIRR_NUMBER: process.env.NEXT_PUBLIC_TELEBIRR_NUMBER ?? '',
  })

  if (!result.success) {
    throw new Error(
      `Invalid or missing public environment — copy .env.example to .env.local and fill in:\n` +
        result.error.issues
          .map((i) => `  • ${i.path.join('.')}: ${i.message}`)
          .join('\n'),
    )
  }
  return result.data
}

let cached: PublicEnv | null = null

/** Property access triggers validation, so the failure lands next to the code that needed it. */
export const publicEnv: PublicEnv = new Proxy({} as PublicEnv, {
  get(_target, key: string) {
    cached ??= collect()
    return cached[key as keyof PublicEnv]
  },
  ownKeys() {
    cached ??= collect()
    return Object.keys(cached)
  },
  getOwnPropertyDescriptor(_target, key) {
    cached ??= collect()
    return { configurable: true, enumerable: true, value: cached[key as keyof PublicEnv] }
  },
  has(_target, key) {
    cached ??= collect()
    return key in cached
  },
})

/**
 * `NEXT_PUBLIC_TELEBIRR_NUMBER` is only needed on the manual-transfer page, and an unconfigured
 * value there should degrade the page rather than throw — so read it through this.
 */
export function telebirrNumber(): string | null {
  try {
    return publicEnv.NEXT_PUBLIC_TELEBIRR_NUMBER || null
  } catch {
    return null
  }
}

export function siteUrl(): string {
  return publicEnv.NEXT_PUBLIC_SITE_URL
}
