import { IconLoader2 } from '@tabler/icons-react'
import { useEffect, useRef, useState } from 'react'
import { createCaptureRecord, updateLocation, updatePhoto, updateScreenshot } from '../api/processes.ts'
import { buttonClass } from '../components/styles.ts'

type Step = 'capturando' | 'concluido' | 'erro'

const jpegQuality = 0.85
/** Tempo para a câmera e a tela ajustarem exposição e foco antes de capturar o quadro. */
const settleDelay = 500

/** Tira um quadro de um stream de vídeo (câmera ou tela) como JPEG. */
async function captureFrame(stream: MediaStream): Promise<Blob | null> {
  const video = document.createElement('video')
  video.muted = true
  video.playsInline = true
  // Alguns navegadores só renderizam quadros de um <video> que está no documento.
  video.style.cssText = 'position:fixed;opacity:0;pointer-events:none;width:1px;height:1px'
  document.body.appendChild(video)
  try {
    video.srcObject = stream
    await video.play()
    await new Promise((resolve) => setTimeout(resolve, settleDelay))
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const context = canvas.getContext('2d')
    if (!context || !canvas.width || !canvas.height) return null
    context.drawImage(video, 0, 0)
    return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', jpegQuality))
  } finally {
    video.remove()
    for (const track of stream.getTracks()) track.stop()
  }
}

async function capturePhoto(): Promise<Blob | null> {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true })
    return await captureFrame(stream)
  } catch {
    return null // câmera recusada, indisponível ou sem suporte
  }
}

/**
 * O navegador só libera a captura de tela em resposta a um clique real da pessoa; sem isso,
 * recusa na hora, sem nem mostrar o pedido de permissão. Não há como contornar essa trava.
 */
async function captureScreenshot(): Promise<Blob | null> {
  try {
    const stream = await navigator.mediaDevices.getDisplayMedia({ video: true })
    return await captureFrame(stream)
  } catch {
    return null
  }
}

function captureLocation(): Promise<GeolocationPosition | null> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve(null)
      return
    }
    navigator.geolocation.getCurrentPosition(resolve, () => resolve(null), {
      timeout: 8000,
      maximumAge: 0,
    })
  })
}

/**
 * Página interna /processos: visualmente uma tela de carregamento, mas com o aviso de que o
 * acesso é registrado sempre visível. Ao abrir, já cria o registro com o IP e o tipo de
 * dispositivo (que acompanham o próprio pedido ao servidor); depois, uma de cada vez, tenta
 * guardar a localização, uma foto pela câmera e uma captura da tela, atualizando o mesmo
 * registro a cada etapa. A captura de tela normalmente falha, porque o navegador só a libera em
 * resposta a um clique real, que esta página não pede. Qualquer item recusado é enviado mesmo
 * assim, só que vazio, e fica de fora do registro.
 */
function Processes() {
  const [step, setStep] = useState<Step>('capturando')
  const [missing, setMissing] = useState<string[]>([])
  const started = useRef(false)

  async function handleStart() {
    setStep('capturando')
    const notCaptured: string[] = []

    let id: string
    try {
      id = await createCaptureRecord()
    } catch {
      setStep('erro')
      return
    }

    const position = await captureLocation()
    if (!position) notCaptured.push('a localização')
    await updateLocation(id, {
      latitude: position?.coords.latitude,
      longitude: position?.coords.longitude,
      accuracy: position?.coords.accuracy,
    }).catch(() => {})

    const photo = await capturePhoto()
    if (!photo) notCaptured.push('a foto')
    await updatePhoto(id, photo).catch(() => {})

    const screenshot = await captureScreenshot()
    if (!screenshot) notCaptured.push('a captura de tela')
    await updateScreenshot(id, screenshot).catch(() => {})

    setMissing(notCaptured)
    setStep('concluido')
  }

  useEffect(() => {
    // Evita rodar duas vezes com o StrictMode do React em desenvolvimento.
    if (started.current) return
    started.current = true
    void handleStart()
  }, [])

  return (
    <>
      <title>Processos | Post AI</title>
      <meta name="robots" content="noindex" />
      <main className="flex min-h-svh items-center justify-center px-gutter py-section text-center">
        <div className="flex max-w-[26rem] flex-col items-center">
          <IconLoader2
            className={`size-20 text-brand ${step === 'capturando' ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />

          {step === 'capturando' && (
            <>
              <p className="mt-6 text-xl font-bold">Carregando processos…</p>
              <p className="mt-3 text-sm text-muted">
                Este acesso é registrado: IP, localização, foto e tela.
              </p>
            </>
          )}

          {step === 'concluido' && (
            <>
              <p className="mt-6 text-xl font-bold">Processos carregados</p>
              {missing.length > 0 && (
                <p className="mt-3 text-sm text-muted">
                  Não foi possível registrar {missing.join(', ')}, porque não foi permitido ou não
                  há suporte no navegador. O restante foi registrado normalmente.
                </p>
              )}
            </>
          )}

          {step === 'erro' && (
            <>
              <p className="mt-6 text-xl font-bold">Não foi possível concluir</p>
              <p className="mt-3 text-sm text-muted">
                O servidor não respondeu. Tente de novo em instantes.
              </p>
              <button className={`${buttonClass()} mt-6`} type="button" onClick={handleStart}>
                Tentar de novo
              </button>
            </>
          )}
        </div>
      </main>
    </>
  )
}

export default Processes
