import { useEffect, useState, type ChangeEvent } from 'react'
import { prepareStoryImage } from './storyImage.ts'

/** Imagem escolhida em um campo de arquivo, pronta para enviar e com endereço para a prévia. */
export function useStoryImage() {
  const [image, setImage] = useState<{ file: File; url: string }>()
  const [imageError, setImageError] = useState<string>()
  const [isPreparing, setIsPreparing] = useState(false)

  // Libera a prévia anterior ao trocar de imagem ou sair da página.
  useEffect(() => () => void (image && URL.revokeObjectURL(image.url)), [image])

  async function chooseImage(event: ChangeEvent<HTMLInputElement>) {
    const original = event.target.files?.[0]
    setImage(undefined)
    setImageError(undefined)
    if (!original) return
    setIsPreparing(true)
    const { file, problem } = await prepareStoryImage(original)
    setImageError(problem)
    setImage(file && { file, url: URL.createObjectURL(file) })
    setIsPreparing(false)
  }

  return { image, imageError, isPreparing, chooseImage, setImageError, clearImage: () => setImage(undefined) }
}
