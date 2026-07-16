import { useEffect, useState } from 'react'
import s from './PWAInstallPrompt.module.css'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export default function PWAInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [show, setShow] = useState(false)

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
      setShow(true)
    }
    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  if (!show || !deferredPrompt) return null

  const handleInstall = async () => {
    await deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice
    if (outcome === 'accepted') setShow(false)
    setDeferredPrompt(null)
  }

  return (
    <div className={s.banner}>
      <img src="/apple-touch-icon.png" alt="Nook" width={44} height={44} className={s.appIcon} />
      <div className={s.body}>
        <div className={s.title}>Nook 앱 설치</div>
        <div className={s.subtitle}>홈 화면에 추가해 앱처럼 사용하세요</div>
      </div>
      <div className={s.actions}>
        <button onClick={() => setShow(false)} className={s.dismiss}>
          닫기
        </button>
        <button onClick={handleInstall} className={s.install}>
          설치
        </button>
      </div>
    </div>
  )
}
