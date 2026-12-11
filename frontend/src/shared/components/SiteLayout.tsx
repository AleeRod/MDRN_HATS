import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useCart } from '../../store/cart/cartState'

export function SiteLayout() {
  const { pathname } = useLocation()
  const { items } = useCart()
  const isAdmin = pathname.startsWith('/admin')
  const isHome = pathname === '/'
  const cartCount = items.reduce((total, item) => total + item.quantity, 0)

  return (
    <div className="min-h-screen bg-[#f4f3ef] text-[#111111]">
      <header className={`inset-x-0 top-0 z-50 text-white ${isHome ? 'absolute' : 'relative bg-[#111111]'}`}>
        <nav className="mx-auto flex max-w-[1440px] items-center justify-between px-5 py-5 sm:px-8 lg:px-12">
          <Link className="text-[20px] font-black leading-none tracking-[-0.08em] sm:text-[24px]" to={isAdmin ? '/admin' : '/'}>
            {isAdmin ? 'MDRN / ADMIN' : 'MDRN'}
          </Link>
          {isAdmin ? (
            <div className="flex items-center gap-5 text-xs font-semibold uppercase tracking-[0.16em]">
              <NavLink to="/admin/products" className="transition-opacity hover:opacity-60">Productos</NavLink>
              <Link to="/" className="transition-opacity hover:opacity-60">Ver tienda</Link>
            </div>
          ) : (
            <>
              <div className="hidden items-center gap-8 text-xs font-semibold uppercase tracking-[0.16em] md:flex">
                <NavLink to="/catalog" className="transition-opacity hover:opacity-60">Catálogo</NavLink>
                <button type="button" className="transition-opacity hover:opacity-60">Buscar</button>
                <Link to="/cart" className="flex items-center gap-2 transition-opacity hover:opacity-60">
                  Carrito
                  <span className="flex size-5 items-center justify-center rounded-full border border-current text-[9px]">{cartCount}</span>
                </Link>
              </div>
              <Link
                to="/cart"
                aria-label={cartCount > 0 ? `Abrir carrito, ${cartCount} productos` : 'Abrir carrito'}
                className="flex size-9 items-center justify-center md:hidden"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="size-5" aria-hidden="true">
                  <path d="M3 4h2l2.1 10.1a2 2 0 0 0 2 1.6h7.8a2 2 0 0 0 2-1.6L20.5 7H6" />
                  <circle cx="10" cy="20" r="1" />
                  <circle cx="18" cy="20" r="1" />
                </svg>
              </Link>
            </>
          )}
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
      {!isAdmin && <footer className="bg-[#111111] px-5 py-12 text-white sm:px-8 lg:px-12">
        <div className="mx-auto grid max-w-[1440px] gap-10 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
          <div>
            <Link className="text-3xl font-black leading-none tracking-[-0.08em]" to="/">MDRN</Link>
            <p className="mt-5 max-w-xs text-xs leading-5 text-white/50">Gorras con identidad, diseñadas para ir a otro nivel.</p>
          </div>
          <div>
            <p className="mb-4 text-[10px] font-bold uppercase tracking-[0.18em] text-white/40">Shop</p>
            <div className="flex flex-col gap-3 text-sm">
              <Link to="/catalog">Catálogo</Link>
              <button type="button" className="text-left">Buscar</button>
            </div>
          </div>
          <div>
            <p className="mb-4 text-[10px] font-bold uppercase tracking-[0.18em] text-white/40">Brand</p>
            <Link className="text-sm" to="/">Nosotros</Link>
          </div>
          <div>
            <p className="mb-4 text-[10px] font-bold uppercase tracking-[0.18em] text-white/40">Connect</p>
            <div className="flex flex-col gap-3 text-sm">
              <a href="https://instagram.com" target="_blank" rel="noreferrer">Instagram</a>
              <a href="https://wa.me/" target="_blank" rel="noreferrer">WhatsApp</a>
            </div>
          </div>
        </div>
        <div className="mx-auto mt-12 flex max-w-[1440px] flex-col gap-3 border-t border-white/10 pt-5 text-[11px] text-white/40 sm:flex-row sm:justify-between">
          <span>© 2026 MDRN</span>
          <button type="button">Términos y políticas</button>
        </div>
      </footer>}
    </div>
  )
}
