import { IconSend } from '@tabler/icons-react'
import { useState, type SubmitEvent } from 'react'
import { Field, TextAreaField } from './Field.tsx'
import { buttonClass, buttonIconClass, formClass, formStatusClass, titleClass } from './styles.ts'

function Contact() {
  const [submitted, setSubmitted] = useState(false)

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    // TODO: enviar para a API quando o endpoint de contato existir.
    setSubmitted(true)
  }

  return (
    <section
      className="grid gap-x-columns gap-y-10 bg-black px-gutter py-section text-white md:scroll-mt-16 md:grid-cols-2"
      id="contato"
    >
      <div>
        <h2 className={`${titleClass} text-title`}>Fale com a gente</h2>
        <p className="mt-5 max-w-md text-lead">
          Tem uma dúvida ou quer usar o Post AI no seu negócio? Escreva para nós.
        </p>
      </div>
      <form className={formClass} onSubmit={handleSubmit}>
        <Field label="Nome" name="name" autoComplete="name" required />
        <Field label="E-mail" name="email" type="email" autoComplete="email" required />
        <TextAreaField label="Mensagem" name="message" rows={5} required />
        <button className={buttonClass('normal', 'dark')} type="submit">
          <IconSend className={buttonIconClass} aria-hidden="true" />
          Enviar mensagem
        </button>
        <p className={formStatusClass} role="status">
          {submitted && 'A mensagem não foi enviada: o formulário ainda não está ativo.'}
        </p>
      </form>
    </section>
  )
}

export default Contact
