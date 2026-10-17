'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useRouter } from 'next/navigation'
import { Button, Icon } from '@/components/ui'
import clsx from 'clsx'

const schema = z.object({
  product_id: z.number().int().positive(),
  rating: z.number().int().min(1).max(5),
  review: z.string().min(10, 'Review must be at least 10 characters').max(1000),
})

type FormData = z.infer<typeof schema>

export function ReviewForm({
  products,
}: {
  products: Array<{ id: number; name: string }>
}) {
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle')
  const [errorMessage, setErrorMessage] = useState<string>('')
  const [rating, setRating] = useState(0)
  const [hoverRating, setHoverRating] = useState(0)
  const router = useRouter()

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      product_id: products[0]?.id || 0,
      rating: 0,
      review: '',
    },
  })

  const onSubmit = async (data: FormData) => {
    if (rating === 0) {
      setErrorMessage('Please select a rating')
      return
    }

    setStatus('submitting')
    setErrorMessage('')

    try {
      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, rating }),
      })

      const result = await response.json()

      if (result.success) {
        setStatus('success')
        reset({ product_id: products[0]?.id || 0, rating: 0, review: '' })
        setRating(0)
        router.refresh()
      } else {
        setStatus('error')
        setErrorMessage(result.message || 'Failed to submit review')
      }
    } catch {
      setStatus('error')
      setErrorMessage('Network error. Please try again.')
    }
  }

  const handleStarClick = (value: number) => {
    setRating(value)
    setValue('rating', value)
  }

  return (
    <div className="rounded-[var(--radius-control)] border border-grey-300 bg-surface p-6">
      <h2 className="font-body text-xl font-bold text-on-surface">Write a Review</h2>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-4 flex flex-col gap-5">
        <div className="flex flex-col gap-1">
          <label
            htmlFor="product-select"
            className="font-body text-sm font-medium text-on-surface"
          >
            Choose a product to review
          </label>
          <select
            id="product-select"
            {...register('product_id', { valueAsNumber: true })}
            className={clsx(
              'h-14 w-full rounded-[var(--radius-control)] border border-grey-300 bg-surface px-3',
              'text-sm text-on-surface transition-colors',
              'focus:border-primary focus:border-[1.5px] focus:outline-none',
            )}
          >
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name}
              </option>
            ))}
          </select>
          {errors.product_id && (
            <p className="px-3 text-xs text-error" role="alert">
              {errors.product_id.message}
            </p>
          )}
        </div>

        <div>
          <label className="mb-2 block font-body text-sm font-medium text-on-surface">
            Rating
          </label>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => handleStarClick(value)}
                onMouseEnter={() => setHoverRating(value)}
                onMouseLeave={() => setHoverRating(0)}
                className="transition-transform hover:scale-110"
              >
                <Icon
                  name="star"
                  className={`h-8 w-8 ${
                    value <= (hoverRating || rating) ? 'text-yellow-500' : 'text-grey-300'
                  }`}
                />
              </button>
            ))}
          </div>
          {rating === 0 && errorMessage && (
            <p className="mt-1 font-body text-sm text-red-600">{errorMessage}</p>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <div className="relative">
            <textarea
              id="f-review"
              placeholder=" "
              rows={5}
              aria-invalid={errors.review ? true : undefined}
              aria-describedby={errors.review ? 'f-review-err' : undefined}
              {...register('review')}
              className={clsx(
                'peer w-full rounded-[var(--radius-control)] border bg-surface p-3 text-sm text-on-surface',
                'transition-colors placeholder:text-grey-500',
                'resize-y',
                errors.review
                  ? 'border-primary focus:border-primary'
                  : 'border-grey-300 focus:border-primary',
                'focus:border-[1.5px] focus:outline-none',
              )}
            />

            <label
              htmlFor="f-review"
              className={clsx(
                'pointer-events-none absolute left-3 top-0 -translate-y-1/2 bg-surface px-1',
                'font-body text-sm transition-all text-grey-600',
                'peer-focus:text-primary peer-focus:text-[10.5px]',
                'peer-placeholder-shown:top-6 peer-placeholder-shown:bg-transparent peer-placeholder-shown:px-0 peer-placeholder-shown:text-sm',
              )}
            >
              Your Review
            </label>
          </div>

          {errors.review && (
            <p id="f-review-err" className="px-3 text-xs text-error" role="alert">
              {errors.review.message}
            </p>
          )}
        </div>

        {status === 'success' && (
          <p className="font-body text-sm text-green-600">Review submitted successfully!</p>
        )}

        {status === 'error' && rating > 0 && (
          <p className="font-body text-sm text-red-600">{errorMessage}</p>
        )}

        <div>
          <Button type="submit" variant="elevated" disabled={status === 'submitting'}>
            {status === 'submitting' ? 'Submitting...' : 'Submit Review'}
          </Button>
        </div>
      </form>
    </div>
  )
}
