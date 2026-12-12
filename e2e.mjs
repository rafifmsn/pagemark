import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { after, before, describe, it } from "node:test"
import { chromium } from "playwright-core"

const EXT_DIR = path.resolve("build/chrome-mv3-prod")
const SAVE_SCREENSHOTS = process.env.E2E_SCREENSHOTS === "1"
const SCREENSHOT_DIR = path.resolve(process.env.E2E_SCREENSHOT_DIR || "/tmp/pagemark-e2e")

function resolveChromiumExecutable() {
  const defaultPath = chromium.executablePath()
  if (defaultPath && fs.existsSync(defaultPath)) {
    return defaultPath
  }
  const cacheRoot = path.join(os.homedir(), ".cache", "ms-playwright")
  if (fs.existsSync(cacheRoot)) {
    const dirs = fs
      .readdirSync(cacheRoot)
      .filter((d) => d.startsWith("chromium-"))
      .sort()
      .reverse()
    for (const dir of dirs) {
      const candidates = [
        path.join(cacheRoot, dir, "chrome-linux", "chrome"),
        path.join(cacheRoot, dir, "chrome-linux64", "chrome")
      ]
      for (const candidate of candidates) {
        if (fs.existsSync(candidate)) return candidate
      }
    }
  }
  return undefined
}

describe("Pagemark Extension E2E", () => {
  let context
  let page
  let userDataDir

  before(async () => {
    assert.ok(
      fs.existsSync(path.join(EXT_DIR, "manifest.json")),
      `Extension build not found at ${EXT_DIR}. Run npm run build:chrome first.`
    )

    if (SAVE_SCREENSHOTS) {
      fs.mkdirSync(SCREENSHOT_DIR, { recursive: true })
    }

    userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "pagemark-e2e-"))
    const executablePath = resolveChromiumExecutable()

    context = await chromium.launchPersistentContext(userDataDir, {
      executablePath,
      headless: false,
      viewport: { width: 390, height: 760 },
      ignoreDefaultArgs: ["--disable-extensions", "--headless"],
      args: [
        "--headless=new",
        `--disable-extensions-except=${EXT_DIR}`,
        `--load-extension=${EXT_DIR}`,
        "--no-sandbox"
      ]
    })

    let [sw] = context.serviceWorkers()
    if (!sw) {
      sw = await context.waitForEvent("serviceworker", { timeout: 15000 })
    }
    const extId = new URL(sw.url()).host
    assert.ok(extId, "Failed to resolve extension ID from service worker")

    page = await context.newPage()
    await page.goto(`chrome-extension://${extId}/sidepanel.html`, {
      waitUntil: "networkidle"
    })
  })

  after(async () => {
    if (context) await context.close()
    if (userDataDir) fs.rmSync(userDataDir, { recursive: true, force: true })
  })

  it("renders Starwind dark tokens, Instrument Sans font, and inline Remix SVG icons", async () => {
    const styles = await page.evaluate(async () => {
      await document.fonts.ready
      const bodyStyle = getComputedStyle(document.body)
      const svgs = Array.from(document.querySelectorAll("svg"))
      const lucideSvgs = svgs.filter((s) =>
        (s.getAttribute("class") || "").includes("lucide")
      )
      const nonRemixSvgs = svgs.filter(
        (s) =>
          s.getAttribute("viewBox") !== "0 0 24 24" ||
          s.getAttribute("fill") !== "currentColor"
      )
      return {
        bg: bodyStyle.backgroundColor,
        fontFamily: bodyStyle.fontFamily,
        svgCount: svgs.length,
        lucideCount: lucideSvgs.length,
        nonRemixCount: nonRemixSvgs.length
      }
    })

    assert.match(styles.fontFamily, /Instrument Sans/i)
    assert.ok(styles.svgCount > 0, "Expected inline Remix SVG icons")
    assert.equal(styles.lucideCount, 0, "Found unexpected lucide SVG icons")
    assert.equal(styles.nonRemixCount, 0, "Found non-Remix inline SVGs")
  })

  it("edits markdown, updates live stats, and renders preview", async () => {
    const sample = [
      "---",
      'title: "Pagemark Test"',
      "---",
      "",
      "# Hello Pagemark",
      "",
      "Testing **Starwind** dark UI and `Instrument Sans`.",
      "",
      "| Key | Value |",
      "| --- | --- |",
      "| Theme | Neutral Dark |"
    ].join("\n")

    const textarea = page.locator("textarea").first()
    await textarea.fill(sample)

    const statsText = await page.getByTestId("stats-counter").textContent()
    assert.ok(
      statsText && !statsText.startsWith("0 chars"),
      `Expected non-zero char count, got: ${statsText}`
    )

    if (SAVE_SCREENSHOTS) {
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, "01-editor.png") })
    }

    await page.getByRole("button", { name: "Preview" }).click()
    await page.locator(".md-preview h1").waitFor({ state: "visible" })
    const headingText = await page.locator(".md-preview h1").textContent()
    assert.equal(headingText?.trim(), "Hello Pagemark")
    assert.equal(await page.locator(".md-preview table").count(), 1)

    if (SAVE_SCREENSHOTS) {
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, "02-preview.png") })
    }

    await page.getByRole("button", { name: "Editor" }).click()
  })

  it("opens full-panel Settings, toggles switches, configures webhook headers, and returns", async () => {
    await page.getByRole("button", { name: "Settings & Filters" }).click()
    await page.getByTestId("settings-view").waitFor({ state: "visible" })

    const includeImages = page.getByRole("switch", { name: "Include Images" })
    const initialChecked = await includeImages.getAttribute("aria-checked")
    await includeImages.click()
    const nextChecked = await includeImages.getAttribute("aria-checked")
    assert.notEqual(nextChecked, initialChecked)

    const webhookInput = page.locator("#pm-webhook-url")
    await webhookInput.fill("https://example.com/webhook")
    await page.getByRole("button", { name: "Webhook" }).waitFor({ state: "visible" })

    await page.getByRole("button", { name: "Add Header" }).click()
    await page.getByLabel("Header key 1").fill("Authorization")
    await page.getByLabel("Header value 1").fill("Bearer test-token")

    if (SAVE_SCREENSHOTS) {
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, "03-settings.png") })
    }

    await page.getByLabel("Remove header 1").click()
    await webhookInput.fill("")

    await page.getByRole("button", { name: "Back" }).click()
    await page.getByTestId("settings-view").waitFor({ state: "detached" })
  })

  it("opens History & Queue, toggles whitelist, enqueues URL, and confirms Clear All", async () => {
    await page.getByRole("button", { name: "History" }).click()
    await page.getByTestId("history-view").waitFor({ state: "visible" })

    await page.getByRole("button", { name: "Whitelist" }).click()
    await page
      .getByPlaceholder("Skip sites: *.google.com, localhost:3000")
      .waitFor({ state: "visible" })

    await page.getByLabel("Queue URL").fill("https://example.com/pagemark-test")
    await page.getByRole("button", { name: "Add" }).click()

    await page.getByText("https://example.com/pagemark-test").first().waitFor({
      state: "visible",
      timeout: 5000
    })

    if (SAVE_SCREENSHOTS) {
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, "04-history.png") })
    }

    await page.getByRole("button", { name: "Clear All" }).click()
    await page.getByRole("dialog").waitFor({ state: "visible" })
    await page.getByRole("dialog").getByRole("button", { name: "Clear All" }).click()
    await page.getByRole("dialog").waitFor({ state: "detached" })

    await page.getByRole("button", { name: "Back" }).click()
    await page.getByTestId("history-view").waitFor({ state: "detached" })
  })

  it("clears editor content cleanly", async () => {
    await page.getByRole("button", { name: "Clear", exact: true }).click()
    const value = await page.locator("textarea").first().inputValue()
    assert.equal(value, "")
  })
})
