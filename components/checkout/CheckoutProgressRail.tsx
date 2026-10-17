'use client'

import { TibebBand } from '@/components/tibeb/TibebBand'

type Props = {
  progress: number
}

export function CheckoutProgressRail({ progress }: Props) {
  return (
    <div className="mb-8">
      <TibebBand variant="rail" progress={progress} label="Checkout progress" />
      <div className="mt-2 text-center text-sm text-grey-600">
        {progress === 0 && 'Fill in your details to continue'}
        {progress >= 0.33 && progress < 0.66 && 'Select your payment method'}
        {progress >= 0.66 && progress < 1.0 && 'Review and place your order'}
        {progress >= 1.0 && 'Processing your order...'}
      </div>
    </div>
  )
}
