import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { ApiError } from '../../api/client.ts'
import { finishAuthorization } from '../../api/pinterest.ts'
import { ErrorMessage } from '../../components/Messages.tsx'
import { buttonClass, pageTitleClass } from '../../components/styles.ts'

/** Página para onde o Pinterest devolve a pessoa depois de autorizar. O endereço é cadastrado no app do Pinterest. */
function PinterestCallback() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const code = searchParams.get('code')
  const state = searchParams.get('state')
  const isStarted = useRef(false)
  const [error, setError] = useState(
    code && state ? '' : 'A autorização não foi concluída no Pinterest. A conta não foi conectada.',
  )

  useEffect(() => {
    // O código só pode ser usado uma vez.
    if (!code || !state || isStarted.current) return
    isStarted.current = true
    finishAuthorization(code, state)
      .then((profileId) => navigate(`/app/pinterest/perfil/${profileId}#conexao`, { replace: true }))
      .catch((reason) =>
        setError(
          (reason instanceof ApiError && reason.detail) ||
            'Não foi possível concluir a conexão. Comece de novo pelo perfil.',
        ),
      )
  }, [code, state, navigate])

  return (
    <div className="max-w-xl">
      <h1 className={`${pageTitleClass} mb-6`}>Conexão com o Pinterest</h1>
      <ErrorMessage>{error}</ErrorMessage>
      {error ? (
        <Link className={buttonClass()} to="/app/pinterest/perfil">
          Ver meus perfis
        </Link>
      ) : (
        <p>Conectando a conta…</p>
      )}
    </div>
  )
}

export default PinterestCallback
