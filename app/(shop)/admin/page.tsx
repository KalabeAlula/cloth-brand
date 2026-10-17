/**
 * Admin Panel Page — RSC.
 *
 * Faithfully recreates the Flutter `AdminPage` with all 7 management tabs:
 * 1. Products (Add new product)
 * 2. Edit Products (List, edit price, delete)
 * 3. Stock Management (Variants stock table with instant update)
 * 4. Transactions (Payment history with Chapa / Telebirr status)
 * 5. Categories (Add / delete product categories)
 * 6. Color Management (Brand color palette & registration)
 * 7. Paid Orders (Orders with custom logo preview modal)
 */
import { getProductsWithVariants } from '@/lib/data/products'
import { getCategories } from '@/lib/data/categories'
import { getAllOrders } from '@/lib/data/orders'
import { getAllPayments } from '@/lib/data/payments'
import { AdminDashboard } from '@/components/admin/AdminDashboard'

export const dynamic = 'force-dynamic'

export default async function AdminPage() {
  const [products, categories, orders, payments] = await Promise.all([
    getProductsWithVariants(),
    getCategories(),
    getAllOrders(),
    getAllPayments(),
  ])

  return (
    <AdminDashboard
      products={products}
      categories={categories}
      orders={orders}
      payments={payments}
    />
  )
}
