export type PosterLine = {
  text: string
  /** Altura das maiúsculas, em unidades do cartaz (300 x 400). */
  height: number
  /** Espaço acima da linha; precisa ser maior quando há acento. */
  gap: number
}

export type PosterColor = 'red' | 'black' | 'white'

type Props = {
  lines: PosterLine[]
  color: PosterColor
}

const colors: Record<PosterColor, { paper: string; text: string }> = {
  red: { paper: 'fill-brand', text: 'fill-white' },
  black: { paper: 'fill-black', text: 'fill-white' },
  white: { paper: 'fill-white stroke-line stroke-2', text: 'fill-black' },
}

const LINE_WIDTH = 256
const CAP_HEIGHT = 0.69 // proporção das maiúsculas da Archivo
const AVERAGE_LETTER = 0.7 // largura média de uma letra, em em

/** Cartaz em que cada linha se estica até preencher a largura, como no lambe-lambe. */
function Poster({ lines, color }: Props) {
  return (
    <svg
      className={`w-full font-black ${colors[color].text}`}
      viewBox="0 0 300 400"
      role="img"
      aria-label={`Cartaz: ${lines.map((line) => line.text).join(' ')}`}
    >
      <rect className={colors[color].paper} width="300" height="400" rx="16" />
      {lines.map(({ text, height }, index) => {
        const baseline = lines
          .slice(0, index + 1)
          .reduce((total, line) => total + line.gap + line.height, 0)
        const fontSize = height / CAP_HEIGHT
        const naturalWidth = text.length * AVERAGE_LETTER * fontSize
        const stretch = Math.min(125, Math.max(62, (LINE_WIDTH / naturalWidth) * 100))

        return (
          <text
            key={text}
            x="22"
            y={baseline}
            fontSize={fontSize}
            textLength={LINE_WIDTH}
            lengthAdjust="spacingAndGlyphs"
            style={{ fontStretch: `${stretch}%` }}
          >
            {text}
          </text>
        )
      })}
    </svg>
  )
}

export default Poster
