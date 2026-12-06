import { useArea } from '../../components/area/context.ts'
import { pageTitleClass } from '../../components/styles.ts'

function AdminHome() {
  const { currentUser } = useArea()

  return (
    <>
      <h1 className={`${pageTitleClass} mb-4`}>Olá, {currentUser.name}</h1>
      <p>Use o menu para administrar o Post AI.</p>
    </>
  )
}

export default AdminHome
