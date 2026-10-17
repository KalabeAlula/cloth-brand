/**
 * Chapa payment API helpers.
 *
 * Wraps the Chapa API for payment initialization and verification.
 * All calls use CHAPA_SECRET_KEY from server env and CHAPA_BASE_URL.
 */
import 'server-only'
import { serverEnv } from '@/lib/env.server'

export type ChapaInitializeInput = {
  amount: number
  currency: string
  email: string
  first_name: string
  last_name: string
  tx_ref: string
  callback_url: string
}

export type ChapaInitializeResponse = {
  success: true
  data: {
    checkout_url: string
  }
}

export type ChapaVerifyResponse = {
  success: true
  data: {
    status: string
    amount: number
    currency: string
    tx_ref: string
    first_name?: string
    last_name?: string
    email?: string
    [key: string]: unknown
  }
}

export type ChapaErrorResponse = {
  success: false
  error: string
}

/**
 * Initialize a Chapa payment transaction.
 * Returns checkout_url on success, or error message on failure.
 */
export async function initializePayment(
  input: ChapaInitializeInput,
): Promise<ChapaInitializeResponse | ChapaErrorResponse> {
  try {
    const response = await fetch(`${serverEnv.CHAPA_BASE_URL}/transaction/initialize`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${serverEnv.CHAPA_SECRET_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: input.amount,
        currency: input.currency,
        email: input.email,
        first_name: input.first_name,
        last_name: input.last_name,
        tx_ref: input.tx_ref,
        callback_url: input.callback_url,
      }),
    })

    if (!response.ok) {
      const text = await response.text()
      return {
        success: false,
        error: `Chapa API error: ${response.status} ${text}`,
      }
    }

    const json = await response.json()

    if (json.status === 'success' && json.data?.checkout_url) {
      return {
        success: true,
        data: {
          checkout_url: json.data.checkout_url,
        },
      }
    }

    return {
      success: false,
      error: json.message || 'Chapa initialization failed',
    }
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unknown error',
    }
  }
}

/**
 * Verify a Chapa payment transaction by tx_ref.
 * Returns payment status and amount on success.
 */
export async function verifyPayment(
  txRef: string,
): Promise<ChapaVerifyResponse | ChapaErrorResponse> {
  try {
    const response = await fetch(`${serverEnv.CHAPA_BASE_URL}/transaction/verify/${txRef}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${serverEnv.CHAPA_SECRET_KEY}`,
      },
    })

    if (!response.ok) {
      const text = await response.text()
      return {
        success: false,
        error: `Chapa verify error: ${response.status} ${text}`,
      }
    }

    const json = await response.json()

    if (json.status === 'success' && json.data) {
      return {
        success: true,
        data: {
          status: json.data.status || 'unknown',
          amount: Number(json.data.amount) || 0,
          currency: json.data.currency || 'ETB',
          tx_ref: json.data.tx_ref || txRef,
          first_name: json.data.first_name,
          last_name: json.data.last_name,
          email: json.data.email,
          ...json.data,
        },
      }
    }

    return {
      success: false,
      error: json.message || 'Chapa verification failed',
    }
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unknown error',
    }
  }
}
