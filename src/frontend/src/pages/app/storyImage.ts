const maxBytes = 8 * 1024 * 1024

export const storyImageHint = 'JPEG de até 8 MB. O formato ideal é vertical, 1080 × 1920.'

/** Retorna o problema da imagem, se houver. */
export function validateStoryImage(file: File) {
  if (file.type !== 'image/jpeg') return 'Envie uma imagem JPEG.'
  if (file.size > maxBytes) return 'A imagem precisa ter no máximo 8 MB.'
}
