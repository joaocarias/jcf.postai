import { useEffect, useState } from 'react'
import { ApiError } from '../../api/client.ts'
import { listBoards, type Board } from '../../api/pinterest.ts'
import { SelectField } from '../../components/Field.tsx'

type Props = {
  profileId: string
  value?: Board
  error?: string
  disabled?: boolean
  required?: boolean
  onChange: (board?: Board) => void
}

/** Pastas da conta, lidas do Pinterest. Use key={profileId} para recarregar ao trocar de perfil. */
function BoardSelect({ profileId, value, error, disabled, required, onChange }: Props) {
  const [boards, setBoards] = useState<Board[]>()
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    listBoards(profileId)
      .then(setBoards)
      .catch((reason) =>
        setLoadError(
          (reason instanceof ApiError && reason.detail) ||
            'Não foi possível carregar as pastas. Recarregue a página.',
        ),
      )
  }, [profileId])

  // A pasta já salva continua na lista mesmo sem conexão com o Pinterest.
  const options =
    value && !boards?.some((board) => board.id === value.id) ? [value, ...(boards ?? [])] : boards

  return (
    <SelectField
      label="Pasta do Pinterest"
      name="boardId"
      value={value?.id ?? ''}
      hint={
        boards?.length === 0
          ? 'Esta conta ainda não tem pastas. Crie uma no Pinterest e recarregue a página.'
          : 'Todo pin precisa ficar em uma pasta da conta.'
      }
      error={error ?? (loadError || undefined)}
      disabled={disabled}
      required={required}
      onChange={(event) => onChange(options?.find((board) => board.id === event.target.value))}
    >
      <option value="">{boards || loadError ? 'Escolha a pasta' : 'Carregando pastas…'}</option>
      {options?.map((board) => (
        <option key={board.id} value={board.id}>
          {board.name}
        </option>
      ))}
    </SelectField>
  )
}

export default BoardSelect
