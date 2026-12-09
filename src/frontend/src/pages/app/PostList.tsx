import { IconPhotoPlus, IconPlus } from '@tabler/icons-react'
import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { ApiError } from '../../api/client.ts'
import { createPost, listPosts, postImageUrl, type Post } from '../../api/posts.ts'
import type { NetworkId } from '../../api/profiles.ts'
import { ErrorMessage, SuccessMessage, WarningMessage } from '../../components/Messages.tsx'
import {
  buttonClass,
  buttonIconClass,
  pageTitleClass,
  secondaryButtonClass,
} from '../../components/styles.ts'
import { linkHost } from './linkHost.ts'
import { useNetwork } from './networks.ts'
import { imageTypes, prepareImage } from './postImage.ts'

/** Stories ou pins que podem ser usados nas campanhas. */
function PostList() {
  const network = useNetwork()
  const isPin = network.id === 'pinterest'
  const navigate = useNavigate()
  const message: string | undefined = useLocation().state?.message
  const fileInput = useRef<HTMLInputElement>(null)
  const [posts, setPosts] = useState<Post[]>()
  const [showArchived, setShowArchived] = useState(false)
  const [progress, setProgress] = useState('')
  const [error, setError] = useState('')
  const [warning, setWarning] = useState('')

  useEffect(() => {
    listPosts(network.id)
      .then(setPosts)
      .catch(() => setError(`Não foi possível carregar os ${network.posts}. Recarregue a página.`))
  }, [network])

  async function handleFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = [...(event.target.files ?? [])]
    event.target.value = '' // permite escolher o mesmo arquivo de novo
    const problems: string[] = []
    const warnings: string[] = []
    let createdId = ''
    setError('')
    setWarning('')
    for (const [index, file] of files.entries()) {
      setProgress(`Enviando ${index + 1} de ${files.length}…`)
      const result = await upload(network.id, file)
      if (result.problem) problems.push(`${file.name}: ${result.problem}`)
      if (result.warning) warnings.push(`${file.name}: ${result.warning}`)
      createdId = result.id ?? createdId
    }
    if (isPin && files.length === 1 && createdId) {
      // Um pin só: abre direto a página em que se coloca o link.
      navigate(`${network.libraryPath}/${createdId}`)
      return
    }
    setProgress('')
    setError(problems.join(' '))
    setWarning(warnings.join(' '))
    await listPosts(network.id).then(setPosts, () =>
      setError('Não foi possível atualizar a lista. Recarregue a página.'),
    )
  }

  const visible = posts?.filter((post) => post.isArchived === showArchived)
  const hasArchived = posts?.some((post) => post.isArchived)

  return (
    <div className="max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className={pageTitleClass}>{network.libraryTitle}</h1>
        <div className="flex flex-wrap gap-3">
          <button
            className={isPin ? `${secondaryButtonClass} py-3` : buttonClass()}
            type="button"
            disabled={progress !== ''}
            onClick={() => fileInput.current?.click()}
          >
            <IconPhotoPlus className={buttonIconClass} aria-hidden="true" />
            {progress || 'Adicionar imagens'}
          </button>
          {isPin && (
            <Link className={buttonClass()} to={`${network.libraryPath}/novo`}>
              <IconPlus className={buttonIconClass} aria-hidden="true" />
              Novo pin
            </Link>
          )}
        </div>
        <input
          ref={fileInput}
          type="file"
          accept={imageTypes}
          multiple
          hidden
          onChange={handleFiles}
        />
      </div>
      <p className="mt-2 mb-6 text-muted">
        Imagens para usar nas campanhas. {network.imageHint}
        {isPin && ' O nome do arquivo vira o título do pin. Clique na imagem para trocar o título e colocar o link.'}
      </p>

      {message && <SuccessMessage>{message}</SuccessMessage>}
      <ErrorMessage>{error}</ErrorMessage>
      <div className={warning && 'mb-6'}>
        <WarningMessage>{warning}</WarningMessage>
      </div>
      {!error && !posts && <p>Carregando {network.posts}…</p>}

      {hasArchived && (
        <label className="mb-5 flex w-fit cursor-pointer items-center gap-3">
          <input
            className="size-5 accent-brand"
            type="checkbox"
            checked={showArchived}
            onChange={(event) => setShowArchived(event.target.checked)}
          />
          Mostrar arquivados
        </label>
      )}

      {visible?.length === 0 && (
        <p>
          {showArchived
            ? `Nenhum ${network.post} arquivado.`
            : `Nenhum ${network.post} ainda. Adicione as imagens das suas campanhas.`}
        </p>
      )}
      {/* Os pins têm alturas diferentes e formam um mural; os stories são todos 9:16. */}
      <ul
        className={
          isPin
            ? 'columns-2 gap-4 sm:columns-3 lg:columns-4'
            : 'grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4'
        }
      >
        {visible?.map((post) => (
          <li key={post.id} className={isPin ? 'mb-5 break-inside-avoid' : ''}>
            <Link className="block rounded-2xl" to={`${network.libraryPath}/${post.id}`}>
              <img
                className={`w-full rounded-2xl ${isPin ? 'min-h-24 bg-fill' : 'aspect-9/16 border border-line bg-black object-contain'}`}
                src={postImageUrl(network.id, post.id)}
                alt=""
                loading={isPin ? undefined : 'lazy'}
              />
              <span className="mt-2 block truncate px-1 font-semibold">{post.name}</span>
              <span className="block truncate px-1 text-sm text-muted">
                {post.currentCampaigns.length > 0
                  ? post.currentCampaigns.join(', ')
                  : 'Fora de campanhas vigentes'}
              </span>
              {isPin && (
                <span
                  className={`block truncate px-1 text-sm ${post.link ? 'text-muted' : 'font-semibold text-danger'}`}
                >
                  {post.link ? linkHost(post.link) : 'Sem link'}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Retorna o ID criado ou o problema do envio. O nome do arquivo vira o nome do story ou o título do pin. */
async function upload(
  network: NetworkId,
  original: File,
): Promise<{ id?: string; warning?: string; problem?: string }> {
  const { file, warning, problem } = await prepareImage(original, network)
  if (!file) return { problem }
  try {
    const name = file.name.replace(/\.[^.]+$/, '').slice(0, 100) || 'Sem nome'
    return { id: await createPost(network, name, file), warning }
  } catch (reason) {
    const problem = reason instanceof ApiError ? (reason.fields.image ?? reason.detail) : undefined
    return { problem: problem ?? 'Não foi possível enviar. Tente de novo.' }
  }
}

export default PostList
