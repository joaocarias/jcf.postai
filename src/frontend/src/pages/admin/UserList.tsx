import { IconPencil, IconPlus } from '@tabler/icons-react'
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { listUsers, type User } from '../../api/users.ts'
import { ErrorMessage, SuccessMessage } from '../../components/Messages.tsx'
import {
  buttonClass,
  buttonIconClass,
  pageTitleClass,
  secondaryButtonClass,
} from '../../components/styles.ts'

const dateFormat = new Intl.DateTimeFormat('pt-BR')

function UserList() {
  const message: string | undefined = useLocation().state?.message
  const [users, setUsers] = useState<User[]>()
  const [error, setError] = useState('')

  useEffect(() => {
    listUsers()
      .then(setUsers)
      .catch(() => setError('Não foi possível carregar os usuários. Recarregue a página.'))
  }, [])

  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className={pageTitleClass}>Usuários</h1>
        <Link className={buttonClass()} to="/admin/usuarios/novo">
          <IconPlus className={buttonIconClass} aria-hidden="true" />
          Novo usuário
        </Link>
      </div>

      {message && <SuccessMessage>{message}</SuccessMessage>}
      <ErrorMessage>{error}</ErrorMessage>
      {!error && !users && <p>Carregando usuários…</p>}

      {users && (
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-line text-sm text-muted">
              <th className="py-3 pr-4">Usuário</th>
              <th className="py-3 pr-4">Perfil</th>
              <th className="py-3 pr-4 max-sm:hidden">Redes</th>
              <th className="py-3 pr-4 max-sm:hidden">Cadastro</th>
              <th className="py-3">
                <span className="sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-b border-line">
                <td className="py-3 pr-4 wrap-anywhere">
                  <span className="block font-semibold">{user.name}</span>
                  <span className="text-muted">{user.email}</span>
                </td>
                <td className="py-3 pr-4">{user.isAdmin ? 'Admin' : 'Usuário'}</td>
                <td className="py-3 pr-4 text-muted max-sm:hidden">
                  {[user.instagramEnabled && 'Instagram', user.pinterestEnabled && 'Pinterest']
                    .filter(Boolean)
                    .join(', ') || '—'}
                </td>
                <td className="py-3 pr-4 max-sm:hidden">
                  {dateFormat.format(new Date(user.createdAt))}
                </td>
                <td className="py-3 text-right">
                  <Link
                    className={secondaryButtonClass}
                    to={`/admin/usuarios/${user.id}`}
                    aria-label={`Editar ${user.name}`}
                  >
                    <IconPencil className={buttonIconClass} aria-hidden="true" />
                    Editar
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  )
}

export default UserList
