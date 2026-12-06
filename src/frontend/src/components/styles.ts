/** Classes compartilhadas por elementos diferentes, como <Link> e <button>. */

const buttonBase =
  'inline-block cursor-pointer font-bold leading-[1.2] disabled:cursor-wait disabled:opacity-65'

const buttonColors = {
  ink: 'bg-ink text-white hover:bg-ink-dark focus-visible:outline-ink',
  yellow: 'bg-wall text-ink hover:bg-wall-light focus-visible:outline-white',
}

const buttonSizes = {
  normal: 'px-[1.4rem] py-[0.85rem]',
  small: 'px-[1.1rem] py-[0.6rem]',
}

export function buttonClass(
  color: keyof typeof buttonColors = 'ink',
  size: keyof typeof buttonSizes = 'normal',
) {
  return `${buttonBase} ${buttonColors[color]} ${buttonSizes[size]}`
}

export const textLinkClass = 'font-semibold underline underline-offset-[0.25em]'

export const logoClass = 'text-[1.75rem] font-black leading-[0.95] font-stretch-75%'

export const titleClass = 'font-black leading-[0.95] text-balance font-stretch-75%'

export const headerClass =
  'flex items-center gap-x-8 gap-y-4 bg-wall px-gutter py-[0.9rem] md:sticky md:top-0 md:z-10'

export const formClass = 'grid justify-items-start gap-5'

export const formStatusClass = 'min-h-[1.55em] font-semibold'
