import { useState, type ReactNode } from 'react'
import type { Product, ProductVariant } from '../../shared/api/products'
import { CartContext, type CartItem } from './cartState'

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([])

  function addItem(product: Product, variant: ProductVariant) {
    const id = `${product.id}:${variant.sku}`
    setItems((currentItems) => {
      const existingItem = currentItems.find((item) => item.id === id)
      if (existingItem) {
        return currentItems.map((item) =>
          item.id === id ? { ...item, quantity: item.quantity + 1, stock: variant.stock } : item,
        )
      }

      return [
        ...currentItems,
        {
          id,
          productId: product.id,
          name: product.name,
          imageUrl: product.images[0]?.url,
          variantSku: variant.sku,
          color: variant.color,
          size: variant.size,
          unitPrice: product.basePrice,
          quantity: 1,
          stock: variant.stock,
        },
      ]
    })
  }

  function removeItem(id: string) {
    setItems((currentItems) => currentItems.filter((item) => item.id !== id))
  }

  return (
    <CartContext.Provider value={{ items, addItem, removeItem }}>
      {children}
    </CartContext.Provider>
  )
}
