const maxBytes = 8 * 1024 * 1024
const jpegQuality = 0.92

export const imageTypes = 'image/jpeg,image/png'

type Result = { file: File; problem?: undefined } | { file?: undefined; problem: string }

/** Deixa a imagem em JPEG, o único formato que o Instagram aceita, ou informa o problema dela. */
export async function prepareImage(original: File): Promise<Result> {
  if (!imageTypes.split(',').includes(original.type)) {
    return { problem: 'Envie uma imagem JPEG ou PNG.' }
  }
  const file = original.type === 'image/png' ? await convertToJpeg(original) : original
  if (!file) return { problem: 'Não foi possível ler esta imagem. Escolha outra.' }
  if (file.size > maxBytes) return { problem: 'A imagem precisa ter no máximo 8 MB.' }
  return { file }
}

async function convertToJpeg(png: File) {
  try {
    const bitmap = await createImageBitmap(png)
    const canvas = document.createElement('canvas')
    canvas.width = bitmap.width
    canvas.height = bitmap.height
    const context = canvas.getContext('2d')
    if (!context) return
    // JPEG não tem transparência; sem este fundo, ela ficaria preta.
    context.fillStyle = '#fff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(bitmap, 0, 0)
    bitmap.close()
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', jpegQuality),
    )
    return blob
      ? new File([blob], png.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' })
      : undefined
  } catch {
    // Arquivo corrompido ou que não é um PNG de verdade.
  }
}
