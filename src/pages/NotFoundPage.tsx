import { useNavigate } from 'react-router-dom'
import Icon from '@/components/ui/Icon'
import s from './NotFoundPage.module.css'

export default function NotFoundPage() {
  const navigate = useNavigate()

  return (
    <div className={s.page}>
      <div className={s.iconBox}>
        <Icon name="leaf" size={36} strokeWidth={1.7} />
      </div>
      <div>
        <div className={s.title}>페이지를 찾을 수 없어요</div>
        <div className={s.desc}>주소가 잘못됐거나 삭제된 페이지입니다</div>
      </div>
      <button onClick={() => navigate('/home', { replace: true })} className={s.homeBtn}>
        홈으로 이동
      </button>
    </div>
  )
}
