import { expect, test, type Page } from '@playwright/test'

const HIGHLIGHT = 'rgb(255, 233, 168)'

/** The cells are numbered 1 to 9 on the page. */
const cell = (page: Page, number: number) =>
  page.getByRole('button', { name: new RegExp(`^casa ${number}\\b`) })

async function makeMoves(page: Page, cells: number[]) {
  for (const number of cells) await cell(page, number).click()
}

test('the first screen offers local mode, and online as not available yet', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByRole('heading', { name: 'Jogo da velha' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Jogar neste aparelho' })).toBeEnabled()
  await expect(page.getByRole('button', { name: /Jogar online com um amigo/ })).toBeDisabled()
})

test('two players take turns until X wins', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Jogar neste aparelho' }).click()

  await expect(page.getByRole('heading', { name: 'Vez de X' })).toBeVisible()
  await cell(page, 1).click()
  await expect(cell(page, 1)).toHaveText('X')
  await expect(cell(page, 1)).toBeDisabled()

  await expect(page.getByRole('heading', { name: 'Vez de O' })).toBeVisible()
  await cell(page, 4).click()
  await expect(cell(page, 4)).toHaveText('O')
  await expect(page.getByRole('heading', { name: 'Vez de X' })).toBeVisible()

  await makeMoves(page, [2, 5, 3])
  await expect(page.getByRole('heading', { name: 'X venceu!' })).toBeVisible()
  for (const number of [1, 2, 3]) {
    await expect(cell(page, number)).toHaveCSS('background-color', HIGHLIGHT)
  }
  for (const number of [4, 5, 6, 7, 8, 9]) {
    await expect(cell(page, number)).not.toHaveCSS('background-color', HIGHLIGHT)
    await expect(cell(page, number)).toBeDisabled()
  }
})

test.describe('on a phone-sized screen', () => {
  test.use({ viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true })

  const expectNoHorizontalScroll = async (page: Page) => {
    const { content, screen } = await page.evaluate(() => ({
      content: document.documentElement.scrollWidth,
      screen: document.documentElement.clientWidth,
    }))
    expect(screen).toBe(320)
    expect(content).toBeLessThanOrEqual(screen)
  }

  test('a local match ends in a draw without horizontal scrolling', async ({ page }) => {
    await page.goto('/')
    await expectNoHorizontalScroll(page)

    await page.getByRole('button', { name: 'Jogar neste aparelho' }).tap()
    await expect(page.getByRole('heading', { name: 'Vez de X' })).toBeVisible()
    await expectNoHorizontalScroll(page)

    for (const number of [1, 2, 3, 5, 4, 6, 8, 7, 9]) await cell(page, number).tap()
    await expect(page.getByRole('heading', { name: 'Deu velha!' })).toBeVisible()
    await expectNoHorizontalScroll(page)
  })
})
