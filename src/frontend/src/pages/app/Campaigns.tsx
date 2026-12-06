import { IconSpeakerphone } from '@tabler/icons-react'
import { pageTitleClass } from '../../components/styles.ts'

function Campaigns() {
  return (
    <div className="max-w-2xl">
      <h1 className={`${pageTitleClass} mb-6`}>Campanhas</h1>
      <div className="grid justify-items-center gap-4 rounded-xl border border-line px-6 py-14 text-center">
        <span className="grid size-20 place-items-center rounded-full border-2 border-ink">
          <IconSpeakerphone className="size-10" stroke={1.25} aria-hidden="true" />
        </span>
        <p className="max-w-sm">
          O cadastro de campanhas ainda não está disponível. Enquanto isso, envie stories avulsos em
          Post Story.
        </p>
      </div>
    </div>
  )
}

export default Campaigns
