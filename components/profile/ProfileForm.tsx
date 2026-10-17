'use client'

import { useActionState, useEffect, useState } from 'react'
import { Button, Icon } from '@/components/ui'
import { updateProfileAction } from '@/lib/auth/actions'
import type { FormResult } from '@/lib/auth/schemas'

export type ProfileFormProps = {
  fullName: string
  email: string
  phone: string
  address: string
}

/**
 * Profile editing form.
 * Updates user_metadata via supabase.auth.updateUser.
 */
export function ProfileForm({ fullName, email, phone, address }: ProfileFormProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [state, formAction, isPending] = useActionState<FormResult | null, FormData>(
    updateProfileAction,
    null,
  )

  // Reset editing mode on successful update
  useEffect(() => {
    if (state?.ok) {
      setIsEditing(false)
    }
  }, [state?.ok])

  return (
    <div className="bg-grey-200 p-6 shadow-[var(--shadow-e1)] rounded-[var(--radius-card)]">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl font-bold text-on-surface">Personal Information</h2>
        {!isEditing && (
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            className="flex h-12 w-12 items-center justify-center text-primary hover:bg-surface/50 rounded-full transition-colors"
            aria-label="Edit profile"
          >
            <Icon name="edit" />
          </button>
        )}
      </div>

      {state?.notice && (
        <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-[var(--radius-control)] text-green-800 text-sm">
          {state.notice}
        </div>
      )}

      {state?.formError && (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-[var(--radius-control)] text-red-800 text-sm">
          {state.formError}
        </div>
      )}

      <form action={formAction} className="mt-6 flex flex-col gap-4">
        <label className="flex flex-col gap-2">
          <span className="font-body text-sm text-on-surface">Full Name</span>
          <input
            readOnly={!isEditing}
            type="text"
            name="fullName"
            defaultValue={fullName}
            required
            className={`rounded-[var(--radius-control)] bg-surface px-3 py-3.5 font-body text-sm text-on-surface ${
              isEditing ? 'border border-grey-300 focus:border-primary focus:outline-none' : ''
            }`}
          />
          {state?.fieldErrors?.fullName && (
            <span className="text-xs text-error">{state.fieldErrors.fullName}</span>
          )}
        </label>

        <label className="flex flex-col gap-2">
          <span className="font-body text-sm text-on-surface">Email</span>
          <input
            readOnly
            type="email"
            defaultValue={email}
            className="rounded-[var(--radius-control)] bg-surface px-3 py-3.5 font-body text-sm text-on-surface opacity-70"
          />
        </label>

        <label className="flex flex-col gap-2">
          <span className="font-body text-sm text-on-surface">Phone</span>
          <input
            readOnly={!isEditing}
            type="tel"
            name="phone"
            defaultValue={phone}
            className={`rounded-[var(--radius-control)] bg-surface px-3 py-3.5 font-body text-sm text-on-surface ${
              isEditing ? 'border border-grey-300 focus:border-primary focus:outline-none' : ''
            }`}
          />
          {state?.fieldErrors?.phone && (
            <span className="text-xs text-error">{state.fieldErrors.phone}</span>
          )}
        </label>

        <label className="flex flex-col gap-2">
          <span className="font-body text-sm text-on-surface">Address</span>
          <textarea
            readOnly={!isEditing}
            rows={3}
            name="address"
            defaultValue={address}
            className={`resize-none rounded-[var(--radius-control)] bg-surface px-3 py-3.5 font-body text-sm text-on-surface ${
              isEditing ? 'border border-grey-300 focus:border-primary focus:outline-none' : ''
            }`}
          />
          {state?.fieldErrors?.address && (
            <span className="text-xs text-error">{state.fieldErrors.address}</span>
          )}
        </label>

        {isEditing && (
          <div className="flex gap-3 mt-2">
            <Button type="submit" variant="elevated" disabled={isPending} className="flex-1">
              {isPending ? 'Saving...' : 'Save Changes'}
            </Button>
            <Button
              type="button"
              variant="outlined"
              onClick={() => setIsEditing(false)}
              disabled={isPending}
              className="flex-1"
            >
              Cancel
            </Button>
          </div>
        )}
      </form>
    </div>
  )
}
