import { useOutletContext } from 'react-router'
import type { CurrentUser } from '../../api/auth.ts'

export type AreaContext = {
  currentUser: CurrentUser
  /** Atualiza o menu depois que a pessoa edita a própria conta. */
  reloadCurrentUser: () => Promise<void>
}

export function useArea() {
  return useOutletContext<AreaContext>()
}
