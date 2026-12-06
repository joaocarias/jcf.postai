import { useState, type SubmitEvent } from 'react'

function Contact() {
  const [submitted, setSubmitted] = useState(false)

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    // TODO: enviar para a API quando o endpoint de contato existir.
    setSubmitted(true)
  }

  return (
    <section className="contact" id="contato">
      <div>
        <h2>Fale com a gente</h2>
        <p>Tem uma dúvida ou quer usar o Post AI no seu negócio? Escreva para nós.</p>
      </div>
      <form className="form" onSubmit={handleSubmit}>
        <label>
          Nome
          <input name="name" autoComplete="name" required />
        </label>
        <label>
          E-mail
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label>
          Mensagem
          <textarea name="message" rows={5} required />
        </label>
        <button className="button button-yellow" type="submit">
          Enviar mensagem
        </button>
        <p className="form-status" role="status">
          {submitted && 'A mensagem não foi enviada: o formulário ainda não está ativo.'}
        </p>
      </form>
    </section>
  )
}

export default Contact
