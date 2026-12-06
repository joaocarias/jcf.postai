import { titleClass } from '../../components/styles.ts'
import { useAdmin } from './context.ts'

function AdminHome() {
  const { currentUser } = useAdmin()

  return (
    <>
      <h1 className={`${titleClass} mb-4 text-title`}>Olá, {currentUser.name}</h1>
      <p>Use o menu para administrar o Post AI.</p>
    </>
  )
}

export default AdminHome
