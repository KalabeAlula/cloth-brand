/**
 * Normalizers for columns the database is honest-but-ugly about.
 *
 * Ported from `Custom_clothes-/lib/model/product.dart` (`_parseColors`, `_parseSizes`,
 * `_parseColorFromHex`) which the Flutter app uses today, so rows written by the live admin read
 * identically here. Every function is total: it never throws, it returns the same fallback the
 * Dart returned. See docs/data-notes.md for why these columns need this at all.
 */

/** `products.sizes` is `text`, and holds three different shapes in production. */
export function parseSizes(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.map((s) => String(s).trim()).filter(Boolean)
  if (typeof raw === 'string') {
    const value = raw.trim()
    if (!value) return []
    // Handle JSON array shape: ["S","M","L"]
    if (value.startsWith('[') && value.endsWith(']')) {
      try {
        const parsed = JSON.parse(value)
        if (Array.isArray(parsed)) {
          return parsed.map((s) => String(s).trim()).filter(Boolean)
        }
      } catch {
        // Fall through to manual parsing
      }
      // Manual parsing for [S,M,L] without quotes
      return value
        .slice(1, -1)
        .split(',')
        .map((s) => s.trim().replace(/^["']|["']$/g, ''))
        .filter(Boolean)
    }
    // Bare `S,M,L` and single `XL` both occur.
    return value
      .split(',')
      .map((s) => s.trim().replace(/^["']|["']$/g, ''))
      .filter(Boolean)
  }
  if (raw === null || raw === undefined) return []
  return [String(raw)]
}

const SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '2XL', '3XL', '4XL', 'FREE'] as const

export function sortSizes(sizes: string[]): string[] {
  return [...sizes].sort((a, b) => {
    const ia = SIZE_ORDER.indexOf(a.toUpperCase() as (typeof SIZE_ORDER)[number])
    const ib = SIZE_ORDER.indexOf(b.toUpperCase() as (typeof SIZE_ORDER)[number])
    if (ia === -1 && ib === -1) return a.localeCompare(b)
    if (ia === -1) return 1
    if (ib === -1) return -1
    return ia - ib
  })
}

/** Flutter `Colors.x[500]` primaries — the legacy writer's vocabulary before hex became standard. */
const MATERIAL_500: Record<string, string> = {
  red: '#e53935',
  pink: '#e91e63',
  purple: '#9c27b0',
  deeppurple: '#673ab7',
  indigo: '#3f51b5',
  blue: '#2196f3',
  lightblue: '#03a9f4',
  cyan: '#00bcd4',
  teal: '#009688',
  green: '#4caf50',
  lightgreen: '#8bc34a',
  lime: '#cddc39',
  yellow: '#ffeb3b',
  amber: '#ffc107',
  orange: '#ff9800',
  deeporange: '#ff5722',
  brown: '#795548',
  grey: '#9e9e9e',
  bluegrey: '#607d8b',
  black: '#000000',
  white: '#ffffff',
}

const GREY = MATERIAL_500.grey

/**
 * Accepts `#rgb`, `#rrggbb`, `#aarrggbb`, `0xRRGGBB` and a bare 6-digit string, and always returns
 * lowercase `#rrggbb` — the form `variantKey` and `order_items.color` both use.
 */
export function normalizeHex(input: string): string | null {
  let value = input.trim().toLowerCase().replace(/^#/, '').replace(/^0x/, '')
  if (!/^[0-9a-f]+$/.test(value)) return null
  if (value.length === 3) value = value.split('').map((c) => c + c).join('')
  // Flutter's Color.value is AARRGGBB; the alpha byte is dropped because the swatch renders opaque.
  if (value.length === 8) value = value.slice(2)
  if (value.length !== 6) return null
  return `#${value}`
}

/** `color_mappings.color_value` is a bigint holding Flutter's 32-bit ARGB integer. */
export function argbToHex(colorValue: number): string {
  const argb = (colorValue >>> 0) & 0xffffffff
  return `#${(argb & 0x00ffffff).toString(16).padStart(6, '0')}`
}

export function hexToArgb(hex: string): number | null {
  const normalized = normalizeHex(hex)
  if (!normalized) return null
  // `|` is a 32-bit *signed* operation in JS, so 0xff000000 | rgb comes back negative.
  // `color_mappings.color_value` is an unsigned bigint, so coerce with `>>> 0`.
  return (0xff000000 | parseInt(normalized.slice(1), 16)) >>> 0
}

/**
 * `"Red 500"` → the family's primary. The shade *ramp* is deliberately not ported: the current
 * admin writes hex, and exact named values live in `color_mappings` where they belong.
 */
function materialNameToHex(name: string): string | null {
  const key = name.toLowerCase().replace(/\s+\d+$/, '').replace(/[\s_-]/g, '')
  return MATERIAL_500[key] ?? null
}

/**
 * `products.available_colors` is `json` holding a list (or legacy map) of hex strings *or* Material
 * colour names. `knownNames` is the `color_mappings` table keyed by `color_name` — pass it and the
 * database, not this file, decides what "Terracotta" looks like.
 *
 * An unresolvable token becomes grey rather than being dropped, matching `product.dart:134`: silently
 * losing a swatch is worse than showing a wrong one, because a dropped colour makes the product look
 * unavailable in a shade someone might still order. The `Set` collapses every unknown into one grey
 * chip instead of repeating it per row.
 */
export function parseAvailableColors(raw: unknown, knownNames?: Record<string, string>): string[] {
  const source = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object'
      ? Object.values(raw as Record<string, unknown>)
      : []

  const seen = new Set<string>()
  for (const entry of source) {
    if (typeof entry !== 'string' || !entry.trim()) continue
    const hex =
      normalizeHex(entry) ??
      (knownNames?.[entry.trim().toLowerCase()]
        ? normalizeHex(knownNames[entry.trim().toLowerCase()])
        : null) ??
      materialNameToHex(entry) ??
      GREY
    seen.add(hex)
  }
  return [...seen]
}

/** One swatch may back many variants; keep the grid stable so rows don't reorder between renders. */
export function sortColors(colors: string[]): string[] {
  return [...colors].sort((a, b) => a.localeCompare(b))
}

/** Matches `product_variants.color` exactly: lowercase hex, no alpha. */
export function normalizeVariantColor(color: string): string {
  return normalizeHex(color) ?? color.trim().toLowerCase()
}

/** The identity used by the configurator store and the quantity grid. Lowercase, hex-size. */
export function variantKey(color: string, size: string): string {
  return `${normalizeVariantColor(color)}-${size.trim().toUpperCase()}`
}

export type NormalizedProduct = {
  id: number
  name: string
  description: string
  price: number
  imageUrl: string
  categoryId: number
  isActive: boolean
  sizes: string[]
  colors: string[]
  stockQuantity: number | null
  createdAt: string | null
}
