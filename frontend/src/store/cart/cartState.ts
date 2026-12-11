import { createContext, useContext } from 'react'
import type { Product, ProductVariant } from '../../shared/api/products'

export type CartItem = {
  id: string
  productId: string
  name: string
  imageUrl?: string
  variantSku: string
  color: string
  size: string
  unitPrice: number
  quantity: number
  stock: number
}

export type CartContextValue = {
  items: CartItem[]
  addItem: (product: Product, variant: ProductVariant) => void
  removeItem: (id: string) => void
}

export const CartContext = createContext<CartContextValue | null>(null)

export function useCart() {
  const context = useContext(CartContext)
  if (!context) {
    throw new Error('useCart must be used within a CartProvider.')
  }

  return context
}
