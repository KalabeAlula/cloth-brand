/**
 * Server-only environment. Importing this from anything reachable by a client component is a build
 * error, and that is the guarantee worth having: these are the values that were committed in
 * plaintext in `Custom_clothes-/lib/config.dart` (a live Chapa secret key and a Gmail app password).
 *
 * Same literal-read requirement as `lib/env.ts`, plus the same lazy validation — `next build` runs
 * static prerendering without production secrets, and a deploy must not fail because Vercel hasn't
 * been given a key that only the webhook needs. Anything that genuinely requires a secret calls
 * `requireSecret()` and fails at the point of use, naming the variable.
 */
import 'server-only'
import { z } from 'zod'

const httpsUrl = z
  .string()
  .min(1)
  .refine((v) => /^https?:\/\//.test(v), 'must start with http:// or https://')
  .transform((v) => v.replace(/\/+$/, ''))

const schema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
  CHAPA_SECRET_KEY: z.string().min(1).optional(),
  CHAPA_BASE_URL: httpsUrl.default('https://api.chapa.co/v1'),
  SMTP_HOST: z.string().min(1).default('smtp.gmail.com'),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().min(1).optional(),
  SMTP_PASS: z.string().min(1).optional(),
  SMTP_FROM: z.string().min(1).default('Custom Ware Clothes <no-reply@customwareclothes.com>'),
  NOTIFY_EMAIL: z.string().min(1).optional(),
})

type ServerEnv = z.infer<typeof schema>

function collect(): ServerEnv {
  const result = schema.parse({
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    CHAPA_SECRET_KEY: process.env.CHAPA_SECRET_KEY,
    CHAPA_BASE_URL: process.env.CHAPA_BASE_URL,
    SMTP_HOST: process.env.SMTP_HOST,
    SMTP_PORT: process.env.SMTP_PORT,
    SMTP_USER: process.env.SMTP_USER,
    SMTP_PASS: process.env.SMTP_PASS,
    SMTP_FROM: process.env.SMTP_FROM,
    NOTIFY_EMAIL: process.env.NOTIFY_EMAIL,
  })
  return result
}

let cached: ServerEnv | null = null

function env(): ServerEnv {
  cached ??= collect()
  return cached
}

export const serverEnv: ServerEnv = new Proxy({} as ServerEnv, {
  get(_t, key: string) {
    return env()[key as keyof ServerEnv]
  },
  ownKeys() {
    return Object.keys(env())
  },
  getOwnPropertyDescriptor(_t, key) {
    return { configurable: true, enumerable: true, value: env()[key as keyof ServerEnv] }
  },
  has(_t, key) {
    return key in env()
  },
})

/**
 * Read a secret that has no sensible default. The error names the variable and where to set it,
 * because "500 from the webhook" with an empty message is how you lose an evening.
 */
export function requireSecret<K extends keyof ServerEnv>(
  key: K,
): NonNullable<ServerEnv[K]> {
  const value = env()[key]
  if (value === undefined || value === null || value === '') {
    throw new Error(
      `Missing required server secret "${String(key)}". Set it in .env.local (dev) or ` +
        `Vercel → Project → Settings → Environment Variables (production).`,
    )
  }
  return value as NonNullable<ServerEnv[K]>
}

export const isProduction = process.env.NODE_ENV === 'production'
