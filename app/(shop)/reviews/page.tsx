import type { Metadata } from 'next'
import { getReviews, getReviewableProducts } from '@/lib/data/reviews'
import { getVerifiedUser } from '@/lib/supabase/server'
import { ReviewForm } from '@/components/reviews/ReviewForm'
import { Icon } from '@/components/ui'
import { formatDate } from '@/lib/format'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Reviews',
  description: 'Read reviews from our customers and share your experience with Custom Ware Clothes.',
}

export default async function ReviewsPage() {
  const reviews = await getReviews()
  const user = await getVerifiedUser()
  const reviewableProducts = user ? await getReviewableProducts(user.id) : []

  return (
    <div className="px-4 py-6 md:px-6 md:py-10">
      <h1 className="font-body text-[28px] leading-[normal] font-bold text-on-surface md:text-5xl">
        Customer Reviews
      </h1>
      <p className="mt-2 font-body text-base text-grey-400 md:text-lg">
        See what our customers are saying
      </p>

      {user ? (
        reviewableProducts.length > 0 ? (
          <div className="mt-8">
            <ReviewForm products={reviewableProducts} />
          </div>
        ) : (
          <div className="mt-8 rounded-[var(--radius-control)] border border-grey-300 bg-surface p-6">
            <p className="font-body text-base text-on-surface">
              You&apos;ve reviewed all available products. Thank you for your feedback!
            </p>
          </div>
        )
      ) : (
        <div className="mt-8 rounded-[var(--radius-control)] border border-grey-300 bg-surface p-6">
          <p className="font-body text-base text-on-surface">
            <Link href="/login?next=/reviews" className="text-primary underline">
              Sign in
            </Link>{' '}
            to write a review
          </p>
        </div>
      )}

      <div className="mt-10 flex flex-col gap-6">
        {reviews.length === 0 ? (
          <p className="font-body text-base text-grey-400">No reviews yet. Be the first!</p>
        ) : (
          reviews.map((review) => (
            <article
              key={review.id}
              className="rounded-[var(--radius-control)] border border-grey-300 bg-surface p-6"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  {review.products?.name && (
                    <h3 className="font-body text-lg font-semibold text-on-surface">
                      {review.products.name}
                    </h3>
                  )}
                  
                  <div className="mt-2 flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((value) => (
                      <Icon
                        key={value}
                        name="star"
                        className={`h-5 w-5 ${
                          value <= review.rating ? 'text-yellow-500' : 'text-grey-300'
                        }`}
                      />
                    ))}
                  </div>

                  <p className="mt-3 font-body text-base leading-[1.6] text-on-surface">
                    {review.review}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-4">
                <p className="font-body text-sm font-medium text-grey-700">
                  {review.users?.fullname || 'Anonymous'}
                </p>
                <span className="text-grey-400">•</span>
                <p className="font-body text-sm text-grey-400">
                  {formatDate(review.created_at)}
                </p>
              </div>

              {review.helpful_votes && review.helpful_votes > 0 && (
                <div className="mt-3 flex items-center gap-2">
                  <Icon name="check" className="h-4 w-4 text-green-600" />
                  <p className="font-body text-sm text-grey-700">
                    {review.helpful_votes} {review.helpful_votes === 1 ? 'person' : 'people'}{' '}
                    found this helpful
                  </p>
                </div>
              )}
            </article>
          ))
        )}
      </div>
    </div>
  )
}
