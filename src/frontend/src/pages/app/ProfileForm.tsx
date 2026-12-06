import { IconCheck } from '@tabler/icons-react'
import { useEffect, useState, type SubmitEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ApiError, type FieldErrors } from '../../api/client.ts'
import {
  createProfile,
  deleteProfile,
  getProfile,
  updateProfile,
  type InstagramProfile,
} from '../../api/instagramProfiles.ts'
import DeleteAction from '../../components/DeleteAction.tsx'
import { Field, TextAreaField } from '../../components/Field.tsx'
import { ErrorMessage } from '../../components/Messages.tsx'
import {
  buttonClass,
  buttonIconClass,
  formClass,
  textLinkClass,
  titleClass,
} from '../../components/styles.ts'
import ConnectionSection from './ConnectionSection.tsx'

const listPath = '/app/instagram/perfil'

/** Cria um perfil ou, quando a rota tem id, edita o existente. */
function ProfileForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [profile, setProfile] = useState<InstagramProfile>()
  const [errors, setErrors] = useState<FieldErrors>({})
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  useEffect(() => {
    if (!id) return
    getProfile(id)
      .then(setProfile)
      .catch((reason) => setError(describeError(reason, 'Não foi possível carregar o perfil.')))
  }, [id])

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const input = {
      username: String(data.get('username')),
      name: String(data.get('name')),
      description: String(data.get('description')),
    }
    setErrors({})
    setError('')
    setPending(true)

    try {
      if (id) await updateProfile(id, input)
      else await createProfile(input)
      navigate(listPath, { state: { message: id ? 'Alterações salvas.' : 'Perfil criado.' } })
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 400) {
        setErrors(reason.fields)
        setError('Corrija os campos indicados.')
      } else {
        setError(describeError(reason, 'Não foi possível salvar. Tente de novo.'))
      }
      setPending(false)
    }
  }

  async function handleDelete() {
    if (!id) return
    setError('')
    setPending(true)
    try {
      await deleteProfile(id)
      navigate(listPath, { state: { message: 'Perfil excluído.' } })
    } catch (reason) {
      setError(describeError(reason, 'Não foi possível excluir. Tente de novo.'))
      setPending(false)
    }
  }

  return (
    <div className="max-w-xl">
      <h1 className={`${titleClass} mb-8 text-title`}>{id ? 'Editar perfil' : 'Novo perfil'}</h1>

      {id && !profile && !error && <p>Carregando perfil…</p>}

      {(!id || profile) && (
        <form className={formClass} onSubmit={handleSubmit}>
          <Field
            label="Usuário do Instagram"
            name="username"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={31}
            placeholder="@seunegocio"
            defaultValue={profile && `@${profile.username}`}
            error={errors.username}
            required
          />
          <Field
            label="Nome"
            name="name"
            autoComplete="off"
            maxLength={100}
            hint="Como o negócio ou a pessoa é conhecida."
            defaultValue={profile?.name}
            error={errors.name}
            required
          />
          <TextAreaField
            label="Descrição (opcional)"
            name="description"
            rows={5}
            maxLength={1000}
            hint="O que o perfil divulga e para quem."
            defaultValue={profile?.description}
            error={errors.description}
          />
          <div className="mt-2 flex flex-wrap items-center gap-x-7 gap-y-4">
            <button className={buttonClass()} type="submit" disabled={pending}>
              <IconCheck className={buttonIconClass} aria-hidden="true" />
              {id ? 'Salvar alterações' : 'Criar perfil'}
            </button>
            <Link className={textLinkClass} to={listPath}>
              Cancelar
            </Link>
          </div>
        </form>
      )}

      <ErrorMessage>{error}</ErrorMessage>

      {profile && (
        <ConnectionSection
          profile={profile}
          onChange={(isConnected) => setProfile({ ...profile, isConnected })}
        />
      )}

      {profile && (
        <DeleteAction
          label="Excluir perfil"
          name={`@${profile.username}`}
          consequence="O cadastro é removido do Post AI e não pode ser recuperado. Nada muda no Instagram."
          disabled={pending}
          onConfirm={handleDelete}
        />
      )}
    </div>
  )
}

function describeError(reason: unknown, fallback: string) {
  return reason instanceof ApiError && reason.status === 404
    ? 'Este perfil não existe mais.'
    : fallback
}

export default ProfileForm
