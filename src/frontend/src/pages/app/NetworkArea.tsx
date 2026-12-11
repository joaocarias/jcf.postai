import { Navigate, Outlet } from 'react-router'
import { hasNetworkAccess } from '../../api/auth.ts'
import { useArea } from '../../components/area/context.ts'
import { NetworkContext, type Network } from './networks.ts'

/** Páginas de uma rede, com a cor de destaque dela (index.css). Sem permissão, volta para a home. */
function NetworkArea({ network }: { network: Network }) {
  const { currentUser } = useArea()
  if (!hasNetworkAccess(currentUser, network.id)) {
    return <Navigate to="/app" replace />
  }

  return (
    <NetworkContext value={network}>
      <div data-network={network.id}>
        <Outlet />
      </div>
    </NetworkContext>
  )
}

export default NetworkArea
