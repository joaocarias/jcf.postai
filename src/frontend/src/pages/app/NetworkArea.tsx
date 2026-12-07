import { Outlet } from 'react-router'
import { NetworkContext, type Network } from './networks.ts'

/** Páginas de uma rede, com a cor de destaque dela (index.css). */
function NetworkArea({ network }: { network: Network }) {
  return (
    <NetworkContext value={network}>
      <div data-network={network.id}>
        <Outlet />
      </div>
    </NetworkContext>
  )
}

export default NetworkArea
