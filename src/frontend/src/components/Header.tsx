import { Link } from 'react-router'
import { buttonClass, headerClass, logoClass } from './styles.ts'

const links = [
  { to: '/#home', label: 'Home' },
  { to: '/#sobre', label: 'Sobre' },
  { to: '/#contato', label: 'Contato' },
]

function Header() {
  return (
    <header className={`${headerClass} max-md:flex-wrap max-md:justify-between`}>
      <Link className={logoClass} to="/#home">
        Post AI
      </Link>
      <nav className="flex gap-7 max-md:order-1 max-md:w-full md:ml-auto" aria-label="Principal">
        {links.map(({ to, label }) => (
          <Link
            key={to}
            className="py-[0.4rem] font-semibold decoration-2 underline-offset-[0.35em] hover:underline"
            to={to}
          >
            {label}
          </Link>
        ))}
      </nav>
      <Link className={buttonClass('ink', 'small')} to="/login">
        Login
      </Link>
    </header>
  )
}

export default Header
