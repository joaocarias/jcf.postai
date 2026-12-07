import { IconPhoto } from '@tabler/icons-react'
import Avatar from '../../components/Avatar.tsx'

type Props = {
  imageUrl?: string
  title: string
  description: string
  link: string
  username?: string
  boardName?: string
}

/** Mostra o pin como ele aparece quando alguém o abre. */
function PinPreview({ imageUrl, title, description, link, username, boardName }: Props) {
  const host = URL.canParse(link) ? new URL(link).hostname.replace(/^www\./, '') : ''

  return (
    <div className="w-full max-w-72 overflow-hidden rounded-4xl border border-line bg-page wrap-anywhere">
      {imageUrl ? (
        <img className="w-full" src={imageUrl} alt="Prévia do pin" />
      ) : (
        <div className="grid aspect-2/3 place-content-center justify-items-center gap-3 bg-fill p-6 text-center">
          <IconPhoto className="size-12" stroke={1.25} aria-hidden="true" />
          <p>A prévia do pin aparece aqui</p>
        </div>
      )}
      <div className="space-y-2 p-5">
        {host && <p className="text-sm underline underline-offset-4">{host}</p>}
        <p className="text-xl leading-tight font-bold">{title || 'Pin sem título'}</p>
        {description && <p className="line-clamp-4 whitespace-pre-line">{description}</p>}
        {username && (
          <p className="flex items-center gap-2 pt-1 text-sm">
            <Avatar username={username} network="pinterest" isConnected size="small" />
            <span className="min-w-0">
              <strong className="block font-semibold">{username}</strong>
              {boardName}
            </span>
          </p>
        )}
      </div>
    </div>
  )
}

export default PinPreview
