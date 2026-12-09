import type { FieldErrors } from '../../api/client.ts'
import type { PinDetails } from '../../api/profiles.ts'
import { Field, TextAreaField } from '../../components/Field.tsx'

type Props = {
  value: PinDetails
  errors: FieldErrors
  disabled?: boolean
  linkRequired?: boolean
  onChange: (value: PinDetails) => void
}

/** Link e textos de um pin, com os limites do Pinterest. */
function PinDetailFields({ value, errors, disabled, linkRequired, onChange }: Props) {
  return (
    <>
      <Field
        label={`Link de afiliado ou do produto${linkRequired ? '' : ' (opcional)'}`}
        name="link"
        type="url"
        inputMode="url"
        autoComplete="off"
        maxLength={2048}
        placeholder="https://"
        hint="Cole o link gerado no programa de afiliados. É a página que abre quando alguém clica no pin."
        value={value.link}
        error={errors.link}
        disabled={disabled}
        onChange={(event) => onChange({ ...value, link: event.target.value })}
        required={linkRequired}
      />
      <TextAreaField
        label="Descrição (opcional)"
        name="description"
        rows={4}
        maxLength={800}
        hint="Ajuda as pessoas a encontrar o pin na busca. Se o link for de afiliado, avise aqui, por exemplo com #publicidade."
        value={value.description}
        error={errors.description}
        disabled={disabled}
        onChange={(event) => onChange({ ...value, description: event.target.value })}
      />
      <Field
        label="Texto alternativo (opcional)"
        name="altText"
        autoComplete="off"
        maxLength={500}
        hint="Descreve a imagem para quem usa leitor de tela."
        value={value.altText}
        error={errors.altText}
        disabled={disabled}
        onChange={(event) => onChange({ ...value, altText: event.target.value })}
      />
    </>
  )
}

export default PinDetailFields
