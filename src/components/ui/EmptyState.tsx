import type { ReactNode } from 'react'
import Icon, { type IconName } from '@/components/ui/Icon'
import s from './EmptyState.module.css'

interface EmptyStateProps {
  /** 아이콘 이름 (Icon 컴포넌트 기준). 기본 inbox */
  icon?: IconName
  title: string
  description?: string
  action?: ReactNode
}

export default function EmptyState({ icon = 'inbox', title, description, action }: EmptyStateProps) {
  return (
    <div className={s.wrap}>
      <div className={s.iconBox}>
        <Icon name={icon} size={30} strokeWidth={1.7} />
      </div>
      <p className={s.title}>{title}</p>
      {description && <p className={s.desc}>{description}</p>}
      {action && <div>{action}</div>}
    </div>
  )
}
