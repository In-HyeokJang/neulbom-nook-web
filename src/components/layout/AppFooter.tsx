/**
 * 전역 하단 푸터 — 모든 페이지 공통.
 * sticky bottom: 콘텐츠 영역 하단에 붙어서 항상 보임.
 * 카드 없이 구분선 + 저작권 텍스트만 표시.
 */
export default function AppFooter() {
  const year = new Date().getFullYear()
  return (
    <footer className="hidden md:block border-t border-green-200/40 bg-[#f0fdf4]/80 py-3 px-6 flex-shrink-0">
      <p className="text-xs text-gray-400 tracking-wide text-center">
        © {year} Neulbom · Nook v0.1.0
      </p>
    </footer>
  )
}
