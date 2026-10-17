import { NextRequest, NextResponse } from 'next/server'
import { sendContactEmail } from '@/lib/email/contact'
import { z } from 'zod'

const schema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  subject: z.string().min(3),
  message: z.string().min(10),
})

export async function POST(request: NextRequest) {
  const body = await request.json()
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, errors: parsed.error.issues },
      { status: 400 },
    )
  }

  const { name, email, subject, message } = parsed.data

  try {
    await sendContactEmail(name, email, subject, message)
    return NextResponse.json({ success: true }, { status: 200 })
  } catch (error) {
    console.error('[POST /api/contact] Error:', error)
    return NextResponse.json(
      { success: false, message: 'Failed to send message' },
      { status: 500 },
    )
  }
}
