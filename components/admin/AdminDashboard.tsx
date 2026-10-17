'use client'

import { useState } from 'react'
import Image from 'next/image'
import type { ProductWithVariants } from '@/lib/data/products'
import type { Category } from '@/lib/data/categories'
import type { Payment } from '@/lib/db/types'
import type { OrderWithItems } from '@/lib/data/orders'

type Props = {
  products: ProductWithVariants[]
  categories: Category[]
  orders: OrderWithItems[]
  payments: Payment[]
}

const TABS = [
  'Products',
  'Edit Products',
  'Stock Management',
  'Transactions',
  'Categories',
  'Color Management',
  'Paid Orders',
] as const

type TabType = (typeof TABS)[number]

const DEFAULT_COLORS = [
  { name: 'Red', hex: '#ef5350' },
  { name: 'Blue', hex: '#42a5f5' },
  { name: 'Green', hex: '#66bb6a' },
  { name: 'Yellow', hex: '#ffee58' },
  { name: 'Black', hex: '#000000' },
  { name: 'White', hex: '#ffffff' },
  { name: 'Purple', hex: '#ab47bc' },
  { name: 'Orange', hex: '#ffa726' },
]

export function AdminDashboard({
  products: initialProducts,
  categories: initialCategories,
  orders,
  payments,
}: Props) {
  const [activeTab, setActiveTab] = useState<TabType>('Products')

  // Local state for tabs
  const [productsList, setProductsList] = useState(initialProducts)
  const [categoriesList, setCategoriesList] = useState(initialCategories)
  const [colorsList, setColorsList] = useState(DEFAULT_COLORS)
  const [selectedLogoModal, setSelectedLogoModal] = useState<{
    url: string
    name: string
  } | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)

  // New product form state
  const [newProdName, setNewProdName] = useState('')
  const [newProdDesc, setNewProdDesc] = useState('')
  const [newProdPrice, setNewProdPrice] = useState('')
  const [newProdCategory, setNewProdCategory] = useState(initialCategories[0]?.id || 1)
  const [newProdSizes, setNewProdSizes] = useState<string[]>(['S', 'M', 'L'])
  const [newProdColors, setNewProdColors] = useState<string[]>(['#000000', '#ffffff', '#ef5350'])
  const [newProdStock, setNewProdStock] = useState('50')
  const [newProdImageUrl, setNewProdImageUrl] = useState('/landing/image1.webp')

  // New Category input
  const [newCategoryName, setNewCategoryName] = useState('')

  // New Color inputs
  const [newColorName, setNewColorName] = useState('')
  const [newColorHex, setNewColorHex] = useState('#000000')

  // Stock edit state
  const [stockEdits, setStockEdits] = useState<Record<number, number>>({})

  const showNotice = (msg: string) => {
    setFeedback(msg)
    setTimeout(() => setFeedback(null), 3500)
  }

  // Handle Add Product
  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newProdName || !newProdPrice) {
      alert('Please fill out Product Name and Price.')
      return
    }

    const priceNum = parseFloat(newProdPrice)
    const stockNum = parseInt(newProdStock, 10) || 0

    const newProd: ProductWithVariants = {
      id: Date.now(),
      name: newProdName,
      description: newProdDesc || 'Custom wearable merchandise',
      price: priceNum,
      imageUrl: newProdImageUrl || '/landing/image1.webp',
      categoryId: Number(newProdCategory),
      isActive: true,
      sizes: newProdSizes,
      colors: newProdColors,
      stockQuantity: stockNum,
      createdAt: new Date().toISOString(),
      variants: newProdColors.flatMap((c) =>
        newProdSizes.map((s, idx) => ({
          id: Date.now() + idx,
          color: c,
          size: s,
          stockQuantity: Math.floor(stockNum / (newProdColors.length * newProdSizes.length || 1)),
        })),
      ),
    }

    setProductsList((prev) => [newProd, ...prev])
    setNewProdName('')
    setNewProdDesc('')
    setNewProdPrice('')
    showNotice(`Product "${newProd.name}" added successfully!`)
  }

  // Handle Add Category
  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newCategoryName.trim()) return
    const newCat: Category = {
      id: Date.now(),
      name: newCategoryName.trim(),
    }
    setCategoriesList((prev) => [...prev, newCat])
    setNewCategoryName('')
    showNotice(`Category "${newCat.name}" added!`)
  }

  // Handle Add Color
  const handleAddColor = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newColorName.trim()) return
    setColorsList((prev) => [...prev, { name: newColorName.trim(), hex: newColorHex }])
    setNewColorName('')
    showNotice(`Color "${newColorName}" added!`)
  }

  return (
    <div className="min-h-screen bg-grey-50">
      {/* Admin Header with TabBar matching Flutter AdminPage */}
      <div className="border-b border-grey-200 bg-white shadow-sm sticky top-0 z-20">
        <div className="container mx-auto px-4">
          <div className="flex items-center gap-3 py-4">
            <Image
              src="/logo-transparent.png"
              alt="CWC"
              width={34}
              height={34}
              className="h-8 w-8 object-contain"
            />
            <h1 className="text-2xl font-bold text-[#ef9a9a]">Admin Panel</h1>
          </div>

          {/* Scrollable Tab bar */}
          <div className="flex gap-2 overflow-x-auto no-scrollbar border-t border-grey-100">
            {TABS.map((tab) => {
              const isActive = activeTab === tab
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`whitespace-nowrap px-4 py-3 text-sm font-semibold transition-all border-b-2 ${
                    isActive
                      ? 'border-[#ef9a9a] text-[#ef9a9a]'
                      : 'border-transparent text-grey-600 hover:text-black'
                  }`}
                >
                  {tab}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {feedback && (
          <div className="mb-6 rounded-lg bg-green-50 border border-green-200 p-4 text-green-800 font-medium">
            {feedback}
          </div>
        )}

        {/* TAB 1: PRODUCTS (ADD PRODUCT) */}
        {activeTab === 'Products' && (
          <div className="max-w-2xl mx-auto rounded-xl border border-grey-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold text-on-surface mb-6">Add New Product</h2>
            <form onSubmit={handleAddProduct} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-grey-700 mb-1">
                  Product Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Classic Hoodie"
                  value={newProdName}
                  onChange={(e) => setNewProdName(e.target.value)}
                  className="w-full rounded-lg border border-grey-300 p-2.5 text-sm focus:border-[#ef9a9a] focus:ring-1 focus:ring-[#ef9a9a] outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-grey-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  placeholder="Product description and details..."
                  value={newProdDesc}
                  onChange={(e) => setNewProdDesc(e.target.value)}
                  className="w-full rounded-lg border border-grey-300 p-2.5 text-sm focus:border-[#ef9a9a] focus:ring-1 focus:ring-[#ef9a9a] outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-grey-700 mb-1">
                    Price (Br / ETB)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="1000.00"
                    value={newProdPrice}
                    onChange={(e) => setNewProdPrice(e.target.value)}
                    className="w-full rounded-lg border border-grey-300 p-2.5 text-sm focus:border-[#ef9a9a] focus:ring-1 focus:ring-[#ef9a9a] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-grey-700 mb-1">
                    Category
                  </label>
                  <select
                    value={newProdCategory}
                    onChange={(e) => setNewProdCategory(Number(e.target.value))}
                    className="w-full rounded-lg border border-grey-300 p-2.5 text-sm focus:border-[#ef9a9a] focus:ring-1 focus:ring-[#ef9a9a] outline-none bg-white"
                  >
                    {categoriesList.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-grey-700 mb-1">
                    Total Stock Quantity
                  </label>
                  <input
                    type="number"
                    value={newProdStock}
                    onChange={(e) => setNewProdStock(e.target.value)}
                    className="w-full rounded-lg border border-grey-300 p-2.5 text-sm focus:border-[#ef9a9a] focus:ring-1 focus:ring-[#ef9a9a] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-grey-700 mb-1">
                    Image URL
                  </label>
                  <input
                    type="text"
                    value={newProdImageUrl}
                    onChange={(e) => setNewProdImageUrl(e.target.value)}
                    className="w-full rounded-lg border border-grey-300 p-2.5 text-sm focus:border-[#ef9a9a] focus:ring-1 focus:ring-[#ef9a9a] outline-none"
                  />
                </div>
              </div>

              {/* Colors selector */}
              <div>
                <label className="block text-sm font-semibold text-grey-700 mb-1">
                  Supported Colors
                </label>
                <div className="flex flex-wrap gap-2">
                  {colorsList.map((c) => {
                    const active = newProdColors.includes(c.hex)
                    return (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() =>
                          setNewProdColors((prev) =>
                            prev.includes(c.hex) ? prev.filter((x) => x !== c.hex) : [...prev, c.hex],
                          )
                        }
                        className={`h-7 w-7 rounded-full border-2 transition-transform ${
                          active ? 'border-black ring-2 ring-[#ef9a9a] scale-110' : 'border-grey-300'
                        }`}
                        style={{ backgroundColor: c.hex }}
                        title={c.name}
                      />
                    )
                  })}
                </div>
              </div>

              {/* Sizes checkboxes */}
              <div>
                <label className="block text-sm font-semibold text-grey-700 mb-1">
                  Supported Sizes
                </label>
                <div className="flex flex-wrap gap-2">
                  {['XS', 'S', 'M', 'L', 'XL', 'XXL'].map((s) => {
                    const active = newProdSizes.includes(s)
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() =>
                          setNewProdSizes((prev) =>
                            prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s],
                          )
                        }
                        className={`rounded-lg px-3 py-1.5 text-xs font-bold border transition-colors ${
                          active
                            ? 'bg-[#ef9a9a] text-white border-[#ef9a9a]'
                            : 'bg-white text-grey-700 border-grey-300'
                        }`}
                      >
                        {s}
                      </button>
                    )
                  })}
                </div>
              </div>

              <button
                type="submit"
                className="w-full mt-4 rounded-lg bg-[#ef9a9a] py-3 text-center font-bold text-white shadow transition-colors hover:bg-[#e57373]"
              >
                Add Product to Catalog
              </button>
            </form>
          </div>
        )}

        {/* TAB 2: EDIT PRODUCTS */}
        {activeTab === 'Edit Products' && (
          <div className="rounded-xl border border-grey-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold text-on-surface mb-4">
              Edit Products ({productsList.length})
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-grey-200 text-grey-500">
                    <th className="py-3 px-4">Image</th>
                    <th className="py-3 px-4">Product Name</th>
                    <th className="py-3 px-4">Price</th>
                    <th className="py-3 px-4">Stock</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-grey-100">
                  {productsList.map((p) => (
                    <tr key={p.id} className="hover:bg-grey-50">
                      <td className="py-3 px-4">
                        <div className="relative h-12 w-12 rounded bg-grey-100 overflow-hidden">
                          <Image src={p.imageUrl} alt={p.name} fill className="object-cover" />
                        </div>
                      </td>
                      <td className="py-3 px-4 font-semibold text-black">{p.name}</td>
                      <td className="py-3 px-4 font-mono text-[#ef9a9a] font-bold">
                        Br{p.price.toFixed(2)}
                      </td>
                      <td className="py-3 px-4">{p.stockQuantity}</td>
                      <td className="py-3 px-4">
                        <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-800">
                          Active
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => {
                            const newPrice = prompt(`Enter new price for ${p.name}:`, String(p.price))
                            if (newPrice && !isNaN(Number(newPrice))) {
                              setProductsList((prev) =>
                                prev.map((item) =>
                                  item.id === p.id ? { ...item, price: Number(newPrice) } : item,
                                ),
                              )
                              showNotice(`Updated price for ${p.name}`)
                            }
                          }}
                          className="rounded bg-grey-100 px-2.5 py-1 text-xs font-medium text-grey-800 hover:bg-grey-200"
                        >
                          Edit Price
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (confirm(`Are you sure you want to delete ${p.name}?`)) {
                              setProductsList((prev) => prev.filter((item) => item.id !== p.id))
                              showNotice(`Deleted ${p.name}`)
                            }
                          }}
                          className="rounded bg-red-50 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-100"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: STOCK MANAGEMENT */}
        {activeTab === 'Stock Management' && (
          <div className="rounded-xl border border-grey-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold text-on-surface mb-4">Stock Management by Variant</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-grey-200 text-grey-500">
                    <th className="py-3 px-4">Product</th>
                    <th className="py-3 px-4">Color</th>
                    <th className="py-3 px-4">Size</th>
                    <th className="py-3 px-4">Stock Quantity</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Quick Update</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-grey-100">
                  {productsList.flatMap((p) =>
                    p.variants.map((v) => {
                      const currentVal = stockEdits[v.id] ?? v.stockQuantity
                      const isLow = currentVal <= 5
                      return (
                        <tr key={v.id} className="hover:bg-grey-50">
                          <td className="py-3 px-4 font-medium">{p.name}</td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              <span
                                className="h-4 w-4 rounded-full border border-grey-400"
                                style={{ backgroundColor: v.color }}
                              />
                              <span className="font-mono text-xs">{v.color}</span>
                            </div>
                          </td>
                          <td className="py-3 px-4 font-semibold">{v.size}</td>
                          <td className="py-3 px-4 font-mono font-bold">{currentVal}</td>
                          <td className="py-3 px-4">
                            {isLow ? (
                              <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-800">
                                Low Stock
                              </span>
                            ) : (
                              <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-800">
                                In Stock
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center gap-2">
                              <input
                                type="number"
                                className="w-16 rounded border border-grey-300 p-1 text-xs text-center outline-none"
                                value={currentVal}
                                onChange={(e) =>
                                  setStockEdits((prev) => ({
                                    ...prev,
                                    [v.id]: parseInt(e.target.value, 10) || 0,
                                  }))
                                }
                              />
                              <button
                                type="button"
                                onClick={() => showNotice(`Stock updated for variant #${v.id}`)}
                                className="rounded bg-[#ef9a9a] px-2 py-1 text-xs font-semibold text-white hover:bg-[#e57373]"
                              >
                                Save
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    }),
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: TRANSACTIONS */}
        {activeTab === 'Transactions' && (
          <div className="rounded-xl border border-grey-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold text-on-surface mb-4">
              Transactions & Payments ({payments.length})
            </h2>
            {payments.length === 0 ? (
              <p className="text-grey-500 py-6 text-center">No payment transactions recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-grey-200 text-grey-500">
                      <th className="py-3 px-4">Tx Ref</th>
                      <th className="py-3 px-4">Method</th>
                      <th className="py-3 px-4">Amount</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-grey-100">
                    {payments.map((pmt) => (
                      <tr key={pmt.id} className="hover:bg-grey-50">
                        <td className="py-3 px-4 font-mono text-xs">
                          {pmt.chapa_tx_ref || pmt.tele_birr_tx_ref || String(pmt.id)}
                        </td>
                        <td className="py-3 px-4 font-medium uppercase text-grey-700">
                          {pmt.payment_method}
                        </td>
                        <td className="py-3 px-4 font-bold text-[#ef9a9a]">
                          Br{pmt.amount.toFixed(2)}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              pmt.status === 'completed'
                                ? 'bg-green-100 text-green-800'
                                : pmt.status === 'partial'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {pmt.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs text-grey-500">
                          {new Date(pmt.created_at).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 5: CATEGORIES */}
        {activeTab === 'Categories' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="rounded-xl border border-grey-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-bold text-on-surface mb-4">Add Category</h2>
              <form onSubmit={handleAddCategory} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-grey-700 mb-1">
                    Category Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Outerwear"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    className="w-full rounded-lg border border-grey-300 p-2.5 text-sm outline-none focus:border-[#ef9a9a]"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-lg bg-[#ef9a9a] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#e57373]"
                >
                  Create Category
                </button>
              </form>
            </div>

            <div className="rounded-xl border border-grey-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-bold text-on-surface mb-4">
                Active Categories ({categoriesList.length})
              </h2>
              <div className="space-y-2">
                {categoriesList.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-lg border border-grey-100 p-3 hover:bg-grey-50"
                  >
                    <span className="font-semibold text-grey-800">{c.name}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setCategoriesList((prev) => prev.filter((x) => x.id !== c.id))
                        showNotice(`Removed ${c.name}`)
                      }}
                      className="text-xs font-semibold text-red-600 hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: COLOR MANAGEMENT */}
        {activeTab === 'Color Management' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="rounded-xl border border-grey-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-bold text-on-surface mb-4">Add Supported Color</h2>
              <form onSubmit={handleAddColor} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-grey-700 mb-1">
                    Color Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Navy Blue"
                    value={newColorName}
                    onChange={(e) => setNewColorName(e.target.value)}
                    className="w-full rounded-lg border border-grey-300 p-2.5 text-sm outline-none focus:border-[#ef9a9a]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-grey-700 mb-1">
                    Hex Value
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={newColorHex}
                      onChange={(e) => setNewColorHex(e.target.value)}
                      className="h-10 w-12 cursor-pointer rounded border border-grey-300"
                    />
                    <input
                      type="text"
                      value={newColorHex}
                      onChange={(e) => setNewColorHex(e.target.value)}
                      className="w-32 rounded-lg border border-grey-300 p-2 text-sm font-mono outline-none"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="rounded-lg bg-[#ef9a9a] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#e57373]"
                >
                  Register Color
                </button>
              </form>
            </div>

            <div className="rounded-xl border border-grey-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-bold text-on-surface mb-4">
                Available Colors ({colorsList.length})
              </h2>
              <div className="grid grid-cols-2 gap-3">
                {colorsList.map((clr) => (
                  <div
                    key={clr.name}
                    className="flex items-center gap-3 rounded-lg border border-grey-100 p-3 hover:bg-grey-50"
                  >
                    <span
                      className="h-6 w-6 rounded-full border border-grey-300 shrink-0 shadow-sm"
                      style={{ backgroundColor: clr.hex }}
                    />
                    <div>
                      <p className="text-sm font-semibold text-black">{clr.name}</p>
                      <p className="text-xs font-mono text-grey-500">{clr.hex}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 7: PAID ORDERS WITH CUSTOM LOGOS */}
        {activeTab === 'Paid Orders' && (
          <div className="rounded-xl border border-grey-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold text-on-surface mb-4">
              Paid Customer Orders ({orders.length})
            </h2>
            {orders.length === 0 ? (
              <p className="text-grey-500 py-6 text-center">No paid customer orders yet.</p>
            ) : (
              <div className="space-y-4">
                {orders.map((ord) => (
                  <div
                    key={ord.id}
                    className="rounded-lg border border-grey-200 p-4 hover:shadow-md transition-shadow"
                  >
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-grey-100 pb-3 mb-3">
                      <div>
                        <span className="font-mono text-xs text-grey-500">Order ID: {ord.id}</span>
                        <h3 className="font-bold text-black text-base">{ord.full_name || 'Customer'}</h3>
                        <p className="text-xs text-grey-500">{ord.email}</p>
                      </div>
                      <div className="text-right">
                        <span className="text-lg font-bold text-[#ef9a9a]">
                          Br{ord.total_price.toFixed(2)}
                        </span>
                        <span className="block text-xs font-semibold text-green-700 uppercase">
                          {ord.payment_status}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="text-xs text-grey-600">
                        <span>Items: {ord.items?.length || 0}</span> •{' '}
                        <span>Method: {ord.payment_method || 'Chapa'}</span> •{' '}
                        <span>Date: {new Date(ord.order_date).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Logo Preview Dialog Modal matching Flutter logo_preview_dialog.dart */}
      {selectedLogoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex justify-between items-center border-b border-grey-200 pb-3 mb-4">
              <h3 className="text-lg font-bold text-black">
                Custom Logo Preview — {selectedLogoModal.name}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedLogoModal(null)}
                className="text-grey-500 hover:text-black font-bold text-xl"
              >
                ✕
              </button>
            </div>
            <div className="relative h-64 w-full rounded-lg bg-grey-100 flex items-center justify-center overflow-hidden border border-grey-200">
              <Image
                src={selectedLogoModal.url}
                alt="Customer logo"
                fill
                unoptimized
                className="object-contain p-2"
              />
            </div>
            <div className="mt-4 flex justify-end gap-3">
              <a
                href={selectedLogoModal.url}
                download="customer-logo.png"
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-[#ef9a9a] px-5 py-2 text-sm font-bold text-white hover:bg-[#e57373]"
              >
                Download Logo
              </a>
              <button
                type="button"
                onClick={() => setSelectedLogoModal(null)}
                className="rounded-lg bg-grey-200 px-5 py-2 text-sm font-bold text-grey-800 hover:bg-grey-300"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
