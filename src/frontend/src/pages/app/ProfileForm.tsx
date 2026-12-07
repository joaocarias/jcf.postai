import { IconCheck } from '@tabler/icons-react'
import { useEffect, useState, type SubmitEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ApiError, type FieldErrors } from '../../api/client.ts'
import {
  createProfile,
  deleteProfile,
  getProfile,
  updateProfile,
  type Profile,
} from '../../api/profiles.ts'
import Avatar from '../../components/Avatar.tsx'
import DeleteAction from '../../components/DeleteAction.tsx'
import { Field, TextAreaField } from '../../components/Field.tsx'
import { ErrorMessage } from '../../components/Messages.tsx'
import {
  buttonClass,
  buttonIconClass,
  formClass,
  pageTitleClass,
  secondaryButtonClass,
} from '../../components/styles.ts'
import ConnectionSection from './ConnectionSection.tsx'
import { useNetwork } from './networks.ts'

/** Cria um perfil ou, quando a rota tem id, edita o existente. */
function ProfileForm() {
  const network = useNetwork()
  const listPath = `${network.path}/perfil`
  const { id } = useParams()
  const navigate = useNavigate()
  const [profile, setProfile] = useState<Profile>()
  const [errors, setErrors] = useState<FieldErrors>({})
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  useEffect(() => {
    if (!id) return
    getProfile(network.id, id)
      .then(setProfile)
      .catch((reason) => setError(describeError(reason, 'Não foi possível carregar o perfil.')))
  }, [network.id, id])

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
      if (id) await updateProfile(network.id, id, input)
      else await createProfile(network.id, input)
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
      await deleteProfile(network.id, id)
      navigate(listPath, { state: { message: 'Perfil excluído.' } })
    } catch (reason) {
      setError(describeError(reason, 'Não foi possível excluir. Tente de novo.'))
      setPending(false)
    }
  }

  return (
    <div className="max-w-xl">
      <h1 className={`${pageTitleClass} mb-6`}>{id ? 'Editar perfil' : 'Novo perfil'}</h1>

      {id && !profile && !error && <p>Carregando perfil…</p>}

      {profile && (
        <div className="mb-6 flex items-center gap-4 rounded-xl bg-surface p-4">
          <Avatar
            username={profile.username}
            network={network.id}
            isConnected={profile.isConnected}
          />
          <div className="min-w-0 wrap-anywhere">
            <p className="font-semibold">{profile.username}</p>
            <p className="text-muted">{profile.name}</p>
          </div>
        </div>
      )}

      {(!id || profile) && (
        <form className={formClass} onSubmit={handleSubmit}>
          <Field
            label={`Usuário do ${network.name}`}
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
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <button className={buttonClass()} type="submit" disabled={pending}>
              <IconCheck className={buttonIconClass} aria-hidden="true" />
              {id ? 'Salvar alterações' : 'Criar perfil'}
            </button>
            <Link className={`${secondaryButtonClass} py-3`} to={listPath}>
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
          consequence={`O cadastro, as campanhas e o histórico de envios deste perfil são removidos do Post AI e não podem ser recuperados. Nada muda no ${network.name}.`}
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
