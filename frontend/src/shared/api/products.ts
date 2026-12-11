import { apiRequest } from './client'

export type ProductVariant = {
  color: string
  size: string
  stock: number
  sku: string
}

export type ProductImage = {
  url: string
  altText: string
  sortOrder: number
}

export type Product = {
  id: string
  name: string
  description: string
  basePrice: number
  variants: ProductVariant[]
  images: ProductImage[]
  active: boolean
}

export type ProductInput = Omit<Product, 'id'>

export type CreateProductInput = Omit<ProductInput, 'active'>

type ProductImageUploadResponse = {
  url: string
}

export function getProducts(signal?: AbortSignal) {
  return apiRequest<Product[]>('api/products', { signal })
}

export function getAdminProducts(signal?: AbortSignal) {
  return apiRequest<Product[]>('api/products/admin', { signal })
}

export function getProduct(id: string, signal?: AbortSignal) {
  return apiRequest<Product>(`api/products/${encodeURIComponent(id)}`, { signal })
}

export function createProduct(product: CreateProductInput) {
  return apiRequest<Product>('api/products', {
    method: 'POST',
    body: JSON.stringify(product),
  })
}

export function updateProduct(id: string, product: ProductInput) {
  return apiRequest<Product>(`api/products/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(product),
  })
}

export function deleteProduct(id: string) {
  return apiRequest<void>(`api/products/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export function uploadProductImage(file: File) {
  const formData = new FormData()
  formData.append('file', file)
  return apiRequest<ProductImageUploadResponse>('api/products/images', {
    method: 'POST',
    body: formData,
  })
}
