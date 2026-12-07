import { IconPhoto } from '@tabler/icons-react'
import Avatar from '../../components/Avatar.tsx'

/** Mostra a imagem como ela aparece para quem abre o story. */
function StoryPreview({ username, imageUrl }: { username?: string; imageUrl?: string }) {
  return (
    <div className="relative aspect-9/16 w-full max-w-72 overflow-hidden rounded-2xl border border-line bg-black text-white">
      {imageUrl ? (
        <img className="size-full object-contain" src={imageUrl} alt="Prévia do story" />
      ) : (
        <div className="grid size-full place-content-center justify-items-center gap-3 p-6 text-center">
          <IconPhoto className="size-12" stroke={1.25} aria-hidden="true" />
          <p>A prévia do story aparece aqui</p>
        </div>
      )}
      <div className="absolute inset-x-0 top-0 bg-linear-to-b from-black/60 to-transparent px-3 pt-3 pb-8">
        <div className="h-0.5 rounded-full bg-white/40" aria-hidden="true">
          <div className="h-full w-1/3 rounded-full bg-white" />
        </div>
        {username && (
          <p className="mt-3 flex items-center gap-2 text-sm font-semibold">
            <Avatar username={username} network="instagram" isConnected size="small" />
            <span className="truncate">{username}</span>
          </p>
        )}
      </div>
    </div>
  )
}

export default StoryPreview
