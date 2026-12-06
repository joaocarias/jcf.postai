import { useOutletContext } from 'react-router'
import type { CurrentUser } from '../../api/auth.ts'

export type AdminContext = {
  currentUser: CurrentUser
  /** Atualiza o menu depois que a pessoa edita a própria conta. */
  reloadCurrentUser: () => Promise<void>
}

export function useAdmin() {
  return useOutletContext<AdminContext>()
}
