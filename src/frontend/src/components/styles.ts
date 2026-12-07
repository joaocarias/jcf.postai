/** Classes compartilhadas por elementos diferentes, como <Link> e <button>. */

const buttonBase =
  'inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-brand font-semibold leading-[1.2] text-white hover:bg-brand-dark disabled:cursor-wait disabled:opacity-65'

/** O contorno de foco precisa contrastar com o fundo em que o botão está. */
const buttonSurfaces = {
  light: 'focus-visible:outline-ink',
  dark: 'focus-visible:outline-white',
}

const buttonSizes = {
  normal: 'px-5 py-3',
  small: 'px-4 py-2.5',
}

export function buttonClass(
  size: keyof typeof buttonSizes = 'normal',
  surface: keyof typeof buttonSurfaces = 'light',
) {
  return `${buttonBase} ${buttonSizes[size]} ${buttonSurfaces[surface]}`
}

export const secondaryButtonClass =
  'inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-fill px-4 py-2 font-semibold hover:bg-fill-strong disabled:cursor-wait disabled:opacity-65'

export const buttonIconClass = 'size-5 flex-none'

export const iconLinkClass =
  'inline-flex items-center gap-1.5 font-semibold underline underline-offset-[0.25em]'

export const textLinkClass = 'font-semibold underline underline-offset-[0.25em]'

export const logoClass =
  'bg-logo bg-clip-text text-[1.75rem] font-black leading-[1.1] text-transparent font-stretch-75%'

/** Título das páginas com menu. */
export const pageTitleClass = 'text-2xl font-bold leading-tight wrap-anywhere'

/** Título das páginas públicas. */
export const titleClass = 'font-black leading-[0.95] text-balance font-stretch-75%'

export const headerClass =
  'flex items-center gap-x-8 gap-y-4 border-b border-line bg-white px-gutter py-[0.9rem] md:sticky md:top-0 md:z-10'

export const formClass = 'grid justify-items-start gap-5'

export const formStatusClass = 'min-h-[1.55em] font-semibold'
