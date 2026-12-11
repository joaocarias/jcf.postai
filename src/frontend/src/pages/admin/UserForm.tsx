import { IconCheck } from '@tabler/icons-react'
import { useEffect, useState, type SubmitEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ApiError, type FieldErrors } from '../../api/client.ts'
import { createUser, deleteUser, getUser, updateUser, type User } from '../../api/users.ts'
import { useArea } from '../../components/area/context.ts'
import DeleteAction from '../../components/DeleteAction.tsx'
import { Field, PasswordField } from '../../components/Field.tsx'
import { ErrorMessage } from '../../components/Messages.tsx'
import {
  buttonClass,
  buttonIconClass,
  formClass,
  pageTitleClass,
  secondaryButtonClass,
} from '../../components/styles.ts'

const listPath = '/admin/usuarios'

/** Cria um usuário ou, quando a rota tem id, edita o existente. */
function UserForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { currentUser, reloadCurrentUser } = useArea()
  const [user, setUser] = useState<User>()
  const [errors, setErrors] = useState<FieldErrors>({})
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  const isSelf = id === currentUser.id

  useEffect(() => {
    if (!id) return
    getUser(id)
      .then(setUser)
      .catch((reason) => setError(describeError(reason, 'Não foi possível carregar o usuário.')))
  }, [id])

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const input = {
      name: String(data.get('name')),
      email: String(data.get('email')),
      password: String(data.get('password')),
      // Campo desabilitado não entra no FormData.
      isAdmin: isSelf || data.has('isAdmin'),
      instagramEnabled: data.has('instagramEnabled'),
      pinterestEnabled: data.has('pinterestEnabled'),
    }
    setErrors({})
    setError('')
    setPending(true)

    try {
      if (id) {
        await updateUser(id, input)
        if (isSelf) await reloadCurrentUser()
      } else {
        await createUser(input)
      }
      navigate(listPath, { state: { message: id ? 'Alterações salvas.' : 'Usuário criado.' } })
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
      await deleteUser(id)
      navigate(listPath, { state: { message: 'Usuário excluído.' } })
    } catch (reason) {
      setError(describeError(reason, 'Não foi possível excluir. Tente de novo.'))
      setPending(false)
    }
  }

  return (
    <div className="max-w-xl">
      <h1 className={`${pageTitleClass} mb-6`}>{id ? 'Editar usuário' : 'Novo usuário'}</h1>

      {id && !user && !error && <p>Carregando usuário…</p>}

      {(!id || user) && (
        <form className={formClass} onSubmit={handleSubmit}>
          <Field
            label="Nome"
            name="name"
            autoComplete="off"
            maxLength={100}
            defaultValue={user?.name}
            error={errors.name}
            required
          />
          <Field
            label="E-mail"
            name="email"
            type="email"
            autoComplete="off"
            maxLength={254}
            defaultValue={user?.email}
            error={errors.email}
            required
          />
          <PasswordField
            label={id ? 'Nova senha' : 'Senha'}
            name="password"
            autoComplete="new-password"
            minLength={12}
            maxLength={128}
            hint={
              id
                ? 'Deixe em branco para manter a senha atual. Mínimo de 12 caracteres.'
                : 'Mínimo de 12 caracteres.'
            }
            error={errors.password}
            required={!id}
          />
          <div>
            <label className="flex cursor-pointer items-center gap-3 font-semibold has-disabled:cursor-not-allowed">
              <input
                className="size-5 accent-brand"
                name="isAdmin"
                type="checkbox"
                defaultChecked={user?.isAdmin}
                disabled={isSelf}
                aria-describedby="is-admin-hint"
              />
              Acesso ao admin
            </label>
            <p id="is-admin-hint" className="mt-[0.4rem]">
              {isSelf
                ? 'Você não pode remover o seu próprio acesso.'
                : 'Permite entrar nesta área e gerenciar usuários.'}
            </p>
          </div>
          <div>
            <label className="flex cursor-pointer items-center gap-3 font-semibold">
              <input
                className="size-5 accent-brand"
                name="instagramEnabled"
                type="checkbox"
                defaultChecked={user ? user.instagramEnabled : true}
              />
              Acesso ao Instagram
            </label>
            <p className="mt-[0.4rem]">Todo usuário já começa com este acesso.</p>
          </div>
          <div>
            <label className="flex cursor-pointer items-center gap-3 font-semibold">
              <input
                className="size-5 accent-brand"
                name="pinterestEnabled"
                type="checkbox"
                defaultChecked={user ? user.pinterestEnabled : false}
              />
              Acesso ao Pinterest
            </label>
            <p className="mt-[0.4rem]">Precisa ser liberado pelo admin.</p>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <button className={buttonClass()} type="submit" disabled={pending}>
              <IconCheck className={buttonIconClass} aria-hidden="true" />
              {id ? 'Salvar alterações' : 'Criar usuário'}
            </button>
            <Link className={`${secondaryButtonClass} py-3`} to={listPath}>
              Cancelar
            </Link>
          </div>
        </form>
      )}

      <ErrorMessage>{error}</ErrorMessage>

      {user && !isSelf && (
        <DeleteAction
          label="Excluir usuário"
          name={user.name}
          consequence="A conta, os perfis do Instagram, os stories e as campanhas dela são removidos e não podem ser recuperados."
          disabled={pending}
          onConfirm={handleDelete}
        />
      )}
    </div>
  )
}

function describeError(reason: unknown, fallback: string) {
  return reason instanceof ApiError && reason.status === 404
    ? 'Este usuário não existe mais.'
    : fallback
}

export default UserForm
