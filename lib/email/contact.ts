import 'server-only'
import nodemailer from 'nodemailer'
import { requireSecret, serverEnv } from '@/lib/env.server'

export async function sendContactEmail(
  name: string,
  email: string,
  subject: string,
  message: string,
) {
  const transporter = nodemailer.createTransport({
    host: serverEnv.SMTP_HOST,
    port: serverEnv.SMTP_PORT,
    secure: serverEnv.SMTP_PORT === 465,
    auth: {
      user: requireSecret('SMTP_USER'),
      pass: requireSecret('SMTP_PASS'),
    },
  })

  await transporter.sendMail({
    from: serverEnv.SMTP_FROM,
    to: requireSecret('NOTIFY_EMAIL'),
    replyTo: email,
    subject: `Contact Form: ${subject}`,
    text: `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`,
    html: `<p><strong>Name:</strong> ${name}</p><p><strong>Email:</strong> ${email}</p><p><strong>Message:</strong></p><p>${message.replace(/\n/g, '<br>')}</p>`,
  })
}
