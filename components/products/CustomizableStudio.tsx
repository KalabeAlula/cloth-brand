'use client'

import { useState, useRef, useTransition, useMemo } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { ProductWithVariants } from '@/lib/data/products'
import type { Category } from '@/lib/data/categories'
import type { Review } from '@/lib/data/reviews'
import { addConfiguredToCart } from '@/components/configurator/actions'
import { ROUTES } from '@/lib/routes'

type Props = {
  products: ProductWithVariants[]
  categories: Category[]
  reviews: Review[]
}

// Common color hex to name mapping for friendly display
const COLOR_NAMES: Record<string, string> = {
  '#ffffff': 'White',
  '#000000': 'Black',
  '#ff0000': 'Red',
  '#00ff00': 'Green',
  '#0000ff': 'Blue',
  '#ffff00': 'Yellow',
  '#ffc0cb': 'Pink',
  '#800080': 'Purple',
  '#ffa500': 'Orange',
  '#808080': 'Grey',
  '#a52a2a': 'Brown',
  '#00ffff': 'Cyan',
}

function getColorName(hex: string): string {
  const normalized = hex.toLowerCase().trim()
  if (COLOR_NAMES[normalized]) return COLOR_NAMES[normalized]
  if (normalized.startsWith('#') && normalized.length === 9) {
    // 8-digit hex ARGB / RGBA
    const sub = `#${normalized.substring(3)}`
    if (COLOR_NAMES[sub]) return COLOR_NAMES[sub]
  }
  return 'Color'
}

function formatPrice(price: number): string {
  return `Br${price.toFixed(2)}`
}

export function CustomizableStudio({ products, categories, reviews }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const studioRef = useRef<HTMLDivElement>(null)

  // Category filter state
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<number[]>(() => {
    if (categories.length > 0) return [categories[0].id]
    return []
  })

  // Custom logo state
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const [logoPosition, setLogoPosition] = useState({
    x: 0.35, // fraction 0..1
    y: 0.3,
    scale: 0.3,
  })

  // Selected colors per product: { [productId]: [colorHex1, colorHex2] }
  const [selectedColors, setSelectedColors] = useState<Record<number, string[]>>({})
  // Selected sizes per product: { [productId]: ['S', 'M'] }
  const [selectedSizes, setSelectedSizes] = useState<Record<number, string[]>>({})
  // Quantities per product and variant key: { [productId]: { 'hex-size': qty } }
  const [quantities, setQuantities] = useState<Record<number, Record<string, number>>>({})

  // Bulk order modal state
  const [showBulkModal, setShowBulkModal] = useState(false)
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Filter products by selected categories
  const filteredProducts = useMemo(() => {
    if (selectedCategoryIds.length === 0) return products
    return products.filter((p) => selectedCategoryIds.includes(p.categoryId))
  }, [products, selectedCategoryIds])

  // Total items and price across all configured products
  const { totalItems, totalPrice } = useMemo(() => {
    let items = 0
    let price = 0

    for (const product of products) {
      const productQtys = quantities[product.id]
      if (!productQtys) continue
      for (const key of Object.keys(productQtys)) {
        const qty = productQtys[key] || 0
        if (qty > 0) {
          items += qty
          price += qty * product.price
        }
      }
    }

    return { totalItems: items, totalPrice: price }
  }, [products, quantities])

  // Scroll to studio
  const handleScrollToStudio = () => {
    studioRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  // Toggle category
  const toggleCategory = (catId: number) => {
    setSelectedCategoryIds((prev) => {
      if (prev.includes(catId)) {
        // Don't uncheck if it's the last one
        if (prev.length === 1) return prev
        return prev.filter((id) => id !== catId)
      } else {
        return [...prev, catId]
      }
    })
  }

  // Handle Logo Upload
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      alert('Please upload a valid image file (PNG or JPG).')
      return
    }

    setLogoFile(file)
    const url = URL.createObjectURL(file)
    setLogoUrl(url)
    setStatusMessage({ type: 'success', text: 'Logo uploaded for real-time garment preview!' })
    setTimeout(() => setStatusMessage(null), 4000)
  }

  const removeLogo = () => {
    if (logoUrl) URL.revokeObjectURL(logoUrl)
    setLogoFile(null)
    setLogoUrl(null)
  }

  // Toggle Color
  const toggleColor = (productId: number, color: string) => {
    setSelectedColors((prev) => {
      const current = prev[productId] || []
      const next = current.includes(color)
        ? current.filter((c) => c !== color)
        : [...current, color]
      return { ...prev, [productId]: next }
    })
  }

  // Toggle Size
  const toggleSize = (productId: number, size: string) => {
    setSelectedSizes((prev) => {
      const current = prev[productId] || []
      const next = current.includes(size)
        ? current.filter((s) => s !== size)
        : [...current, size]
      return { ...prev, [productId]: next }
    })
  }

  // Change Quantity
  const handleQuantityChange = (productId: number, variantKey: string, delta: number) => {
    setQuantities((prev) => {
      const productMap = { ...(prev[productId] || {}) }
      const current = productMap[variantKey] || 0
      const next = Math.max(0, current + delta)
      if (next === 0) {
        delete productMap[variantKey]
      } else {
        productMap[variantKey] = next
      }
      return { ...prev, [productId]: productMap }
    })
  }

  // Add to cart execution
  const executeAddToCart = async () => {
    if (totalItems === 0) return

    // Collect all configured variants
    const itemsToAdd: Array<{
      productId: number
      variantId: number
      quantity: number
    }> = []

    for (const product of products) {
      const productQtys = quantities[product.id]
      if (!productQtys) continue

      for (const variantKey of Object.keys(productQtys)) {
        const qty = productQtys[variantKey]
        if (qty <= 0) continue

        const [colorHex, size] = variantKey.split('|')

        // Match with product's real variant ID
        const match = product.variants.find(
          (v) =>
            v.size.toLowerCase() === size.toLowerCase() &&
            (v.color.toLowerCase() === colorHex.toLowerCase() ||
              getColorName(v.color) === getColorName(colorHex)),
        )

        const variantId = match ? match.id : product.variants[0]?.id || 1

        itemsToAdd.push({
          productId: product.id,
          variantId,
          quantity: qty,
        })
      }
    }

    if (itemsToAdd.length === 0) return

    startTransition(async () => {
      try {
        const res = await addConfiguredToCart(itemsToAdd)
        if (res.success) {
          setStatusMessage({
            type: 'success',
            text: `Added ${totalItems} item(s) to your cart successfully!`,
          })
          // Reset quantities
          setQuantities({})
          // Redirect to cart after short delay
          setTimeout(() => {
            router.push(ROUTES.cart)
          }, 1500)
        } else {
          setStatusMessage({
            type: 'error',
            text: res.error || 'Failed to add items to cart.',
          })
        }
      } catch (err: unknown) {
        const errMsg = err instanceof Error ? err.message : 'Error adding to cart'
        setStatusMessage({
          type: 'error',
          text: errMsg,
        })
      }
    })
  }

  const handleAddToCartClick = () => {
    if (totalItems > 50) {
      setShowBulkModal(true)
    } else {
      executeAddToCart()
    }
  }

  // Calculate review average
  const avgRating = useMemo(() => {
    if (reviews.length === 0) return 3.0
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0)
    return parseFloat((sum / reviews.length).toFixed(1))
  }, [reviews])

  return (
    <div className="min-h-screen bg-surface">
      {/* 1. Sliver Hero Banner — matching Flutter customizable_product_page */}
      <section className="relative h-[48vh] min-h-[300px] w-full overflow-hidden">
        <Image
          src="/landing/sliverbar.webp"
          alt="Customize your apparel"
          fill
          className="object-cover object-center"
          priority
          sizes="100vw"
        />
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'linear-gradient(to bottom, rgba(0,0,0,0.55) 10%, rgba(0,0,0,0.25) 50%, rgba(0,0,0,0.7) 100%)',
          }}
        />

        <div className="absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
          <h1 className="font-poppins text-4xl sm:text-5xl font-extrabold text-white [text-shadow:0_4px_12px_rgba(0,0,0,0.6)]">
            Customize Your Products
          </h1>
          <p className="mt-3 text-lg sm:text-xl font-medium text-white/90 [text-shadow:0_2px_4px_rgba(0,0,0,0.5)]">
            Add your logo and create personalized items
          </p>
          <button
            onClick={handleScrollToStudio}
            className="mt-6 rounded-full bg-[#ef9a9a] px-8 py-3 font-semibold text-white shadow-lg transition-transform hover:scale-105 hover:bg-[#e57373] active:scale-95"
          >
            Start Customizing
          </button>
        </div>
      </section>

      {/* 2. Studio Workspace */}
      <div ref={studioRef} className="container mx-auto px-4 py-10">
        {/* Status Toast Banner */}
        {statusMessage && (
          <div
            className={`mb-6 rounded-lg p-4 font-medium transition-all ${
              statusMessage.type === 'success'
                ? 'bg-green-50 text-green-800 border border-green-200'
                : 'bg-red-50 text-red-800 border border-red-200'
            }`}
          >
            {statusMessage.text}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Categories & Logo Uploader (lg:col-span-4) */}
          <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-4">
            {/* Categories Filter Box */}
            <div className="rounded-xl border border-grey-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-bold text-on-surface mb-4">
                Select Product Categories
              </h2>
              <div className="space-y-3">
                {categories.map((cat) => {
                  const isChecked = selectedCategoryIds.includes(cat.id)
                  return (
                    <label
                      key={cat.id}
                      className="flex items-center gap-3 cursor-pointer select-none text-base text-grey-800 hover:text-black"
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleCategory(cat.id)}
                        className="h-5 w-5 rounded border-grey-300 text-[#ef9a9a] focus:ring-[#ef9a9a]"
                      />
                      <span className="font-medium">{cat.name}</span>
                    </label>
                  )
                })}
              </div>
            </div>

            {/* Upload Your Logo Box — exactly matching Flutter */}
            <div className="rounded-xl border border-grey-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-bold text-on-surface text-center mb-4">
                Upload Your Logo
              </h2>

              <label className="block w-full">
                <input
                  type="file"
                  accept="image/png, image/jpeg, image/jpg"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
                <div className="w-full cursor-pointer rounded-lg bg-[#ef9a9a] py-3 text-center font-semibold text-white shadow transition-colors hover:bg-[#e57373]">
                  {logoFile ? 'Change Logo' : 'Choose File'}
                </div>
              </label>

              <p className="mt-2 text-center text-xs text-grey-500">
                Recommended: PNG or JPG, max 5MB
              </p>

              {/* Red-bordered warning card from Flutter */}
              <div className="mt-4 rounded-lg border border-[#ef9a9a] bg-red-50/50 p-4 text-xs text-[#c62828] leading-relaxed">
                Your logo will be saved temporarily until payment is complete. After successful payment, your logo and customizations will be permanently stored.
              </div>

              {/* Logo controls if uploaded */}
              {logoUrl && (
                <div className="mt-6 border-t border-grey-200 pt-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-grey-700">Logo Controls</span>
                    <button
                      onClick={removeLogo}
                      className="text-xs font-semibold text-red-600 hover:underline"
                    >
                      Remove Logo
                    </button>
                  </div>

                  {/* Position X Slider */}
                  <div>
                    <div className="flex justify-between text-xs text-grey-600 mb-1">
                      <span>Horizontal Position</span>
                      <span>{Math.round(logoPosition.x * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0.1"
                      max="0.7"
                      step="0.02"
                      value={logoPosition.x}
                      onChange={(e) =>
                        setLogoPosition((prev) => ({ ...prev, x: parseFloat(e.target.value) }))
                      }
                      className="w-full accent-[#ef9a9a]"
                    />
                  </div>

                  {/* Position Y Slider */}
                  <div>
                    <div className="flex justify-between text-xs text-grey-600 mb-1">
                      <span>Vertical Position</span>
                      <span>{Math.round(logoPosition.y * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0.1"
                      max="0.7"
                      step="0.02"
                      value={logoPosition.y}
                      onChange={(e) =>
                        setLogoPosition((prev) => ({ ...prev, y: parseFloat(e.target.value) }))
                      }
                      className="w-full accent-[#ef9a9a]"
                    />
                  </div>

                  {/* Scale Slider */}
                  <div>
                    <div className="flex justify-between text-xs text-grey-600 mb-1">
                      <span>Logo Size</span>
                      <span>{Math.round(logoPosition.scale * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0.15"
                      max="0.55"
                      step="0.02"
                      value={logoPosition.scale}
                      onChange={(e) =>
                        setLogoPosition((prev) => ({ ...prev, scale: parseFloat(e.target.value) }))
                      }
                      className="w-full accent-[#ef9a9a]"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Product Cards & Order Bar (lg:col-span-8) */}
          <div className="lg:col-span-8 space-y-8">
            {filteredProducts.length === 0 ? (
              <div className="rounded-xl border border-grey-200 bg-white p-12 text-center text-grey-500">
                No products found in the selected categories.
              </div>
            ) : (
              filteredProducts.map((product) => {
                const prodColors = selectedColors[product.id] || []
                const prodSizes = selectedSizes[product.id] || []
                const prodQtys = quantities[product.id] || {}

                return (
                  <div
                    key={product.id}
                    className="rounded-xl border border-grey-200 bg-white p-6 shadow-md transition-shadow hover:shadow-lg"
                  >
                    <div className="flex flex-col md:flex-row gap-6">
                      {/* Product Image with Live Superimposed Logo */}
                      <div className="relative w-full md:w-56 h-56 shrink-0 rounded-lg overflow-hidden bg-grey-50 border border-grey-100 flex items-center justify-center">
                        <Image
                          src={product.imageUrl}
                          alt={product.name}
                          fill
                          className="object-contain p-2"
                          sizes="(max-width: 768px) 100vw, 250px"
                        />

                        {/* Superimposed Logo */}
                        {logoUrl && (
                          <div
                            className="absolute pointer-events-none transition-all duration-75"
                            style={{
                              left: `${logoPosition.x * 100}%`,
                              top: `${logoPosition.y * 100}%`,
                              width: `${logoPosition.scale * 100}%`,
                              height: `${logoPosition.scale * 100}%`,
                            }}
                          >
                            <Image
                              src={logoUrl}
                              alt="Custom logo"
                              fill
                              className="object-contain drop-shadow"
                              unoptimized
                            />
                          </div>
                        )}

                        {logoUrl && (
                          <div className="absolute top-2 right-2 rounded-full bg-red-600/90 px-2 py-0.5 text-[10px] font-bold text-white uppercase tracking-wider">
                            Preview
                          </div>
                        )}
                      </div>

                      {/* Product Info & Selectors */}
                      <div className="flex-1 space-y-4">
                        <div>
                          <h3 className="text-2xl font-bold text-on-surface capitalize">
                            {product.name}
                          </h3>
                          <p className="text-sm text-grey-500 mt-0.5">{product.description}</p>
                          <p className="text-xl font-bold text-[#ef9a9a] mt-1">
                            Price: {formatPrice(product.price)}
                          </p>
                        </div>

                        {/* Colors Selector */}
                        <div>
                          <span className="block text-sm font-bold uppercase tracking-wider text-grey-700 mb-2">
                            Select Colors
                          </span>
                          <div className="flex flex-wrap gap-2">
                            {product.colors.map((color) => {
                              const isSelected = prodColors.includes(color)
                              return (
                                <button
                                  key={color}
                                  type="button"
                                  onClick={() => toggleColor(product.id, color)}
                                  className={`relative h-9 w-9 rounded-full border-2 transition-transform hover:scale-110 ${
                                    isSelected
                                      ? 'border-black ring-2 ring-[#ef9a9a] scale-105'
                                      : 'border-grey-300'
                                  }`}
                                  style={{ backgroundColor: color }}
                                  title={getColorName(color)}
                                  aria-label={getColorName(color)}
                                >
                                  {isSelected && (
                                    <span
                                      className="absolute inset-0 flex items-center justify-center text-xs font-bold"
                                      style={{
                                        color: color.toLowerCase() === '#ffffff' ? '#000' : '#fff',
                                      }}
                                    >
                                      ✓
                                    </span>
                                  )}
                                </button>
                              )
                            })}
                          </div>
                        </div>

                        {/* Sizes Selector */}
                        <div>
                          <span className="block text-sm font-bold uppercase tracking-wider text-grey-700 mb-2">
                            Select Sizes
                          </span>
                          <div className="flex flex-wrap gap-2">
                            {product.sizes.map((size) => {
                              const isSelected = prodSizes.includes(size)
                              return (
                                <button
                                  key={size}
                                  type="button"
                                  onClick={() => toggleSize(product.id, size)}
                                  className={`rounded-lg px-4 py-1.5 text-sm font-bold transition-colors ${
                                    isSelected
                                      ? 'bg-[#ef9a9a] text-white border border-[#ef9a9a]'
                                      : 'bg-white text-grey-800 border border-grey-300 hover:border-grey-400'
                                  }`}
                                >
                                  {size}
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Set Quantity Section: Shows when at least 1 color and 1 size are chosen */}
                    {prodColors.length > 0 && prodSizes.length > 0 && (
                      <div className="mt-6 border-t border-grey-200 pt-4">
                        <span className="block text-sm font-bold uppercase tracking-wider text-grey-700 mb-3">
                          Set Quantity
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                          {prodColors.map((color) =>
                            prodSizes.map((size) => {
                              const key = `${color}|${size}`
                              const qty = prodQtys[key] || 0
                              return (
                                <div
                                  key={key}
                                  className="flex items-center justify-between rounded-lg border border-grey-200 bg-grey-50/50 p-2.5"
                                >
                                  <div className="flex items-center gap-2">
                                    <span
                                      className="h-4 w-4 rounded-full border border-grey-400 inline-block"
                                      style={{ backgroundColor: color }}
                                    />
                                    <span className="text-xs font-medium text-grey-800">
                                      {getColorName(color)} - {size}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => handleQuantityChange(product.id, key, -1)}
                                      disabled={qty === 0}
                                      className="h-7 w-7 rounded bg-white border border-grey-300 font-bold text-grey-700 hover:bg-grey-100 disabled:opacity-40"
                                    >
                                      -
                                    </button>
                                    <span className="w-8 text-center text-sm font-bold text-black">
                                      {qty}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleQuantityChange(product.id, key, 1)}
                                      className="h-7 w-7 rounded bg-white border border-grey-300 font-bold text-grey-700 hover:bg-grey-100"
                                    >
                                      +
                                    </button>
                                  </div>
                                </div>
                              )
                            }),
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )
              })
            )}

            {/* Total Items & Add to Cart Action Bar */}
            <div className="rounded-xl border border-grey-200 bg-white p-6 shadow-md flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-grey-600">
                  Total Items: <span className="font-bold text-black">{totalItems}</span>
                </p>
                <p className="text-2xl font-bold text-[#ef9a9a]">
                  Total Price: {formatPrice(totalPrice)}
                </p>
              </div>

              <button
                type="button"
                onClick={handleAddToCartClick}
                disabled={totalItems === 0 || isPending}
                className="w-full sm:w-auto rounded-lg bg-[#ef9a9a] px-8 py-3 text-base font-bold text-white shadow-md transition-all hover:bg-[#e57373] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isPending ? 'Adding to Cart...' : 'Add to Cart'}
              </button>
            </div>

            {/* Customer Reviews Section — matching Flutter CustomizableProductPage */}
            <div className="rounded-xl border border-grey-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between border-b border-grey-200 pb-4 mb-6">
                <h2 className="text-2xl font-bold text-on-surface">Customer Reviews</h2>
                <Link
                  href={ROUTES.reviews}
                  className="text-sm font-semibold text-[#ef9a9a] hover:underline flex items-center gap-1"
                >
                  View All Reviews →
                </Link>
              </div>

              {/* Rating score */}
              <div className="flex items-center gap-4 mb-6 bg-grey-50 p-4 rounded-xl">
                <span className="text-4xl font-extrabold text-black">{avgRating}</span>
                <div>
                  <div className="flex text-amber-400 text-lg">
                    {'★'.repeat(Math.round(avgRating))}
                    {'☆'.repeat(5 - Math.round(avgRating))}
                  </div>
                  <span className="text-xs text-grey-500 font-medium">
                    Based on {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
                  </span>
                </div>
              </div>

              {/* Reviews list */}
              <div className="space-y-4">
                {reviews.slice(0, 3).map((rev) => (
                  <div key={rev.id} className="border-b border-grey-100 pb-3 last:border-none">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-black">
                        {rev.users?.fullname || 'Customer'}
                      </span>
                      <div className="flex text-amber-400 text-xs">
                        {'★'.repeat(rev.rating)}
                        {'☆'.repeat(5 - rev.rating)}
                      </div>
                    </div>
                    <p className="text-sm text-grey-600 mt-1">{rev.review}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bulk Order Payment Plan Modal (>50 items) — matching Flutter */}
      {showBulkModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-2xl border-2 border-[#ef9a9a] bg-black p-6 text-white shadow-2xl">
            <h3 className="text-xl font-bold text-[#ef9a9a]">Bulk Order Payment Plan</h3>
            <div className="mt-4 space-y-3 text-sm text-white/90">
              <p>For orders over 50 items, you only need to pay 50% upfront.</p>
              <p>The remaining 50% will be due after delivery.</p>
              <p className="text-xs text-grey-400">
                This payment plan will be automatically applied at checkout.
              </p>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowBulkModal(false)}
                className="rounded-lg px-4 py-2 text-sm font-medium text-white/70 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowBulkModal(false)
                  executeAddToCart()
                }}
                className="rounded-lg bg-[#ef9a9a] px-5 py-2 text-sm font-bold text-white hover:bg-[#e57373]"
              >
                Proceed & Add to Cart
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
