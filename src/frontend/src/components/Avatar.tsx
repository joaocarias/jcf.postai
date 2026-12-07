import type { NetworkId } from '../api/profiles.ts'

type Props = {
  username: string
  network: NetworkId
  /** O anel colorido, como o de um story novo, indica que a conta pode publicar. */
  isConnected: boolean
  size?: keyof typeof sizes
}

const sizes = {
  small: { ring: 'size-9 p-0.5', inner: 'border text-sm' },
  normal: { ring: 'size-14 p-[2.5px]', inner: 'border-2 text-xl' },
  large: { ring: 'size-20 p-[3px]', inner: 'border-3 text-3xl' },
}

const rings: Record<NetworkId, string> = { instagram: 'bg-story', pinterest: 'bg-pin' }

function Avatar({ username, network, isConnected, size = 'normal' }: Props) {
  return (
    <span
      className={`block flex-none rounded-full ${isConnected ? rings[network] : 'bg-line'} ${sizes[size].ring}`}
      aria-hidden="true"
    >
      <span
        className={`grid size-full place-items-center rounded-full border-page bg-surface font-bold text-ink uppercase ${sizes[size].inner}`}
      >
        {username.replace(/[^a-z0-9]/gi, '').charAt(0) || '@'}
      </span>
    </span>
  )
}

export default Avatar
