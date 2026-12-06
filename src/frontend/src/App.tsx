import { useEffect, useState } from 'react'

type Health = { api: string; database: string }

function App() {
  const [health, setHealth] = useState<Health | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    // 503 também traz o JSON de status, indicando falha no banco.
    fetch('/api/health')
      .then((response) => response.json() as Promise<Health>)
      .then(setHealth)
      .catch(() => setFailed(true))
  }, [])

  return (
    <main>
      <h1>Post AI</h1>
      {failed && <p>Não foi possível acessar a API.</p>}
      {!failed && !health && <p>Verificando serviços…</p>}
      {health && (
        <ul>
          <li>API: {health.api}</li>
          <li>Banco: {health.database}</li>
        </ul>
      )}
    </main>
  )
}

export default App
