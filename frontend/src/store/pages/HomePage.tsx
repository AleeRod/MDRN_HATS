import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getProducts, type Product } from '../../shared/api/products'
import { ProductArtwork } from '../../shared/components/ProductArtwork'

const currency = new Intl.NumberFormat('es-CR', {
  style: 'currency',
  currency: 'CRC',
  maximumFractionDigits: 0,
})

export function HomePage() {
  const [products, setProducts] = useState<Product[]>([])
  const [featuredProduct, setFeaturedProduct] = useState<Product | null>(null)
  const [productError, setProductError] = useState('')
  const [activeSlideIndex, setActiveSlideIndex] = useState(0)
  const [isTransitionEnabled, setIsTransitionEnabled] = useState(true)
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const handlePreferenceChange = (event: MediaQueryListEvent) => setPrefersReducedMotion(event.matches)
    mediaQuery.addEventListener('change', handlePreferenceChange)

    return () => mediaQuery.removeEventListener('change', handlePreferenceChange)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    getProducts(controller.signal)
      .then((products) => {
        setProducts(products)
        const nightstar = products.find((product) => product.name.toLowerCase().includes('nightstar'))
        setFeaturedProduct(nightstar ?? products[0] ?? null)
      })
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) {
          setProductError(requestError instanceof Error ? requestError.message : 'No se pudo cargar el producto destacado.')
        }
      })

    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (products.length < 2 || prefersReducedMotion) {
      return
    }

    const timeoutId = window.setTimeout(() => {
      setActiveSlideIndex((currentIndex) => currentIndex + 1)
    }, 5000)

    return () => window.clearTimeout(timeoutId)
  }, [activeSlideIndex, prefersReducedMotion, products.length])

  useEffect(() => {
    if (products.length < 2 || activeSlideIndex !== products.length) {
      return
    }

    const resetDelay = prefersReducedMotion ? 0 : 750
    const timeoutId = window.setTimeout(() => {
      setIsTransitionEnabled(false)
      setActiveSlideIndex(0)
    }, resetDelay)

    return () => window.clearTimeout(timeoutId)
  }, [activeSlideIndex, prefersReducedMotion, products.length])

  useEffect(() => {
    if (isTransitionEnabled) {
      return
    }

    const frameId = window.requestAnimationFrame(() => setIsTransitionEnabled(true))
    return () => window.cancelAnimationFrame(frameId)
  }, [isTransitionEnabled])

  const carouselProducts = products.length > 1 ? [...products, products[0]] : products
  const currentProductIndex = activeSlideIndex === products.length ? 0 : activeSlideIndex

  return (
    <div className="overflow-hidden">
      <section className="relative flex min-h-[640px] items-end overflow-hidden bg-[#1a1a1a] px-5 pb-14 text-white sm:min-h-[720px] sm:px-8 sm:pb-20 lg:min-h-[820px] lg:px-12">
        <div className="hero-grid absolute inset-0" />
        <div className="absolute right-[-18%] top-[8%] h-[520px] w-[72%] -rotate-[18deg] rounded-[50%] border-[80px] border-white/[0.035] sm:right-[-8%] sm:h-[680px] sm:w-[55%]" />
        <div className="absolute bottom-[28%] right-[8%] h-44 w-44 rounded-full border border-white/10 sm:h-72 sm:w-72 lg:right-[12%] lg:h-96 lg:w-96" />
        <div className="relative z-10 mx-auto w-full max-w-[1440px]">
          <p className="mb-5 text-[11px] font-semibold uppercase tracking-[0.32em] text-white/60">MDRN HATS / 2026</p>
          <h1 className="max-w-[760px] text-[clamp(4.7rem,14vw,10rem)] font-black uppercase leading-[0.72] tracking-[-0.09em]">
            <span className="block">MOVE</span>
            <span className="ml-[0.55em] block text-[0.58em] normal-case tracking-[-0.06em] text-white/45">Different</span>
          </h1>
          <Link to="/catalog" className="mt-10 inline-flex items-center gap-4 border-b border-white pb-2 text-xs font-bold uppercase tracking-[0.18em]">
            Catálogo
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="size-4" aria-hidden="true">
              <path d="M5 12h14M14 7l5 5-5 5" />
            </svg>
          </Link>
        </div>
      </section>

      <section
        aria-label="Productos del catálogo"
        className="overflow-hidden"
      >
        <div className="relative min-h-[700px] overflow-hidden lg:min-h-[650px]">
          {products.length > 0 ? (
            <div
              className={`flex ${isTransitionEnabled ? 'transition-transform duration-700 ease-in-out' : 'transition-none'} motion-reduce:transition-none`}
              style={{
                width: `${carouselProducts.length * 100}%`,
                transform: `translateX(-${(activeSlideIndex * 100) / carouselProducts.length}%)`,
              }}
            >
              {carouselProducts.map((product, index) => {
                const productIndex = index === products.length ? 0 : index
                const isActive = index === activeSlideIndex
                return (
                  <article
                    key={index === products.length ? `loop-${product.id}` : product.id}
                    aria-hidden={!isActive}
                    aria-label={`${productIndex + 1} de ${products.length}: ${product.name}`}
                    aria-roledescription="diapositiva"
                    className="grid min-h-[700px] shrink-0 grid-cols-1 lg:min-h-[650px] lg:grid-cols-2"
                    style={{ width: `${100 / carouselProducts.length}%` }}
                  >
                    <ProductArtwork
                      imageUrl={product.images[0]?.url}
                      alt={product.images[0]?.altText || product.name}
                      className="collection-image min-h-[400px] lg:min-h-[650px]"
                    />
                    <div className="flex items-center bg-[#efede7] px-7 py-12 sm:px-12 lg:px-[10%]">
                      <div>
                        <p className="mb-5 text-[10px] font-bold uppercase tracking-[0.24em] text-black/40">Colección</p>
                        <h2 className="text-[clamp(3.6rem,8vw,7.5rem)] font-black uppercase leading-[0.78] tracking-[-0.08em]">
                          {product.name}
                          <span className="block text-[0.42em] font-medium tracking-[0.22em] text-black/35">Collection</span>
                        </h2>
                        <Link
                          to={`/product/${product.id}`}
                          tabIndex={isActive ? 0 : -1}
                          className="mt-10 inline-flex border-b border-black pb-2 text-xs font-bold uppercase tracking-[0.18em]"
                        >
                          Ver producto
                        </Link>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          ) : (
            <div className="grid min-h-[700px] lg:min-h-[650px] lg:grid-cols-2">
              <ProductArtwork
                imageUrl={featuredProduct?.images[0]?.url}
                alt={featuredProduct?.images[0]?.altText || featuredProduct?.name || 'Colección MDRN'}
                className="collection-image min-h-[400px] lg:min-h-[650px]"
              />
              <div className="flex items-center bg-[#efede7] px-7 py-12 sm:px-12 lg:px-[10%]">
                <div>
                  <p className="mb-5 text-[10px] font-bold uppercase tracking-[0.24em] text-black/40">Colección</p>
                  <h2 className="text-[clamp(3.6rem,8vw,7.5rem)] font-black uppercase leading-[0.78] tracking-[-0.08em]">
                    {featuredProduct?.name.toUpperCase() || 'NIGHTSTAR'}
                    <span className="block text-[0.42em] font-medium tracking-[0.22em] text-black/35">Collection</span>
                  </h2>
                  <Link to="/catalog" className="mt-10 inline-flex border-b border-black pb-2 text-xs font-bold uppercase tracking-[0.18em]">
                    Ver productos
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>

        {products.length > 1 && (
          <div className="bg-[#efede7] px-7 py-4 sm:px-12">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-black/50" aria-live="polite">
              {String(currentProductIndex + 1).padStart(2, '0')} / {String(products.length).padStart(2, '0')}
              <span className="sr-only">: {products[currentProductIndex]?.name}</span>
            </p>
          </div>
        )}
      </section>

      <section className="bg-[#f4f3ef] px-5 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="mx-auto grid max-w-[1440px] items-end gap-10 md:grid-cols-[1fr_1fr]">
          <div>
            <p className="mb-5 text-[10px] font-bold uppercase tracking-[0.24em] text-black/40">Destacado</p>
            <ProductArtwork
              imageUrl={featuredProduct?.images[0]?.url}
              alt={featuredProduct?.images[0]?.altText || featuredProduct?.name || 'Producto destacado'}
              className="min-h-[420px] sm:min-h-[560px]"
            />
          </div>
          <div className="pb-2 sm:pb-8 md:pl-8">
            {productError ? (
              <p className="text-sm text-red-800" role="alert">{productError}</p>
            ) : featuredProduct ? (
              <>
                <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-black/40">Destacado</p>
                <h3 className="mt-3 text-4xl font-black uppercase tracking-[-0.06em] sm:text-5xl">{featuredProduct.name}</h3>
                <p className="mt-5 text-xl font-bold">{currency.format(featuredProduct.basePrice)}</p>
                <p className="mt-4 max-w-md text-sm leading-6 text-black/55">{featuredProduct.description}</p>
                <Link to={`/product/${featuredProduct.id}`} className="mt-8 inline-flex bg-[#111111] px-7 py-4 text-xs font-bold uppercase tracking-[0.16em] text-white">
                  Ver producto
                </Link>
              </>
            ) : (
              <>
                <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-black/40">Nueva colección</p>
                <h3 className="mt-3 text-4xl font-black uppercase tracking-[-0.06em] sm:text-5xl">MDRN</h3>
                <p className="mt-5 text-sm text-black/55">Próximamente nuevos productos.</p>
                <Link to="/catalog" className="mt-8 inline-flex bg-[#111111] px-7 py-4 text-xs font-bold uppercase tracking-[0.16em] text-white">
                  Ver catálogo
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="relative min-h-[520px] overflow-hidden bg-[#b9b5ac] text-white sm:min-h-[620px]">
        <div className="video-grid absolute inset-0" />
        <div className="absolute inset-0 bg-black/30" />
        <div className="relative z-10 mx-auto flex min-h-[520px] max-w-[1440px] items-center px-5 sm:min-h-[620px] sm:px-8 lg:px-12">
          <div className="max-w-xl">
            <p className="mb-5 text-[10px] font-bold uppercase tracking-[0.26em] text-white/70">Video oficial</p>
            <h2 className="text-[clamp(3.5rem,8vw,7rem)] font-black uppercase leading-[0.82] tracking-[-0.08em]">Primer<br />drop</h2>
            <p className="mt-6 max-w-md text-sm leading-7 text-white/75">
              Te presentamos el video oficial de nuestro primer drop. Un proyecto que representa nuestra identidad, nuestra esencia y la visión detrás de MDRN HATS.
            </p>
            <button type="button" className="mt-8 inline-flex items-center gap-4 border-b border-white pb-2 text-xs font-bold uppercase tracking-[0.16em]">
              Ver ahora
              <span className="grid size-9 place-items-center rounded-full border border-white">
                <svg viewBox="0 0 24 24" fill="currentColor" className="ml-0.5 size-3" aria-hidden="true">
                  <path d="M8 5v14l11-7z" />
                </svg>
              </span>
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
