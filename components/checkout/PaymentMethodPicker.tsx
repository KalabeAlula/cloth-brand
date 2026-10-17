'use client'

import { Field } from '@/components/ui/Field'
import { telebirrNumber } from '@/lib/env'
import clsx from 'clsx'

type Props = {
  value: 'chapa' | 'telebirr'
  onChange: (value: 'chapa' | 'telebirr') => void
  telebirrTxRef?: string
  onTelebirrTxRefChange: (ref: string) => void
  disabled?: boolean
}

export function PaymentMethodPicker({
  value,
  onChange,
  telebirrTxRef,
  onTelebirrTxRefChange,
  disabled,
}: Props) {
  const merchantNumber = telebirrNumber() || '+251912345678'

  return (
    <div className="space-y-4">
      {/* Radio Group */}
      <div className="space-y-3">
        <label
          className={clsx(
            'flex cursor-pointer items-start gap-3 rounded-[var(--radius-control)] border-2 p-4 transition-colors',
            value === 'chapa'
              ? 'border-primary bg-primary/5'
              : 'border-grey-200 bg-surface hover:border-grey-300',
            disabled && 'cursor-not-allowed opacity-50',
          )}
        >
          <input
            type="radio"
            name="paymentMethod"
            value="chapa"
            checked={value === 'chapa'}
            onChange={() => onChange('chapa')}
            disabled={disabled}
            className="mt-0.5 h-4 w-4 accent-primary"
          />
          <div>
            <p className="font-semibold text-on-surface">Chapa (Online Payment)</p>
            <p className="mt-1 text-sm text-grey-600">
              Pay securely online with Chapa. You will be redirected to complete payment.
            </p>
          </div>
        </label>

        <label
          className={clsx(
            'flex cursor-pointer items-start gap-3 rounded-[var(--radius-control)] border-2 p-4 transition-colors',
            value === 'telebirr'
              ? 'border-primary bg-primary/5'
              : 'border-grey-200 bg-surface hover:border-grey-300',
            disabled && 'cursor-not-allowed opacity-50',
          )}
        >
          <input
            type="radio"
            name="paymentMethod"
            value="telebirr"
            checked={value === 'telebirr'}
            onChange={() => onChange('telebirr')}
            disabled={disabled}
            className="mt-0.5 h-4 w-4 accent-primary"
          />
          <div className="flex-1">
            <p className="font-semibold text-on-surface">Telebirr Manual Transfer</p>
            <p className="mt-1 text-sm text-grey-600">
              Transfer manually via Telebirr and enter your transaction reference below.
            </p>
          </div>
        </label>
      </div>

      {/* Telebirr Instructions and Input */}
      {value === 'telebirr' && (
        <div className="rounded-md border border-grey-200 bg-grey-050 p-4">
          <p className="mb-3 text-sm font-semibold text-on-surface">Transfer Instructions:</p>
          <ol className="mb-4 space-y-2 text-sm text-grey-700">
            <li>
              1. Transfer to Telebirr number:{' '}
              <span className="spec font-semibold text-on-surface">{merchantNumber}</span>
            </li>
            <li>2. After completing the transfer, enter your transaction reference below</li>
            <li>3. We will verify your payment and confirm your order</li>
          </ol>

          <Field
            label="Transaction Reference"
            value={telebirrTxRef || ''}
            onChange={(e) => onTelebirrTxRefChange(e.target.value)}
            placeholder="TB-12345678"
            monospace
            disabled={disabled}
            hint="Enter the transaction reference from your Telebirr payment receipt"
          />
        </div>
      )}
    </div>
  )
}
