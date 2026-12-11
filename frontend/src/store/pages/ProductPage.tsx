import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getProduct, type Product } from '../../shared/api/products'
import { ProductArtwork } from '../../shared/components/ProductArtwork'
import { useCart } from '../cart/cartState'

export function ProductPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { items, addItem } = useCart()
  const [product, setProduct] = useState<Product | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [purchaseError, setPurchaseError] = useState('')
  const [selectedImage, setSelectedImage] = useState(0)
  const [selectedVariant, setSelectedVariant] = useState(0)

  useEffect(() => {
    if (!id) {
      return
    }

    const controller = new AbortController()
    getProduct(id, controller.signal)
      .then((loadedProduct) => {
        setProduct(loadedProduct)
        setError('')
        setPurchaseError('')
        setSelectedImage(0)
        setSelectedVariant(Math.max(loadedProduct.variants.findIndex((variant) => variant.stock > 0), 0))
      })
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) {
          setError(requestError instanceof Error ? requestError.message : 'No se pudo cargar el producto.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      })

    return () => controller.abort()
  }, [id])

  if (!id) {
    return (
      <section className="min-h-[60vh] px-5 py-20 text-center">
        <p className="text-sm text-red-800" role="alert">No se encontró el producto solicitado.</p>
        <Link to="/catalog" className="mt-5 inline-block text-sm font-semibold underline underline-offset-4">Volver al catálogo</Link>
      </section>
    )
  }

  if (loading) {
    return <p className="min-h-[60vh] px-5 py-20 text-center text-sm text-black/50">Cargando producto…</p>
  }

  if (error || !product) {
    return (
      <section className="min-h-[60vh] px-5 py-20 text-center">
        <p className="text-sm text-red-800" role="alert">{error || 'No se encontró el producto.'}</p>
        <Link to="/catalog" className="mt-5 inline-block text-sm font-semibold underline underline-offset-4">Volver al catálogo</Link>
      </section>
    )
  }

  const currentProduct = product
  const selectedProductImage = currentProduct.images[selectedImage]
  const selectedProductVariant = currentProduct.variants[selectedVariant]

  function handlePurchase() {
    setPurchaseError('')
    if (!selectedProductVariant || selectedProductVariant.stock <= 0) {
      setPurchaseError('Esta variante no está disponible.')
      return
    }

    const cartItemId = `${currentProduct.id}:${selectedProductVariant.sku}`
    const existingItem = items.find((item) => item.id === cartItemId)
    if (existingItem && existingItem.quantity >= selectedProductVariant.stock) {
      setPurchaseError('Ya agregaste todas las unidades disponibles de esta variante.')
      return
    }

    addItem(currentProduct, selectedProductVariant)
    navigate('/cart')
  }

  return (
    <section className="bg-[#f4f3ef] px-5 py-8 sm:px-8 sm:py-12 lg:px-12">
      <div className="mx-auto max-w-[1240px]">
        <Link to="/catalog" className="text-xs font-medium text-black/45 hover:text-black">Catálogo / {product.name}</Link>
        <div className="mt-6 grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14">
          <div>
            <ProductArtwork
              imageUrl={selectedProductImage?.url}
              alt={selectedProductImage?.altText || product.name}
              className="aspect-[4/4.5] sm:aspect-[4/4]"
            />
            {product.images.length > 1 && (
              <div className="mt-3 grid grid-cols-4 gap-3">
                {product.images.map((image, index) => (
                  <button
                    key={`${image.url}-${index}`}
                    type="button"
                    aria-label={`Ver imagen ${index + 1} de ${product.name}`}
                    aria-pressed={selectedImage === index}
                    onClick={() => setSelectedImage(index)}
                    className={`overflow-hidden border ${selectedImage === index ? 'border-black' : 'border-transparent'}`}
                  >
                    <img src={image.url} alt={image.altText || product.name} className="aspect-square w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="lg:sticky lg:top-8 lg:self-start lg:py-8">
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-black/40">MDRN / Producto</p>
            <h1 className="mt-3 text-4xl font-black uppercase leading-[0.9] tracking-[-0.06em] sm:text-5xl">{product.name}</h1>
            <p className="mt-5 text-xl font-semibold">{new Intl.NumberFormat('es-CR', { style: 'currency', currency: 'CRC', maximumFractionDigits: 0 }).format(product.basePrice)}</p>
            <p className="mt-6 whitespace-pre-line text-sm leading-7 text-black/60">{product.description || 'Detalles de este producto próximamente.'}</p>

            {product.variants.length > 0 && (
              <div className="mt-8">
                <p className="text-sm font-normal normal-case text-black/75">
                  {selectedProductVariant
                    ? `${selectedProductVariant.color} / ${selectedProductVariant.size}`
                    : 'Sin variantes disponibles'}
                </p>
                {product.variants.length > 1 && (
                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2" role="group" aria-label="Seleccionar variante">
                  {product.variants.map((variant, index) => (
                    <button
                      key={variant.sku}
                      type="button"
                      aria-pressed={selectedVariant === index}
                      disabled={variant.stock <= 0}
                      onClick={() => {
                        setSelectedVariant(index)
                        setPurchaseError('')
                      }}
                      className={`text-sm font-normal normal-case tracking-normal underline-offset-4 transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
                        selectedVariant === index ? 'text-black underline' : 'text-black/55 hover:text-black'
                      }`}
                    >
                      {variant.color} / {variant.size}
                    </button>
                  ))}
                  </div>
                )}
                {selectedProductVariant && (
                  <p className="mt-3 text-xs text-black/50">
                    {selectedProductVariant.stock > 0 ? `${selectedProductVariant.stock} disponibles` : 'Agotado'}
                  </p>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={handlePurchase}
              disabled={!selectedProductVariant || selectedProductVariant.stock <= 0}
              className="mt-8 w-full bg-[#111111] px-7 py-4 text-xs font-bold uppercase tracking-[0.16em] text-white transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Comprar
            </button>
            {purchaseError && <p className="mt-3 text-sm text-red-800" role="alert">{purchaseError}</p>}

            <div className="mt-8 border-t border-black/10 pt-5">
              <p className="text-xs font-semibold uppercase tracking-wider">Envíos y cambios</p>
              <p className="mt-2 text-xs leading-5 text-black/55">Consulta las opciones de envío disponibles al continuar con tu compra.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
