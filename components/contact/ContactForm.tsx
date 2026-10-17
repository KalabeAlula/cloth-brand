'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button, Field } from '@/components/ui'
import clsx from 'clsx'

const schema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Please enter a valid email'),
  subject: z.string().min(3, 'Subject must be at least 3 characters'),
  message: z.string().min(10, 'Message must be at least 10 characters'),
})

type FormData = z.infer<typeof schema>

export function ContactForm() {
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle')
  const [errorMessage, setErrorMessage] = useState<string>('')

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (data: FormData) => {
    setStatus('submitting')
    setErrorMessage('')

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      const result = await response.json()

      if (result.success) {
        setStatus('success')
        reset()
      } else {
        setStatus('error')
        setErrorMessage(result.message || 'Failed to send message')
      }
    } catch {
      setStatus('error')
      setErrorMessage('Network error. Please try again.')
    }
  }

  return (
    <div className="@container mt-10">
      <h2 className="font-body text-2xl font-bold text-on-surface">Send us a message</h2>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 flex flex-col gap-5">
        <Field label="Name" error={errors.name?.message} {...register('name')} />

        <Field
          label="Email"
          type="email"
          error={errors.email?.message}
          {...register('email')}
        />

        <Field label="Subject" error={errors.subject?.message} {...register('subject')} />

        <div className="flex flex-col gap-1">
          <div className="relative">
            <textarea
              id="f-message"
              placeholder=" "
              rows={6}
              aria-invalid={errors.message ? true : undefined}
              aria-describedby={errors.message ? 'f-message-err' : undefined}
              {...register('message')}
              className={clsx(
                'peer w-full rounded-[var(--radius-control)] border bg-surface p-3 text-sm text-on-surface',
                'transition-colors placeholder:text-grey-500',
                'resize-y',
                errors.message
                  ? 'border-primary focus:border-primary'
                  : 'border-grey-300 focus:border-primary',
                'focus:border-[1.5px] focus:outline-none',
              )}
            />

            <label
              htmlFor="f-message"
              className={clsx(
                'pointer-events-none absolute left-3 top-0 -translate-y-1/2 bg-surface px-1',
                'font-body text-sm transition-all text-grey-600',
                'peer-focus:text-primary peer-focus:text-[10.5px]',
                'peer-placeholder-shown:top-6 peer-placeholder-shown:bg-transparent peer-placeholder-shown:px-0 peer-placeholder-shown:text-sm',
              )}
            >
              Message
            </label>
          </div>

          {errors.message && (
            <p id="f-message-err" className="px-3 text-xs text-error" role="alert">
              {errors.message.message}
            </p>
          )}
        </div>

        {status === 'success' && (
          <p className="font-body text-sm text-green-600">
            Message sent! We&apos;ll get back to you soon.
          </p>
        )}

        {status === 'error' && (
          <p className="font-body text-sm text-red-600">{errorMessage}</p>
        )}

        <div>
          <Button type="submit" variant="elevated" disabled={status === 'submitting'}>
            {status === 'submitting' ? 'Sending...' : 'Send Message'}
          </Button>
        </div>
      </form>
    </div>
  )
}
