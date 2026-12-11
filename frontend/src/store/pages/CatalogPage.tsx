import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getProducts, type Product } from '../../shared/api/products'
import { ProductArtwork } from '../../shared/components/ProductArtwork'

const currency = new Intl.NumberFormat('es-CR', {
  style: 'currency',
  currency: 'CRC',
  maximumFractionDigits: 0,
})

export function CatalogPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    getProducts(controller.signal)
      .then(setProducts)
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) {
          setError(requestError instanceof Error ? requestError.message : 'No se pudo cargar el catálogo.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      })

    return () => controller.abort()
  }, [])

  return (
    <section className="min-h-[70vh] bg-[#f4f3ef] px-5 py-10 sm:px-8 sm:py-14 lg:px-12">
      <div className="mx-auto max-w-[1440px]">
        <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-black/40">Tienda MDRN</p>
        <div className="mt-3 flex items-end justify-between border-b border-black/10 pb-6">
          <h1 className="text-4xl font-black uppercase tracking-[-0.06em] sm:text-6xl">Catálogo</h1>
          <span className="pb-1 text-xs text-black/45">{products.length} productos</span>
        </div>
        {error && <p className="mt-6 border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{error}</p>}
        {loading ? (
          <p className="py-16 text-center text-sm text-black/50">Cargando catálogo…</p>
        ) : products.length === 0 && !error ? (
          <p className="py-16 text-center text-sm text-black/50">Pronto encontrarás nuevos productos aquí.</p>
        ) : (
          <div className="mt-7 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((product) => (
              <Link key={product.id} to={`/product/${product.id}`} className="group">
                <ProductArtwork
                  imageUrl={product.images[0]?.url}
                  alt={product.images[0]?.altText || product.name}
                  className="aspect-[4/5] transition-transform duration-300 group-hover:scale-[1.01]"
                />
                <div className="mt-4 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-bold uppercase tracking-[0.06em] sm:text-base">{product.name}</h2>
                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-black/50">{product.description}</p>
                  </div>
                  <span className="shrink-0 text-xs font-semibold sm:text-sm">{currency.format(product.basePrice)}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
