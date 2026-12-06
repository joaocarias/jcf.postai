import { useEffect, useRef, useState, type SubmitEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import {
  ApiError,
  createUser,
  deleteUser,
  getUser,
  updateUser,
  type FieldErrors,
  type User,
} from '../../api/users.ts'
import { Field } from '../../components/Field.tsx'
import { buttonClass, formClass, textLinkClass, titleClass } from '../../components/styles.ts'
import { useAdmin } from './context.ts'

const listPath = '/admin/usuarios'

/** Cria um usuário ou, quando a rota tem id, edita o existente. */
function UserForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { currentUser, reloadCurrentUser } = useAdmin()
  const deleteDialog = useRef<HTMLDialogElement>(null)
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
      deleteDialog.current?.close()
    }
  }

  return (
    <div className="max-w-xl">
      <h1 className={`${titleClass} mb-8 text-title`}>{id ? 'Editar usuário' : 'Novo usuário'}</h1>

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
          <Field
            label={id ? 'Nova senha' : 'Senha'}
            name="password"
            type="password"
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
          <div className="mt-2 flex flex-wrap items-center gap-x-7 gap-y-4">
            <button className={buttonClass()} type="submit" disabled={pending}>
              {id ? 'Salvar alterações' : 'Criar usuário'}
            </button>
            <Link className={textLinkClass} to={listPath}>
              Cancelar
            </Link>
          </div>
        </form>
      )}

      <p className="mt-5 font-semibold text-brand" role="alert">
        {error}
      </p>

      {user && !isSelf && (
        <div className="mt-8 border-t-2 border-black pt-6">
          <button
            className="cursor-pointer font-semibold text-brand underline underline-offset-4"
            type="button"
            onClick={() => deleteDialog.current?.showModal()}
          >
            Excluir usuário
          </button>
          <dialog
            ref={deleteDialog}
            className="m-auto w-[min(28rem,calc(100%-2.5rem))] border-2 border-black bg-white p-6 text-black backdrop:bg-black/60"
            aria-labelledby="delete-title"
          >
            <h2 id="delete-title" className="text-xl font-extrabold wrap-anywhere">
              Excluir {user.name}?
            </h2>
            <p className="mt-2">A conta perde o acesso e não pode ser recuperada.</p>
            <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-4">
              <button
                className={buttonClass()}
                type="button"
                disabled={pending}
                onClick={handleDelete}
              >
                Excluir usuário
              </button>
              <button
                className={`${textLinkClass} cursor-pointer`}
                type="button"
                onClick={() => deleteDialog.current?.close()}
              >
                Cancelar
              </button>
            </div>
          </dialog>
        </div>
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
