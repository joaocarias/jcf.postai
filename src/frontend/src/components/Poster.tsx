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
  /** O story tem a proporção 9:16 e a barra de progresso e o perfil no topo, como no Instagram. */
  story?: boolean
}

const colors: Record<PosterColor, { paper: string; text: string; bar: string }> = {
  red: { paper: 'fill-brand', text: 'fill-white', bar: 'fill-white' },
  black: { paper: 'fill-black', text: 'fill-white', bar: 'fill-white' },
  white: { paper: 'fill-white stroke-line stroke-2', text: 'fill-black', bar: 'fill-black' },
}

const LINE_WIDTH = 256
const CAP_HEIGHT = 0.69 // proporção das maiúsculas da Archivo
const AVERAGE_LETTER = 0.7 // largura média de uma letra, em em

/** Espaço do topo do story, ocupado pela barra de progresso e pelo perfil. */
const STORY_TOP = 78

/** Cartaz em que cada linha se estica até preencher a largura, como no lambe-lambe. */
function Poster({ lines, color, story = false }: Props) {
  const height = story ? 533 : 400
  const offset = story ? STORY_TOP : 0

  return (
    <svg
      className={`w-full font-black ${colors[color].text}`}
      viewBox={`0 0 300 ${height}`}
      role="img"
      aria-label={`${story ? 'Story' : 'Cartaz'}: ${lines.map((line) => line.text).join(' ')}`}
    >
      <rect className={colors[color].paper} width="300" height={height} rx="16" />
      {story && (
        <g className={colors[color].bar}>
          <rect x="16" y="16" width="268" height="3" rx="1.5" opacity="0.35" />
          <rect x="16" y="16" width="96" height="3" rx="1.5" />
          <circle cx="29" cy="46" r="11" opacity="0.9" />
          <text x="47" y="50" fontSize="12" fontWeight="700">
            seunegocio
          </text>
        </g>
      )}
      {lines.map(({ text, height: capHeight }, index) => {
        const baseline =
          offset +
          lines.slice(0, index + 1).reduce((total, line) => total + line.gap + line.height, 0)
        const fontSize = capHeight / CAP_HEIGHT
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
