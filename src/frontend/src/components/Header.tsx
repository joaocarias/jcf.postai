import { Link } from 'react-router'

function Header() {
  return (
    <header className="header">
      <Link className="logo" to="/#home">
        Post AI
      </Link>
      <nav className="nav" aria-label="Principal">
        <Link to="/#home">Home</Link>
        <Link to="/#sobre">Sobre</Link>
        <Link to="/#contato">Contato</Link>
      </nav>
      <Link className="button button-small" to="/login">
        Login
      </Link>
    </header>
  )
}

export default Header
