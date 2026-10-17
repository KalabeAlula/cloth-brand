import { redirect } from 'next/navigation'
import { getOrderById } from '@/lib/data/orders'
import { PaymentPoller } from '@/components/checkout/PaymentPoller'
import { Icon } from '@/components/ui/icons'
import { Button } from '@/components/ui/Button'
import Link from 'next/link'

type Props = {
  searchParams: Promise<{ orderId?: string; manual?: string }>
}

export default async function CheckoutSuccessPage({ searchParams }: Props) {
  const params = await searchParams
  const { orderId, manual } = params

  if (!orderId) {
    redirect('/cart')
  }

  const order = await getOrderById(orderId)

  if (!order) {
    return (
      <div className="container mx-auto px-4 py-16">
        <div className="mx-auto max-w-2xl text-center">
          <Icon name="info_outlined" className="mx-auto mb-6 h-16 w-16 text-grey-400" />
          <h1 className="mb-4 font-heading text-3xl font-bold text-on-surface">Order Not Found</h1>
          <p className="mb-8 text-grey-600">
            We could not find the order you are looking for.
          </p>
          <Link href="/products">
            <Button variant="elevated">Continue Shopping</Button>
          </Link>
        </div>
      </div>
    )
  }

  // Manual Telebirr payment
  if (manual === '1' || order.payment_method === 'telebirr') {
    return (
      <div className="container mx-auto px-4 py-16">
        <div className="mx-auto max-w-2xl text-center">
          <Icon name="receipt_long" className="mx-auto mb-6 h-16 w-16 text-accent" />
          <h1 className="mb-4 font-heading text-3xl font-bold text-on-surface">
            Order Received
          </h1>
          <p className="mb-6 text-grey-600">
            Your order is pending manual verification. We will confirm once your payment is received.
          </p>
          <div className="mb-8 rounded-md border border-grey-200 bg-grey-050 p-6 text-left">
            <p className="mb-2 text-sm font-semibold text-on-surface">Order ID:</p>
            <p className="spec mb-4 text-lg font-bold text-primary">{orderId}</p>
            
            {order.tele_birr_tx_ref && (
              <>
                <p className="mb-2 text-sm font-semibold text-on-surface">Transaction Reference:</p>
                <p className="spec mb-4 text-lg font-bold text-primary">{order.tele_birr_tx_ref}</p>
              </>
            )}

            <p className="text-sm text-grey-600">
              We will verify your payment and send you a confirmation email within 24 hours.
            </p>
          </div>

          <div className="flex justify-center gap-4">
            <Link href={`/account/orders/${orderId}`}>
              <Button variant="elevated">View Order</Button>
            </Link>
            <Link href="/products">
              <Button variant="outlined">Continue Shopping</Button>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // Chapa payment: poll for verification
  return (
    <div className="container mx-auto px-4 py-16">
      <div className="mx-auto max-w-2xl">
        <PaymentPoller orderId={orderId} txRef={order.chapa_tx_ref ?? ''} />
      </div>
    </div>
  )
}
