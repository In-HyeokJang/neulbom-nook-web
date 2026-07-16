import { createContext, useContext, useState, useCallback, type ReactNode } from 'react'
import Icon, { type IconName } from '@/components/ui/Icon'
import s from './Toast.module.css'

type ToastType = 'success' | 'error' | 'info'

interface Toast {
  id: number
  message: string
  type: ToastType
}

interface ToastCtx {
  showToast: (message: string, type?: ToastType) => void
}

const ToastContext = createContext<ToastCtx | null>(null)

let _id = 0

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    const id = ++_id
    setToasts((prev) => [...prev, { id, message, type }])
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3000)
  }, [])

  const dismiss = (id: number) => setToasts((prev) => prev.filter((t) => t.id !== id))

  const leadIcon: Record<ToastType, IconName> = {
    success: 'checkCircle',
    error: 'alertTriangle',
    info: 'info',
  }

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className={s.container}>
        {toasts.map((t) => (
          <div key={t.id} onClick={() => dismiss(t.id)} className={`${s.toast} ${s[t.type]}`}>
            <span className={s.lead}>
              <Icon name={leadIcon[t.type]} size={18} strokeWidth={2} />
            </span>
            <span className={s.message}>{t.message}</span>
            <span className={s.close}>
              <Icon name="x" size={14} strokeWidth={2} />
            </span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast(): ToastCtx {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}
