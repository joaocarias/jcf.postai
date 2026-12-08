import type { NetworkId } from '../../api/profiles.ts'

const maxBytes = 8 * 1024 * 1024
const jpegQuality = 0.92
const storyWidth = 1080
const storyHeight = 1920
/** Diferença de proporção que dá para cortar sem ninguém notar; evita faixas de poucos pixels. */
const unnoticeableCrop = 0.01
/** Ampliar mais do que isto deixa a imagem visivelmente borrada. */
const maxEnlargement = 1.25

export const imageTypes = 'image/jpeg,image/png'

type Result =
  | { file: File; warning?: string; problem?: undefined }
  | { file?: undefined; warning?: undefined; problem: string }

/** Deixa a imagem em JPEG e, se for um story, em 1080 × 1920; ou informa o problema dela. */
export async function prepareImage(original: File, network: NetworkId): Promise<Result> {
  if (!imageTypes.split(',').includes(original.type)) {
    return { problem: 'Envie uma imagem JPEG ou PNG.' }
  }
  let result: { file: File; warning?: string }
  try {
    if (network === 'instagram') result = await toStory(original)
    else result = { file: original.type === 'image/png' ? await toJpeg(original) : original }
  } catch {
    // Arquivo corrompido ou de um tipo diferente do que a extensão diz.
    return { problem: 'Não foi possível ler esta imagem. Escolha outra.' }
  }
  if (result.file.size > maxBytes) return { problem: 'A imagem precisa ter no máximo 8 MB.' }
  return result
}

async function toJpeg(png: File) {
  const bitmap = await createImageBitmap(png)
  const context = createContext(bitmap.width, bitmap.height)
  context.drawImage(bitmap, 0, 0)
  bitmap.close()
  return saveJpeg(context.canvas, png.name)
}

/** Centraliza a imagem inteira em 1080 × 1920 e preenche as sobras com ela mesma desfocada. */
async function toStory(original: File) {
  const bitmap = await createImageBitmap(original)
  const { width, height } = bitmap
  if (original.type === 'image/jpeg' && width === storyWidth && height === storyHeight) {
    bitmap.close()
    return { file: original } // já está pronta; salvar de novo só perderia qualidade
  }

  const contain = Math.min(storyWidth / width, storyHeight / height)
  const cover = Math.max(storyWidth / width, storyHeight / height)
  const fillsStory = cover / contain - 1 <= unnoticeableCrop

  const context = createContext(storyWidth, storyHeight)
  if (!fillsStory) drawBlurred(context, bitmap, cover)
  drawCentered(context, bitmap, fillsStory ? cover : contain)
  bitmap.close()
  return {
    file: await saveJpeg(context.canvas, original.name),
    warning:
      contain > maxEnlargement
        ? `A imagem é pequena (${width} × ${height}) e pode ficar borrada no story. Se tiver a arte original, use-a.`
        : undefined,
  }
}

/** Desfoca reduzindo a imagem e ampliando aos poucos, porque o Safari não tem o filtro de desfoque do canvas. */
function drawBlurred(context: CanvasRenderingContext2D, bitmap: ImageBitmap, cover: number) {
  let step = createContext(storyWidth / 60, storyHeight / 60)
  drawCentered(step, bitmap, cover / 60)
  while (step.canvas.width * 2 < storyWidth) {
    const larger = createContext(step.canvas.width * 2, step.canvas.height * 2)
    larger.drawImage(step.canvas, 0, 0, larger.canvas.width, larger.canvas.height)
    step = larger
  }
  context.drawImage(step.canvas, 0, 0, storyWidth, storyHeight)
  // Escurece o fundo para a imagem se destacar dele.
  context.fillStyle = 'rgb(0 0 0 / 0.25)'
  context.fillRect(0, 0, storyWidth, storyHeight)
}

function drawCentered(context: CanvasRenderingContext2D, bitmap: ImageBitmap, scale: number) {
  const width = Math.round(bitmap.width * scale)
  const height = Math.round(bitmap.height * scale)
  const x = Math.round((context.canvas.width - width) / 2)
  const y = Math.round((context.canvas.height - height) / 2)
  context.fillStyle = '#fff' // sob as partes transparentes
  context.fillRect(x, y, width, height)
  context.drawImage(bitmap, x, y, width, height)
}

/** Canvas com fundo branco: JPEG não tem transparência, e sem o fundo ela ficaria preta. */
function createContext(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas indisponível')
  context.imageSmoothingQuality = 'high'
  context.fillStyle = '#fff'
  context.fillRect(0, 0, width, height)
  return context
}

async function saveJpeg(canvas: HTMLCanvasElement, originalName: string) {
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', jpegQuality),
  )
  if (!blob) throw new Error('Não foi possível gerar o JPEG')
  return new File([blob], originalName.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' })
}
