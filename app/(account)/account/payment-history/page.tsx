import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { requireProfile } from '@/lib/supabase/server'
import { getPayments } from '@/lib/data/payments'
import { ROUTES } from '@/lib/routes'

export const metadata: Metadata = {
  title: 'Payment History',
  description: 'Your payment history and order transactions.',
  robots: { index: false, follow: false },
}

/**
 * Payment history page showing completed and partial payments.
 */
export default async function PaymentHistoryPage() {
  const session = await requireProfile()
  if (!session) redirect(`${ROUTES.login}?next=${encodeURIComponent('/account/payment-history')}`)

  const { user } = session
  const payments = await getPayments(user.id)

  return (
    <div className="mx-auto w-full max-w-[1200px] p-4 md:p-6">
      <h1 className="font-display text-[28px] leading-[normal] font-bold text-on-surface md:text-4xl">
        Payment History
      </h1>
      <p className="mt-2 font-body text-base text-grey-800">
        View your completed transactions and order payments
      </p>

      {payments.length === 0 ? (
        <div className="mt-8 bg-grey-100 p-8 rounded-[var(--radius-card)] text-center">
          <p className="font-body text-base text-grey-700">No payments found</p>
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-grey-100 border-b border-grey-300">
                <th className="text-left p-4 font-display text-sm font-semibold text-on-surface">
                  Order Number
                </th>
                <th className="text-left p-4 font-display text-sm font-semibold text-on-surface">
                  Amount
                </th>
                <th className="text-left p-4 font-display text-sm font-semibold text-on-surface">
                  Payment Method
                </th>
                <th className="text-left p-4 font-display text-sm font-semibold text-on-surface">
                  Status
                </th>
                <th className="text-left p-4 font-display text-sm font-semibold text-on-surface">
                  Date
                </th>
                <th className="text-left p-4 font-display text-sm font-semibold text-on-surface">
                  Action
                </th>
              </tr>
            </thead>
            <tbody>
              {payments.map((payment) => (
                <tr key={payment.id} className="border-b border-grey-200 hover:bg-grey-50">
                  <td className="p-4 font-body text-sm text-on-surface">
                    {payment.order_number}
                  </td>
                  <td className="p-4 font-body spec text-sm text-on-surface">
                    ETB {payment.amount.toFixed(2)}
                  </td>
                  <td className="p-4 font-body text-sm text-on-surface capitalize">
                    {payment.payment_method}
                  </td>
                  <td className="p-4">
                    <span
                      className={`inline-flex px-2 py-1 rounded-[var(--radius-chip)] text-xs font-medium ${
                        payment.status === 'completed'
                          ? 'bg-green-100 text-green-800'
                          : payment.status === 'partial'
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-grey-100 text-grey-800'
                      }`}
                    >
                      {payment.status}
                    </span>
                  </td>
                  <td className="p-4 font-body text-sm text-grey-700">
                    {new Date(payment.created_at).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </td>
                  <td className="p-4">
                    <Link
                      href={`/account/orders/${payment.order_id}`}
                      className="text-primary hover:underline font-body text-sm"
                    >
                      View Order
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
