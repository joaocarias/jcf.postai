import { useState, type SubmitEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { login } from '../api/auth.ts'
import Poster, { type PosterLine } from '../components/Poster.tsx'

const welcome: PosterLine[] = [
  { text: 'BOM', height: 136, gap: 26 },
  { text: 'TE VER', height: 92, gap: 20 },
  { text: 'POR AQUI', height: 80, gap: 20 },
]

const messages = {
  invalid: 'E-mail ou senha incorretos.',
  blocked: 'Muitas tentativas. Aguarde um minuto e tente de novo.',
  unavailable: 'Não foi possível conectar ao servidor. Tente de novo em instantes.',
}

function Login() {
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setError('')
    setPending(true)

    try {
      const result = await login(String(data.get('email')), String(data.get('password')))
      if (result === 'ok') {
        navigate('/admin', { replace: true })
        return
      }
      setError(messages[result])
    } catch {
      setError(messages.unavailable)
    }
    setPending(false)
  }

  return (
    <main className="login">
      <title>Login | Post AI</title>
      <div className="login-panel">
        <Link className="logo" to="/">
          Post AI
        </Link>
        <h1>Login</h1>
        <form className="form" onSubmit={handleSubmit}>
          <label>
            E-mail
            <input name="email" type="email" autoComplete="username" required />
          </label>
          <label>
            Senha
            <input name="password" type="password" autoComplete="current-password" required />
          </label>
          <button className="button" type="submit" disabled={pending}>
            {pending ? 'Entrando…' : 'Entrar'}
          </button>
          <p className="form-status" role="alert">
            {error}
          </p>
        </form>
        <Link className="text-link" to="/">
          Voltar para a home
        </Link>
      </div>
      <div className="login-wall">
        <Poster lines={welcome} color="pink" />
      </div>
    </main>
  )
}

export default Login
