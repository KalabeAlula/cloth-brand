import type { NextRequest } from 'next/server'
import { completeAuthSession } from '@/lib/auth/callback'

export function GET(request: NextRequest) {
  return completeAuthSession(request)
}
