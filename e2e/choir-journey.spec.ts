import { test, expect, type Page } from '@playwright/test'
import { choose, gotoHydrated, manage, openCreateDialog, waitForHydration } from './helpers'
import { mp3File, pdfFile } from './fixtures'

// The central flow of the app: a director organizes files by voice, builds a
// playlist and shares it; singers open the link without an account.
test.describe.configure({ mode: 'serial' })

const run = Date.now().toString(36)
const basse = `Basse ${run}`
const soprano = `Soprano ${run}`
const songTitle = `Ave Verum ${run}`
const playlistName = `Concert ${run}`
let playlistUrl = ''
// What a browser sends for <audio>: the dev server must not mistake it for a static file.
const asAudioElement = { 'sec-fetch-dest': 'audio' }

async function createGroup(page: Page, name: string) {
  const dialog = await openCreateDialog(page, 'Créer un groupe')
  await dialog.getByLabel('Nom').fill(name)
  await dialog.getByRole('button', { name: 'Créer ce groupe' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('list', { name: 'Groupes' }).getByText(name, { exact: true })).toBeVisible()
}

async function upload(page: Page, file: { name: string; mimeType: string; buffer: Buffer }, groups: Array<string>) {
  await page.getByRole('button', { name: 'Ajouter un fichier' }).click()
  const dialog = page.getByRole('dialog', { name: 'Ajouter un fichier' })
  await dialog.locator('#file').setInputFiles(file)
  if (groups.length > 0) await dialog.getByLabel('Certains groupes seulement').check()
  for (const g of groups) await dialog.getByLabel(g).check()
  await dialog.getByRole('button', { name: 'Ajouter ce fichier' }).click()
  await expect(dialog).toBeHidden()
}

const shareLinkBlocks = (page: Page) =>
  page.getByRole('list', { name: 'Liens de partage' }).getByRole('listitem')

async function shareLinkUrl(page: Page, audience: string) {
  const block = shareLinkBlocks(page).filter({ hasText: audience })
  return (await block.getByRole('link', { name: 'Voir' }).getAttribute('href'))!
}

async function createShareLink(page: Page, group?: string) {
  await page.getByRole('button', { name: 'Créer un lien' }).click()
  const dialog = page.getByRole('dialog')
  if (group) {
    await dialog.getByLabel('Certains groupes seulement').check()
    // Nobody chosen yet: this must not silently become a link for everyone.
    await expect(dialog.getByRole('button', { name: 'Créer ce lien' })).toBeDisabled()
    await dialog.getByLabel(group).check()
  }
  await dialog.getByRole('button', { name: 'Créer ce lien' }).click()
  await expect(dialog.getByRole('button', { name: 'Copier le lien' })).toBeVisible()
  await dialog.getByRole('button', { name: 'Terminé' }).click()
  await expect(dialog).toBeHidden()
}

test('director creates voice groups', async ({ page }) => {
  await gotoHydrated(page, '/groups')
  await createGroup(page, basse)
  await createGroup(page, soprano)
})

test('director creates a song and uploads files per voice', async ({ page }) => {
  await gotoHydrated(page, '/songs')
  const dialog = await openCreateDialog(page, 'Ajouter un chant')
  await dialog.getByLabel('Titre').fill(songTitle)
  await dialog.getByLabel('Compositeur').fill('Mozart')
  await dialog.getByRole('button', { name: 'Ajouter ce chant' }).click()

  // Straight to the new song's page, where its files are added.
  await expect(page.getByRole('heading', { name: songTitle })).toBeVisible()

  await upload(page, await pdfFile('Partition basse', 2), [basse])
  await upload(page, mp3File('Tutti'), [])
  await upload(page, mp3File('Pupitres graves'), [basse, soprano])

  await expect(page.getByText('3 fichiers')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Partition basse' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Tutti' })).toBeVisible()
})

test('score preview keeps pagination accessible on small screens', async ({ page }) => {
  await gotoHydrated(page, '/songs')
  await page.getByRole('link', { name: songTitle }).click()
  // The dev-only launcher floats over the pagination on narrow screens.
  await page.addStyleTag({ content: 'button[aria-label="Open TanStack Devtools"] { display: none; }' })

  for (const viewport of [{ width: 375, height: 500 }, { width: 667, height: 375 }, { width: 1280, height: 800 }]) {
    await page.setViewportSize(viewport)
    await page.getByRole('listitem').filter({ hasText: 'Partition basse' }).getByRole('button', { name: 'Lire la partition' }).click()
    const preview = page.getByRole('dialog', { name: 'Partition basse' })
    const next = preview.getByRole('button', { name: 'Suivant' })
    const previous = preview.getByRole('button', { name: 'Précédent' })
    await expect(preview.getByText('Page 1 / 2')).toBeVisible()
    await expect(next).toBeInViewport({ ratio: 1 })
    await expect(previous).toBeInViewport({ ratio: 1 })
    await expect(preview.getByRole('button', { name: 'Fermer' })).toBeInViewport({ ratio: 1 })
    await expect(preview.locator('canvas')).toBeVisible()
    const pdf = preview.locator('.react-pdf__Document').locator('..')
    await pdf.hover()
    await page.mouse.wheel(0, 1000)
    await expect.poll(() => pdf.evaluate((el) => el.scrollTop)).toBeGreaterThan(0)
    await expect(next).toBeInViewport({ ratio: 1 })
    await next.click()
    await expect(preview.getByText('Page 2 / 2')).toBeVisible()
    await previous.click()
    await expect(preview.getByText('Page 1 / 2')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(preview).toBeHidden()
  }
})

test('audio keeps playing in a mini player on the other pages', async ({ page, browser }) => {
  await gotoHydrated(page, '/songs')
  await page.getByRole('link', { name: songTitle }).click()
  await page.getByRole('listitem').filter({ hasText: 'Tutti' }).getByRole('button', { name: 'Écouter' }).click()

  const bar = page.getByRole('region', { name: 'Lecture en cours' })
  await expect(bar.getByText(songTitle)).toBeVisible()
  await page.getByRole('link', { name: 'Tous les chants' }).click()
  await expect(page.getByRole('heading', { name: 'Chants', exact: true })).toBeVisible()
  await expect(bar.getByText(songTitle)).toBeVisible()

  // Streamed from a stable address (members only) that redirects to a freshly presigned URL.
  const src = (await page.locator('body > audio').getAttribute('src'))!
  expect(src).toMatch(/^\/api\/files\/[\w-]+$/)
  const redirect = await page.request.get(src, { maxRedirects: 0, headers: asAudioElement })
  expect(redirect.status()).toBe(302)
  expect(redirect.headers().location).toMatch(/Tutti\.mp3/)
  const stranger = await browser.newContext({ storageState: { cookies: [], origins: [] } })
  expect((await stranger.request.get(new URL(src, page.url()).toString(), { maxRedirects: 0 })).status()).toBe(401)
  await stranger.close()

  await bar.getByRole('button', { name: 'Fermer le lecteur' }).click()
  await expect(bar).toHaveCount(0)
})

test('director builds a playlist and shares it', async ({ page }) => {
  await gotoHydrated(page, '/playlists')
  const createDialog = await openCreateDialog(page, 'Créer une playlist')
  await createDialog.getByLabel('Nom').fill(playlistName)
  await createDialog.getByRole('button', { name: 'Créer cette playlist' }).click()
  await expect(page.getByRole('heading', { name: playlistName })).toBeVisible()
  playlistUrl = page.url()

  await page.getByRole('button', { name: 'Ajouter un chant' }).click()
  const addDialog = page.getByRole('dialog', { name: 'Ajouter un chant' })
  await addDialog.getByPlaceholder('Rechercher un titre ou compositeur…').fill(run)
  await addDialog.getByRole('button', { name: `Ajouter ${songTitle}` }).click()
  await page.keyboard.press('Escape')
  await expect(page.getByText('1 chant')).toBeVisible()

  // One link for everyone, one restricted to sopranos.
  await createShareLink(page)
  await expect(shareLinkBlocks(page)).toHaveCount(1)
  await createShareLink(page, soprano)
  await expect(shareLinkBlocks(page)).toHaveCount(2)
})

test('director reorders songs and the order survives a reload', async ({ page }) => {
  const second = `Kyrie de la grande messe en ut mineur ${run}`
  await gotoHydrated(page, '/songs')
  const dialog = await openCreateDialog(page, 'Ajouter un chant')
  await dialog.getByLabel('Titre').fill(second)
  await dialog.getByRole('button', { name: 'Ajouter ce chant' }).click()
  await expect(page.getByRole('heading', { name: second })).toBeVisible()

  await gotoHydrated(page, playlistUrl)
  await page.getByRole('button', { name: 'Ajouter un chant' }).click()
  const addDialog = page.getByRole('dialog', { name: 'Ajouter un chant' })
  await addDialog.getByPlaceholder('Rechercher un titre ou compositeur…').fill(second)
  await addDialog.getByRole('button', { name: `Ajouter ${second}` }).click()
  await page.keyboard.press('Escape')
  await expect(page.getByText('2 chants')).toBeVisible()

  const titles = page.getByRole('list', { name: 'Chants de la playlist' }).getByRole('listitem')
  await expect(titles).toContainText([songTitle, second])

  // Organizing moves nothing on screen, and ends from the button that started it.
  const desktop = page.viewportSize()!
  for (const viewport of [{ width: 390, height: 844 }, desktop]) {
    await page.setViewportSize(viewport)
    const start = page.getByRole('button', { name: 'Organiser' })
    await start.scrollIntoViewIfNeeded()
    const before = await start.boundingBox()
    const songs = page.getByRole('region', { name: '2 chants' })
    const layout = () =>
      songs.evaluate((el) => [...el.querySelectorAll('ol, li, li span.block, h2')].map((e) => JSON.stringify(e.getBoundingClientRect())))
    const normal = await layout()
    await start.click()
    const done = page.getByRole('button', { name: 'Terminé' })
    expect(await done.boundingBox()).toEqual(before)
    expect(await layout()).toEqual(normal)
    await done.click()
  }

  // Plain buttons: move the second song up, then back down.
  await page.getByRole('button', { name: 'Organiser' }).click()
  const rows = page.getByRole('list', { name: 'Chants à organiser' }).getByRole('listitem')
  await rows.nth(1).getByRole('button', { name: 'Monter' }).click()
  await expect(rows).toContainText([second, songTitle])
  await expect(rows.nth(0).getByRole('button', { name: 'Monter' })).toBeDisabled()
  await rows.nth(0).getByRole('button', { name: 'Descendre' }).click()
  await expect(rows).toContainText([songTitle, second])

  // dnd-kit keyboard sensor: pick up the second row, move it up, drop it.
  // It measures layout between frames, hence the short pauses.
  await page.getByRole('button', { name: 'Réordonner' }).nth(1).focus()
  for (const key of ['Space', 'ArrowUp', 'Space']) {
    await page.keyboard.press(key)
    await page.waitForTimeout(150)
  }
  await expect(rows).toContainText([second, songTitle])

  await page.getByRole('button', { name: 'Terminé' }).click()
  await page.reload()
  await expect(titles).toContainText([second, songTitle])
})

test('singers get per-voice looping playlists and merged scores', async ({ page, browser }) => {
  await gotoHydrated(page, playlistUrl)
  const url = await shareLinkUrl(page, 'Tout le monde')

  // Public page: no session at all.
  const singer = await browser.newContext({ storageState: { cookies: [], origins: [] } })
  const pub = await singer.newPage()
  await gotoHydrated(pub, url)

  await expect(pub.getByRole('heading', { name: playlistName })).toBeVisible()
  await expect(pub.getByRole('button', { name: new RegExp(songTitle) })).toBeVisible()
  await expect(pub.getByRole('heading', { level: 3 })).toHaveText([
    'Tout le monde',
    basse,
    `${basse} et ${soprano}`,
  ])

  const block = (audience: string) =>
    pub.locator('div.rounded-md.border').filter({ has: pub.getByRole('heading', { name: audience, exact: true }) })
  // Audio plays from a stable address that redirects to a freshly presigned URL.
  const audio = block('Tout le monde').locator('audio')
  await expect(audio).toHaveAttribute('src', /^\/api\/public\/[\w-]+\/files\/[\w-]+$/)
  const redirect = await pub.request.get((await audio.getAttribute('src'))!, { maxRedirects: 0, headers: asAudioElement })
  expect(redirect.status()).toBe(302)
  expect(redirect.headers().location).toMatch(/Tutti\.mp3/)
  await expect(block(basse).locator('audio')).toHaveCount(0)

  // Merging fetches the PDFs straight from object storage.
  await block(basse).getByRole('button', { name: 'Partitions (1 PDF)' }).click()
  const merged = pub.getByRole('dialog', { name: `Partitions — ${basse}` })
  await expect(merged.getByText('1 partition · 2 pages')).toBeVisible()
  await expect(merged.getByRole('link', { name: 'Télécharger' })).toHaveAttribute(
    'download',
    `Partitions - ${basse}.pdf`,
  )
  await singer.close()
})

test('a voice-restricted link hides files of other voices', async ({ page, browser }) => {
  await gotoHydrated(page, playlistUrl)
  const url = await shareLinkUrl(page, soprano)

  const singer = await browser.newContext({ storageState: { cookies: [], origins: [] } })
  const pub = await singer.newPage()
  await gotoHydrated(pub, url)
  await expect(pub.getByRole('heading', { level: 3 })).toHaveText(['Tout le monde', `${basse} et ${soprano}`])
  await singer.close()
})

test('a revoked link stops working', async ({ page, browser }) => {
  await gotoHydrated(page, playlistUrl)
  const url = await shareLinkUrl(page, soprano)
  await manage(page, `le lien pour ${soprano}`, 'Désactiver ce lien')
  await page.getByRole('alertdialog').getByRole('button', { name: 'Désactiver' }).click()
  await expect(shareLinkBlocks(page)).toHaveCount(1)

  const singer = await browser.newContext({ storageState: { cookies: [], origins: [] } })
  const pub = await singer.newPage()
  await pub.goto(url)
  await expect(pub.getByText('Lien introuvable')).toBeVisible()
  await singer.close()
})

test('director edits a song from its page', async ({ page }) => {
  await gotoHydrated(page, '/songs')
  await page.getByRole('link', { name: songTitle }).click()
  await expect(page.getByRole('heading', { name: songTitle })).toBeVisible()

  await manage(page, songTitle, 'Modifier le chant')
  const dialog = page.getByRole('dialog', { name: 'Modifier le chant' })
  await dialog.getByLabel('Tonalité').fill('Ré majeur')
  await dialog.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByText('Tonalité : Ré majeur')).toBeVisible()
})

test('director renames a playlist, then duplicates it with its songs', async ({ page }) => {
  const renamed = `${playlistName} bis`
  await gotoHydrated(page, playlistUrl)
  await manage(page, playlistName, 'Modifier le nom')
  const dialog = page.getByRole('dialog', { name: 'Modifier la playlist' })
  await dialog.getByLabel('Nom').fill(renamed)
  await dialog.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('heading', { name: renamed })).toBeVisible()

  await manage(page, renamed, 'Faire une copie')
  const duplicate = page.getByRole('dialog', { name: 'Faire une copie de la playlist' })
  await expect(duplicate.getByLabel('Nom de la nouvelle playlist')).toHaveValue(`${renamed} (copie)`)
  await duplicate.getByRole('button', { name: 'Faire une copie' }).click()

  await expect(page.getByRole('heading', { name: `${renamed} (copie)` })).toBeVisible()
  await expect(page.getByText('2 chants')).toBeVisible()
  await expect(page.getByText('Aucune date planifiée')).toBeVisible()
})

test('lists are sorted by title and can be re-sorted', async ({ page }) => {
  // Songs so far: "Ave Verum" (Mozart) and "Kyrie" (no composer).
  const titles = page.getByRole('main').getByRole('listitem').getByRole('link')
  const sort = page.getByLabel('Trier')
  const [ave, kyrie] = [songTitle, `Kyrie de la grande messe en ut mineur ${run}`]
  await gotoHydrated(page, '/songs')
  await expect(titles).toContainText([ave, kyrie])
  await expect(sort).toContainText('Titre, de A à Z')

  await choose(page, sort, 'Titre, de Z à A')
  await expect(titles).toContainText([kyrie, ave])
  await page.reload()
  await waitForHydration(page)
  await expect(titles).toContainText([kyrie, ave])

  await choose(page, sort, 'Compositeur, de A à Z')
  await expect(titles).toContainText([ave, kyrie])

  await gotoHydrated(page, '/playlists')
  await expect(titles).toHaveText([`${playlistName} bis`, `${playlistName} bis (copie)`])
  await choose(page, sort, 'Nom, de Z à A')
  await expect(titles).toHaveText([`${playlistName} bis (copie)`, `${playlistName} bis`])

  await gotoHydrated(page, '/groups')
  const groups = page.getByRole('list', { name: 'Groupes' }).getByText(new RegExp(`${run}$`))
  await expect(groups).toHaveText([basse, soprano])
  await choose(page, sort, 'Nom, de Z à A')
  await expect(groups).toHaveText([soprano, basse])
})

test('director renames the choir', async ({ page }) => {
  await gotoHydrated(page, '/members')
  await page.getByRole('tab', { name: 'Réglages' }).click()
  const rename = async (name: string) => {
    await page.getByLabel('Nom de la chorale').fill(name)
    await page.getByRole('button', { name: 'Renommer' }).click()
    await expect(page.getByText('Nom enregistré')).toBeVisible()
    await expect(page.getByRole('button', { name: new RegExp(name) })).toBeVisible()
  }
  await rename(`Chorale ${run}`)
  // Other specs rely on the seeded name.
  await rename('Chorale E2E')
})
