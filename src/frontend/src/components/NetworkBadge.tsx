import type { Icon } from '@tabler/icons-react'

const sizes = { small: 'size-6 p-1', normal: 'size-8 p-1.5' }

type Props = {
  icon: Icon
  className: string
  size?: keyof typeof sizes
}

/** Símbolo da rede em um círculo com a cor dela. */
function NetworkBadge({ icon: NetworkIcon, className, size = 'normal' }: Props) {
  return (
    <span
      className={`block flex-none rounded-full text-white ${sizes[size]} ${className}`}
      aria-hidden="true"
    >
      <NetworkIcon className="size-full" stroke={2} />
    </span>
  )
}

export default NetworkBadge
