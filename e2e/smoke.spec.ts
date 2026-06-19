import { test, expect } from '@playwright/test'

/**
 * Nook 스모크 테스트 — 실행 전 nook-api docker compose up 필요
 * npm run dev + docker compose up -d (nook-api)
 */

test('로그인 페이지가 렌더링된다', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('text=Nook')).toBeVisible({ timeout: 10_000 })
})

test('잘못된 경로는 404 페이지를 보여준다', async ({ page }) => {
  await page.goto('/this-does-not-exist')
  await expect(page.locator('text=페이지를 찾을 수 없어요')).toBeVisible()
})

test('로그인 성공 후 홈 화면으로 이동한다', async ({ page }) => {
  await page.goto('/login')

  // API가 연결된 환경에서만 동작
  await page.fill('input[type="email"]', 'test@example.com')
  await page.fill('input[type="password"]', 'password123!')
  await page.click('button[type="submit"]')

  // 홈 탭바가 보이면 로그인 성공
  await expect(page.locator('text=홈')).toBeVisible({ timeout: 10_000 })
})
