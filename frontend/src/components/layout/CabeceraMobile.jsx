import { Link } from 'react-router-dom'
import Logo from '../ui/Logo.jsx'

// Encabezado de las pantallas principales en mobile.
export default function CabeceraMobile() {
  return (
    <header className="sticky top-0 z-20 flex h-20 items-center justify-center border-b border-borde/40 bg-superficie lg:hidden">
      <Link
        to="/inicio"
        aria-label="TRAMA · Inicio"
        className="block w-28 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primario"
      >
        <Logo />
      </Link>
    </header>
  )
}