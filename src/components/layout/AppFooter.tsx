/**
 * 앱 콘텐츠 하단 푸터.
 *
 * JSP의 footer.jsp include와 같은 역할.
 * fixed(하단 고정)가 아닌 일반 흐름 요소로 — 스크롤 끝에서 보임.
 * 버전, 회사명, 저작권 등 최소한의 정보만 표시.
 */
export default function AppFooter() {
  const year = new Date().getFullYear()

  return (
    <footer className="mt-10 pt-5 border-t border-slate-100 text-center">
      <p className="text-xs text-slate-300">© {year} Neulbom · Nook v0.1.0</p>
    </footer>
  )
}
