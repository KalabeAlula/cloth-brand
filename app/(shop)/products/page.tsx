/**
 * Products list page — RSC.
 *
 * Displays all active products with images, names, prices, and color previews.
 * Links to /products/[id] for configuration.
 */
import { getProducts } from '@/lib/data/products'
import Link from 'next/link'
import Image from 'next/image'

function formatPrice(price: number): string {
  return `${price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB`
}

export default async function ProductsPage() {
  const products = await getProducts()
  
  if (products.length === 0) {
    return (
      <div className="container mx-auto px-4 py-16">
        <h1 className="font-display text-3xl font-bold text-on-surface mb-4">Products</h1>
        <p className="text-grey-600">No products available at the moment.</p>
      </div>
    )
  }
  
  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="font-display text-4xl font-bold text-on-surface mb-8">
        Our Products
      </h1>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {products.map((product) => (
          <Link
            key={product.id}
            href={`/products/${product.id}`}
            className="group bg-surface rounded-lg shadow-[var(--shadow-e2)] hover:shadow-[var(--shadow-e4)] transition-shadow overflow-hidden"
          >
            <div className="aspect-square relative bg-grey-100">
              <Image
                src={product.imageUrl}
                alt={product.name}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw"
                className="object-cover group-hover:scale-105 transition-transform duration-300"
              />
            </div>
            
            <div className="p-4">
              <h2 className="font-display text-xl font-semibold text-on-surface mb-2 line-clamp-2">
                {product.name}
              </h2>
              
              <p className="text-grey-600 text-sm mb-3 line-clamp-2">
                {product.description}
              </p>
              
              <div className="flex items-center justify-between mb-3">
                <span className="spec text-lg font-bold text-primary">
                  {formatPrice(product.price)}
                </span>
                <span className="text-xs text-grey-500">
                  {product.sizes.length} sizes
                </span>
              </div>
              
              {/* Color preview */}
              <div className="flex items-center gap-1">
                <span className="text-xs text-grey-600 mr-2">Colors:</span>
                <div className="flex gap-1">
                  {product.colors.slice(0, 6).map((color) => (
                    <div
                      key={color}
                      className="w-6 h-6 rounded-full border border-grey-300"
                      style={{ backgroundColor: color }}
                      title={color}
                    />
                  ))}
                  {product.colors.length > 6 && (
                    <div className="w-6 h-6 rounded-full bg-grey-200 border border-grey-300 flex items-center justify-center text-[10px] text-grey-600">
                      +{product.colors.length - 6}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
