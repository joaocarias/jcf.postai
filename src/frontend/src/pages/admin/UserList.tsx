import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { listUsers, type User } from '../../api/users.ts'
import { buttonClass, textLinkClass, titleClass } from '../../components/styles.ts'

const dateFormat = new Intl.DateTimeFormat('pt-BR')

function UserList() {
  const location = useLocation()
  const message: string | undefined = location.state?.message
  const [users, setUsers] = useState<User[]>()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    listUsers()
      .then(setUsers)
      .catch(() => setFailed(true))
  }, [])

  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className={`${titleClass} text-title`}>Usuários</h1>
        <Link className={buttonClass()} to="/admin/usuarios/novo">
          Novo usuário
        </Link>
      </div>

      {message && (
        <p className="mb-6 border-2 border-black px-4 py-3 font-semibold" role="status">
          {message}
        </p>
      )}
      {failed && (
        <p className="font-semibold text-brand" role="alert">
          Não foi possível carregar os usuários. Recarregue a página.
        </p>
      )}
      {!failed && !users && <p>Carregando usuários…</p>}

      {users && (
        <table className="w-full text-left">
          <thead>
            <tr className="border-b-2 border-black">
              <th className="py-3 pr-4">Usuário</th>
              <th className="py-3 pr-4">Perfil</th>
              <th className="py-3 pr-4 max-sm:hidden">Cadastro</th>
              <th className="py-3">
                <span className="sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-b border-black/20 align-top">
                <td className="py-3 pr-4 wrap-anywhere">
                  <span className="block font-semibold">{user.name}</span>
                  {user.email}
                </td>
                <td className="py-3 pr-4">{user.isAdmin ? 'Admin' : 'Usuário'}</td>
                <td className="py-3 pr-4 max-sm:hidden">
                  {dateFormat.format(new Date(user.createdAt))}
                </td>
                <td className="py-3 text-right">
                  <Link
                    className={textLinkClass}
                    to={`/admin/usuarios/${user.id}`}
                    aria-label={`Editar ${user.name}`}
                  >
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
