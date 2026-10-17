import type { NextRequest } from 'next/server'
import { completeAuthSession } from '@/lib/auth/callback'

/**
 * Same handler as /auth/callback under a different address, because some email templates
 * point at `/confirm`. One implementation, two front doors.
 */
export function GET(request: NextRequest) {
  return completeAuthSession(request)
}
