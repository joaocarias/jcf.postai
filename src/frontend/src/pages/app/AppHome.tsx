import { IconBrandInstagram } from '@tabler/icons-react'
import { Link } from 'react-router'
import { useArea } from '../../components/area/context.ts'
import { buttonClass, buttonIconClass, titleClass } from '../../components/styles.ts'

function AppHome() {
  const { currentUser } = useArea()

  return (
    <>
      <h1 className={`${titleClass} mb-4 text-title`}>Olá, {currentUser.name}</h1>
      <p className="mb-6 max-w-xl">
        Comece pelos perfis do Instagram para os quais você quer criar posts.
      </p>
      <Link className={buttonClass()} to="/app/instagram/perfil">
        <IconBrandInstagram className={buttonIconClass} aria-hidden="true" />
        Ver meus perfis
      </Link>
    </>
  )
}

export default AppHome
