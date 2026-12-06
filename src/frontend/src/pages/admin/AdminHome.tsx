import { useArea } from '../../components/area/context.ts'
import { titleClass } from '../../components/styles.ts'

function AdminHome() {
  const { currentUser } = useArea()

  return (
    <>
      <h1 className={`${titleClass} mb-4 text-title`}>Olá, {currentUser.name}</h1>
      <p>Use o menu para administrar o Post AI.</p>
    </>
  )
}

export default AdminHome
