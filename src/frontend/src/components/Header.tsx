import { IconLogin2 } from '@tabler/icons-react'
import { Link } from 'react-router'
import { buttonClass, buttonIconClass, headerClass, logoClass } from './styles.ts'

const links = [
  { to: '/#home', label: 'Home' },
  { to: '/#sobre', label: 'Sobre' },
  { to: '/#recursos', label: 'Recursos' },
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
      <Link className={buttonClass('small')} to="/login">
        <IconLogin2 className={buttonIconClass} aria-hidden="true" />
        Login
      </Link>
    </header>
  )
}

export default Header
