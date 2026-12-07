/** Site de um link, como "loja.com.br"; vazio se o endereço estiver incompleto. */
export function linkHost(link: string) {
  return URL.canParse(link) ? new URL(link).hostname.replace(/^www\./, '') : ''
}
