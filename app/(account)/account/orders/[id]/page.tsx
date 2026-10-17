import type { Metadata } from 'next'
import { redirect, notFound } from 'next/navigation'
import { requireProfile } from '@/lib/supabase/server'
import { getOrderById } from '@/lib/data/orders'
import { ROUTES } from '@/lib/routes'

export const metadata: Metadata = {
  title: 'Order Details',
  description: 'View your order details and items.',
  robots: { index: false, follow: false },
}

/**
 * Order detail page showing all order info, items, and payment status.
 * Verifies order.user_id === auth.uid() before showing.
 */
export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const session = await requireProfile()
  if (!session) {
    const { id } = await params
    redirect(`${ROUTES.login}?next=${encodeURIComponent(`/account/orders/${id}`)}`)
  }

  const { user } = session
  const { id } = await params

  const order = await getOrderById(id)

  // Order not found or doesn't belong to this user
  if (!order) {
    notFound()
  }

  // Verify ownership - this is the critical security check
  if (order.user_id !== user.id) {
    return (
      <div className="mx-auto w-full max-w-[1200px] p-4 md:p-6">
        <div className="bg-red-50 border border-red-200 rounded-[var(--radius-card)] p-6">
          <h1 className="font-display text-xl font-bold text-red-900">Access Denied</h1>
          <p className="mt-2 font-body text-sm text-red-800">
            You do not have permission to view this order.
          </p>
        </div>
      </div>
    )
  }

  const orderDate = new Date(order.order_date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  return (
    <div className="mx-auto w-full max-w-[1200px] p-4 md:p-6">
      <h1 className="font-display text-[28px] leading-[normal] font-bold text-on-surface md:text-4xl">
        Order Details
      </h1>
      <p className="mt-2 font-body text-base text-grey-800">Order #{order.id.slice(0, 8)}</p>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {/* Order Information */}
        <div className="bg-grey-100 rounded-[var(--radius-card)] p-6">
          <h2 className="font-display text-lg font-semibold text-on-surface mb-4">
            Order Information
          </h2>
          <dl className="space-y-3">
            <div>
              <dt className="font-body text-sm text-grey-700">Order Date</dt>
              <dd className="font-body text-base text-on-surface">{orderDate}</dd>
            </div>
            <div>
              <dt className="font-body text-sm text-grey-700">Status</dt>
              <dd>
                <span
                  className={`inline-flex px-2 py-1 rounded-[var(--radius-chip)] text-xs font-medium ${
                    order.status === 'completed'
                      ? 'bg-green-100 text-green-800'
                      : order.status === 'cancelled'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-yellow-100 text-yellow-800'
                  }`}
                >
                  {order.status}
                </span>
              </dd>
            </div>
            <div>
              <dt className="font-body text-sm text-grey-700">Payment Status</dt>
              <dd>
                <span
                  className={`inline-flex px-2 py-1 rounded-[var(--radius-chip)] text-xs font-medium ${
                    order.payment_status === 'completed'
                      ? 'bg-green-100 text-green-800'
                      : order.payment_status === 'partial'
                        ? 'bg-yellow-100 text-yellow-800'
                        : 'bg-grey-100 text-grey-800'
                  }`}
                >
                  {order.payment_status}
                </span>
              </dd>
            </div>
            <div>
              <dt className="font-body text-sm text-grey-700">Payment Method</dt>
              <dd className="font-body text-base text-on-surface capitalize">
                {order.payment_method || 'N/A'}
              </dd>
            </div>
          </dl>
        </div>

        {/* Payment Information */}
        <div className="bg-grey-100 rounded-[var(--radius-card)] p-6">
          <h2 className="font-display text-lg font-semibold text-on-surface mb-4">
            Payment Information
          </h2>
          <dl className="space-y-3">
            <div>
              <dt className="font-body text-sm text-grey-700">Total Price</dt>
              <dd className="font-body spec text-base text-on-surface">
                ETB {order.total_price.toFixed(2)}
              </dd>
            </div>
            {order.is_large_order && (
              <>
                <div>
                  <dt className="font-body text-sm text-grey-700">Charged Amount</dt>
                  <dd className="font-body spec text-base text-on-surface">
                    ETB{' '}
                    {(order.total_price - (order.remaining_balance ?? 0)).toFixed(2)}
                  </dd>
                </div>
                <div>
                  <dt className="font-body text-sm text-grey-700">Remaining Balance</dt>
                  <dd className="font-body spec text-base text-error">
                    ETB {(order.remaining_balance ?? 0).toFixed(2)}
                  </dd>
                </div>
                <div className="pt-2 border-t border-grey-300">
                  <p className="font-body text-xs text-grey-700">
                    Large order (50+ items): 50% deposit paid. Balance due at delivery.
                  </p>
                </div>
              </>
            )}
            <div>
              <dt className="font-body text-sm text-grey-700">Total Items</dt>
              <dd className="font-body text-base text-on-surface">{order.total_items ?? 0}</dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Shipping Information */}
      <div className="mt-6 bg-grey-100 rounded-[var(--radius-card)] p-6">
        <h2 className="font-display text-lg font-semibold text-on-surface mb-4">
          Shipping Information
        </h2>
        <dl className="space-y-3">
          <div>
            <dt className="font-body text-sm text-grey-700">Recipient</dt>
            <dd className="font-body text-base text-on-surface">{order.full_name}</dd>
          </div>
          <div>
            <dt className="font-body text-sm text-grey-700">Email</dt>
            <dd className="font-body text-base text-on-surface">{order.email}</dd>
          </div>
          <div>
            <dt className="font-body text-sm text-grey-700">Address</dt>
            <dd className="font-body text-base text-on-surface whitespace-pre-line">
              {order.shipping_address}
            </dd>
          </div>
        </dl>
      </div>

      {/* Order Items */}
      <div className="mt-6">
        <h2 className="font-display text-lg font-semibold text-on-surface mb-4">Order Items</h2>
        <div className="space-y-4">
          {order.items.map((item) => (
            <div
              key={item.id}
              className="bg-grey-100 rounded-[var(--radius-card)] p-4 flex items-start gap-4"
            >
              <div className="flex-1">
                <h3 className="font-body text-base font-semibold text-on-surface">{item.name}</h3>
                <div className="mt-2 flex gap-4 text-sm text-grey-700">
                  <span>
                    Color:{' '}
                    <span className="inline-flex items-center gap-1">
                      <span
                        className="inline-block w-4 h-4 rounded-full border border-grey-300"
                        style={{ backgroundColor: item.parsedColor }}
                      />
                      {item.color}
                    </span>
                  </span>
                  <span>Size: {item.parsedSize}</span>
                  <span>Qty: {item.quantity}</span>
                </div>
              </div>
              <div className="text-right">
                <p className="font-body spec text-base text-on-surface">
                  ETB {item.price.toFixed(2)}
                </p>
                <p className="font-body text-xs text-grey-600">per item</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
