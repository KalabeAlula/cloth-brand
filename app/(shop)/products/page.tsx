/**
 * Products page — RSC.
 *
 * Faithfully recreates the Flutter `CustomizableProductPage` experience:
 * - Half-screen sliver hero with 'Customize Your Products'
 * - Categories filter selector (Tops, Hats, Foot wear, etc.)
 * - Logo upload panel with preview & position controls
 * - Live product cards with real-time logo superposition, color swatches, size chips, and quantity steppers
 * - Bottom order summary with item & price count and 'Add to Cart' action
 * - Customer reviews section with rating stars
 */
import { getProductsWithVariants } from '@/lib/data/products'
import { getCategories } from '@/lib/data/categories'
import { getReviews } from '@/lib/data/reviews'
import { CustomizableStudio } from '@/components/products/CustomizableStudio'

export const dynamic = 'force-dynamic'

export default async function ProductsPage() {
  const [products, categories, reviews] = await Promise.all([
    getProductsWithVariants(),
    getCategories(),
    getReviews(),
  ])

  return (
    <CustomizableStudio
      products={products}
      categories={categories}
      reviews={reviews}
    />
  )
}
