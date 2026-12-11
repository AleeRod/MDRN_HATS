import { AppRoutes } from './routes/AppRoutes'
import { CartProvider } from './store/cart/CartProvider'

export default function App() {
  return (
    <CartProvider>
      <AppRoutes />
    </CartProvider>
  )
}
