import { IconArrowLeft, IconLogin2 } from '@tabler/icons-react'
import { useState, type SubmitEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { homePath, login } from '../api/auth.ts'
import { Field } from '../components/Field.tsx'
import { ErrorMessage } from '../components/Messages.tsx'
import Poster, { type PosterLine } from '../components/Poster.tsx'
import {
  buttonClass,
  buttonIconClass,
  formClass,
  iconLinkClass,
  logoClass,
  titleClass,
} from '../components/styles.ts'

const welcome: PosterLine[] = [
  { text: 'BOM', height: 136, gap: 26 },
  { text: 'TE VER', height: 92, gap: 20 },
  { text: 'POR AQUI', height: 80, gap: 20 },
]

const messages = {
  invalid: 'E-mail ou senha incorretos. Após 5 erros, a conta fica bloqueada por 5 minutos.',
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
      if (typeof result === 'object') {
        navigate(homePath(result), { replace: true })
        return
      }
      setError(messages[result])
    } catch {
      setError(messages.unavailable)
    }
    setPending(false)
  }

  return (
    <main className="grid min-h-svh md:grid-cols-2">
      <title>Login | Post AI</title>
      <div className="flex flex-col items-start px-gutter pt-5 pb-10">
        <Link className={logoClass} to="/">
          Post AI
        </Link>
        <h1 className={`${titleClass} mt-auto mb-7 pt-10 text-[clamp(3rem,6vw,4.5rem)]`}>Login</h1>
        <form className={`${formClass} mb-4 w-full max-w-[26rem]`} onSubmit={handleSubmit}>
          <Field label="E-mail" name="email" type="email" autoComplete="username" required />
          <Field
            label="Senha"
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
          <button className={`${buttonClass()} w-full`} type="submit" disabled={pending}>
            <IconLogin2 className={buttonIconClass} aria-hidden="true" />
            {pending ? 'Entrando…' : 'Entrar'}
          </button>
        </form>
        <ErrorMessage>{error}</ErrorMessage>
        <Link className={`${iconLinkClass} mt-4 mb-auto`} to="/">
          <IconArrowLeft className={buttonIconClass} aria-hidden="true" />
          Voltar para a home
        </Link>
      </div>
      <div className="grid place-items-center bg-story-deep p-8 max-md:hidden">
        <div className="w-[min(70%,24rem)] -rotate-3">
          <Poster lines={welcome} color="white" />
        </div>
      </div>
    </main>
  )
}

export default Login
