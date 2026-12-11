import { Link } from 'react-router-dom'
import { ProductArtwork } from '../../shared/components/ProductArtwork'
import { useCart } from '../cart/cartState'

const currency = new Intl.NumberFormat('es-CR', {
  style: 'currency',
  currency: 'CRC',
  maximumFractionDigits: 0,
})

export function CartPage() {
  const { items, removeItem } = useCart()
  const subtotal = items.reduce((total, item) => total + item.unitPrice * item.quantity, 0)

  return (
    <section className="min-h-[60vh] bg-[#f4f3ef] px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
      <div className="mx-auto max-w-[1080px]">
        <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-black/40">MDRN / Compra</p>
        <h1 className="mt-3 text-4xl font-black uppercase tracking-[-0.06em] sm:text-5xl">Carrito</h1>

        {items.length === 0 ? (
          <div className="mt-10 border-y border-black/10 py-10">
            <p className="text-sm text-black/60">Tu carrito está vacío.</p>
            <Link to="/catalog" className="mt-6 inline-flex border-b border-black pb-2 text-xs font-bold uppercase tracking-[0.16em]">
              Explorar catálogo
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_320px]">
            <div className="divide-y divide-black/10 border-y border-black/10">
              {items.map((item) => (
                <article key={item.id} className="flex gap-4 py-5 sm:gap-6">
                  <ProductArtwork
                    imageUrl={item.imageUrl}
                    alt={item.name}
                    className="aspect-square w-24 shrink-0 sm:w-32"
                  />
                  <div className="flex min-w-0 flex-1 flex-col justify-center">
                    <Link to={`/product/${item.productId}`} className="text-sm font-bold uppercase tracking-wide hover:underline">
                      {item.name}
                    </Link>
                    <p className="mt-2 text-sm normal-case text-black/65">{item.color} / {item.size}</p>
                    <p className="mt-2 text-xs text-black/50">Cantidad: {item.quantity}</p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end justify-center gap-3">
                    <p className="text-sm font-semibold">{currency.format(item.unitPrice * item.quantity)}</p>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="text-xs text-black/50 underline underline-offset-4 hover:text-black"
                    >
                      Quitar
                    </button>
                  </div>
                </article>
              ))}
            </div>

            <aside className="self-start border-t border-black/10 pt-5 lg:border-t-0 lg:pt-0">
              <div className="flex items-center justify-between text-sm font-semibold">
                <span>Subtotal</span>
                <span>{currency.format(subtotal)}</span>
              </div>
              <p className="mt-3 text-xs leading-5 text-black/50">El envío se define al continuar con la compra.</p>
              <Link to="/catalog" className="mt-8 inline-flex border-b border-black pb-2 text-xs font-bold uppercase tracking-[0.16em]">
                Seguir comprando
              </Link>
            </aside>
          </div>
        )}
      </div>
    </section>
  )
}
