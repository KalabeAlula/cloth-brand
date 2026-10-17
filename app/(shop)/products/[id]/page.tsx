/**
 * Product detail page — RSC.
 *
 * Fetches product with getProductById(params.id). Passes to <Configurator product={product} />.
 * Includes AddToCartButton that reads store.variants, validates >0 items selected, calls
 * addToCart server action per variant with uploaded logo_id if present.
 */
import { notFound } from 'next/navigation'
import { getProductById } from '@/lib/data/products'
import { Configurator } from '@/components/configurator/Configurator'
import { AddToCartButton } from '@/components/configurator/AddToCartButton'

type Props = {
  params: Promise<{ id: string }>
}

export default async function ProductDetailPage({ params }: Props) {
  const { id } = await params
  const productId = parseInt(id, 10)
  
  if (isNaN(productId)) {
    notFound()
  }
  
  const product = await getProductById(productId)
  
  if (!product) {
    notFound()
  }
  
  return (
    <div>
      <Configurator product={product} />
      
      {/* Add to Cart button */}
      <div className="container mx-auto px-4 py-8">
        <AddToCartButton />
      </div>
    </div>
  )
}
