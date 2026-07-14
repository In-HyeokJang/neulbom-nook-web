import type { ReactNode } from 'react'
import Icon, { type IconName } from '@/components/ui/Icon'
import s from './Alert.module.css'

type Variant = 'error' | 'warning' | 'success' | 'info'

interface AlertProps {
  variant?: Variant
  children: ReactNode
}

const ICON: Record<Variant, IconName> = {
  error: 'alertTriangle',
  warning: 'alertTriangle',
  success: 'checkCircle',
  info: 'info',
}

export default function Alert({ variant = 'info', children }: AlertProps) {
  return (
    <div className={`${s.alert} ${s[variant]}`}>
      <span className={s.icon}>
        <Icon name={ICON[variant]} size={17} />
      </span>
      <span>{children}</span>
    </div>
  )
}
