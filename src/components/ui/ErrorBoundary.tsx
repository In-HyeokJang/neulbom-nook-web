import { Component, type ReactNode, type ErrorInfo } from 'react'
import Icon from '@/components/ui/Icon'
import s from './ErrorBoundary.module.css'

interface Props {
  children: ReactNode
}
interface State {
  hasError: boolean
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ErrorBoundary]', error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className={s.wrap}>
          <div className={s.iconBox}>
            <Icon name="alertTriangle" size={26} />
          </div>
          <p className={s.title}>화면을 불러올 수 없습니다</p>
          <p className={s.desc}>{this.state.error?.message}</p>
          <button
            onClick={() => this.setState({ hasError: false, error: null })}
            className={s.retry}
          >
            다시 시도
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
