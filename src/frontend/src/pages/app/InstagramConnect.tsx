import { IconPlugConnected } from '@tabler/icons-react'
import { useState, type SubmitEvent } from 'react'
import { ApiError } from '../../api/client.ts'
import { connectInstagram, type Profile } from '../../api/profiles.ts'
import { Field } from '../../components/Field.tsx'
import { ErrorMessage } from '../../components/Messages.tsx'
import { buttonClass, buttonIconClass, formClass } from '../../components/styles.ts'
import TokenGuide from './TokenGuide.tsx'

/** Conecta o perfil por um token gerado no painel da Meta. */
function InstagramConnect({ profile, onConnect }: { profile: Profile; onConnect: () => void }) {
  const [tokenError, setTokenError] = useState<string>()
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const token = String(new FormData(event.currentTarget).get('accessToken'))
    setTokenError(undefined)
    setError('')
    setPending(true)
    try {
      await connectInstagram(profile.id, token)
      onConnect()
    } catch (reason) {
      const fieldError = reason instanceof ApiError ? reason.fields.accessToken : undefined
      if (fieldError) setTokenError(fieldError)
      else setError('Não foi possível conectar. Tente de novo.')
      setPending(false)
    }
  }

  return (
    <form className={formClass} onSubmit={handleSubmit}>
      <TokenGuide username={profile.username} />
      <Field
        label="Token de acesso"
        name="accessToken"
        type="password"
        autoComplete="off"
        maxLength={1000}
        hint="Não é a senha do Instagram. O token é guardado criptografado."
        error={tokenError}
        required
      />
      <button className={buttonClass()} type="submit" disabled={pending}>
        <IconPlugConnected className={buttonIconClass} aria-hidden="true" />
        {pending ? 'Conectando…' : 'Conectar conta'}
      </button>
      <ErrorMessage>{error}</ErrorMessage>
    </form>
  )
}

export default InstagramConnect
