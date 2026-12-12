<p align="center">
  <img src="./pagemark-thumb-1.jpg" alt="Pagemark" width="100%" />
</p>

<p align="center">
  <a href="https://github.com/rafifmsn/pagemark/releases">
    <img src="https://img.shields.io/github/v/release/rafifmsn/pagemark" alt="GitHub Release" />
  </a>
  <a href="https://github.com/rafifmsn/pagemark/blob/main/LICENSE">
    <img src="https://img.shields.io/github/license/rafifmsn/pagemark" alt="License" />
  </a>
  <a href="https://chromewebstore.google.com/detail/dpnfgohhgehakmknbnpgojaalglhaeej">
    <img src="https://img.shields.io/badge/Chrome-Web_Store-4285F4?logo=google-chrome&logoColor=white" alt="Chrome Web Store" />
  </a>
  <a href="https://addons.mozilla.org/firefox/addon/pagemark">
    <img src="https://img.shields.io/badge/Firefox-Add--ons-FF7100?logo=firefox-browser&logoColor=white" alt="Firefox Add-ons" />
  </a>
</p>

<p align="center">
  A modern web extension designed for researchers, developers, and AI engineers. It extracts the core content of any webpage and converts it into structured, optimized Markdown, perfect for feeding directly into LLMs (like GPT, Claude, Gemini) or storing in your personal knowledge base.
</p>

<p align="center">
  <a href="#how-it-works">How It Works</a> &middot;
  <a href="#features">Features</a> &middot;
  <a href="#webhook">Webhook</a> &middot;
  <a href="#installation--setup">Installation & Setup</a> &middot;
  <a href="#preview">Preview</a>
</p>

## How It Works

1. **Navigate** to any webpage you want to clip.
2. **Trigger**:
   - Right-click anywhere and select **"Pagemark this page"**, OR
   - Right-click any hyperlink and select **"Queue link in Pagemark"** to clip it in the background without leaving your current tab, OR
   - Click the extension icon in your browser toolbar, OR
   - Press the hotkey **`Alt + K`** (or **`Option + K`** on macOS, configurable in `chrome://extensions/shortcuts` or `about:addons` on Firefox).
3. **Clip, Queue & Export**: The side panel opens instantly, showing the live markdown ready to copy, download, send via webhook, or manage in **History & Queue**.

## Features

- **Co-existing Workspace**: Runs inside a native browser Side Panel (Chrome) or Sidebar (Firefox), letting you view, edit, and preview markdown side-by-side with your active webpage.
- **SPA Navigation & Hydration Detection**: Automatically detects client-side route changes (`pushState`, `replaceState`, `popstate`, `hashchange`) with a debounced DOM settle window so single-page applications re-extract cleanly without a manual refresh.
- **Smart Content Extraction**: Utilizes an isolated core readability parser to extract main body content while stripping out distracting ads, popups, and navigation bars.
- **Editor & Live Preview**: Switch between a raw **Editor** and rendered **Live Preview** (with custom scrollable GFM tables), paired with a bottom character/token counter and quick **Clear** and **Refresh** controls.
- **URL Queue & Bulk Open-Tab Clipping**: Open **History** to queue URLs manually, add links via the **"Queue link in Pagemark"** context menu, or run **Clip All Open Tabs** with an optional comma-separated **Whitelist** to skip specific domains (such as `*.google.com`). Duplicate URLs are automatically replaced with the latest clip, individual items can be clicked to inspect in the Editor/Preview view, and **Copy** / **Download** export all ready items merged into one Markdown document with a single master front matter block.
- **Absolute Heading Outline Map**: Injects a clean hierarchy outline map representing the document heading structure. Supports both **Plain Text** formatting and **Clickable TOC links** (with slugified anchors), automatically collapsing gaps and excluding H1 for clean, opinionated readability.
- **Defensive Guards**: Built-in blockades protecting against execution errors on internal browser/system URLs.
- **Persistent Preferences**: All toggles and preferences are stored in local storage and auto-saved instantly:
  - **Include Images**: Toggle to keep or strip image tags.
  - **Include Links**: Toggle to preserve hyperlinks or keep just the anchor text.
  - **Include Code Blocks**: Toggle to keep or strip block code snippets.
  - **Include Tables**: Toggle to keep or strip tables.
  - **Include Title**: Toggle to include the page title in the front matter.
  - **Include Date**: Toggle to include the ISO-8601 conversion timestamp in the front matter.
  - **Include Source**: Appends the source page URL.
  - **Include Map**: Generates the absolute heading outline map.
- **Custom Webhook Integration**: A settings field where users can input their target endpoint URL and custom key-value headers (for API token auth). The POST fetch request is executed securely inside the background service worker context (`background.ts`), protecting keys from site XSS sniffing. Enforces HTTPS transport. See [System Architecture & Webhook Security](docs/architecture.md) for details.
- **Smart Auto-Copy**: Automatically copies converted markdown to the clipboard upon switching active tabs (backed by cross-context delegation for Firefox stability), complete with customizable site whitelisting (e.g., `*.google.com`, `localhost:3000`) to disable execution on specific hosts.

## Webhook

Pagemark allows you to send the converted markdown and its metadata directly to any custom endpoint (e.g., your personal server, database, or automation tools like N8N, Zapier, or a custom webhook receiver).

### Request Payload

When the webhook is triggered, Pagemark sends a `POST` request with `Content-Type: application/json` and a JSON body containing the following properties:

| Field | Type | Description |
| :--- | :--- | :--- |
| `markdown` | `string` | The extracted page content converted into Markdown format. |
| `title` | `string` | The title of the page. |
| `url` | `string` | The source URL of the page. |
| `author` | `string` | The author of the webpage (if detected by the readability parser). |
| `date` | `string` | The ISO-8601 formatted timestamp of the conversion. |

Example payload:
```json
{
  "markdown": "# Article Title\n\nArticle body content...",
  "title": "Article Title",
  "url": "https://example.com/article",
  "author": "John Doe",
  "date": "2026-08-18T08:35:48.000Z"
}
```

### Local Testing

To test the webhook feature locally, you can use the built-in test server:

1. Run the test server:
   ```bash
   npm run webhook-test
   ```
   This starts a local HTTP server at `http://localhost:8080` that logs incoming payloads.

2. Open **Settings & Filters** (sliders icon) in the browser sidebar.
3. Configure the following values under **Automation & Webhook**:
   - **Webhook Target URL**: `http://localhost:8080`
   - **Custom Headers**:
     - Header: `Authorization`
     - Value: `Bearer token123`
4. Settings auto-save immediately. Return to the main view and click **Webhook** on any converted page. The test server will print the metadata and markdown preview in your terminal and respond with:
   ```json
   { "success": true, "message": "Webhook received successfully!" }
   ```

*Tip: You can also toggle **Auto-send Webhook** under **Automation & Webhook** to automatically dispatch the payload as soon as any page is converted.*

## Installation & Setup

Pagemark is built on the [Plasmo](https://docs.plasmo.com/) extension framework with React and Tailwind CSS, utilizing `defuddle-js` and `turndown` for clean HTML-to-Markdown extraction.

### 1. Clone & Install

```bash
# Clone the repository
git clone https://github.com/rafifmsn/pagemark.git
cd pagemark

# Install dependencies
npm install
```

### 2. Run in Development Mode

```bash
# For Chrome / Chromium
npm run dev

# For Firefox
npm run dev:firefox
```

This runs the Plasmo dev server and generates an active development build folder at `pagemark-extension/build/chrome-mv3-dev` (or `pagemark-extension/build/firefox-mv3-dev`).

### 3. Building for Production

To compile a minified, production-ready build:

```bash
# Build for all targets (Chrome & Firefox)
npm run build:all

# Or build individually
npm run build:chrome
npm run build:firefox
```

The production output will be generated inside the **`pagemark-extension/build/chrome-mv3-prod`** and **`pagemark-extension/build/firefox-mv3-prod`** folders, ready to be packaged or loaded unpacked for daily use.

### 4. Load the Extension in Your Browser

#### Chrome / Chromium (Chrome, Brave, Edge, Opera)

1. Navigate to **`chrome://extensions/`** (or select Extensions -> Manage Extensions).
2. Toggle the **"Developer mode"** switch in the top-right corner.
3. Click the **"Load unpacked"** button in the top-left.
4. Select the **`pagemark-extension/build/chrome-mv3-dev`** folder in this project directory.

#### Firefox

1. Navigate to **`about:debugging`** in your URL bar.
2. Click **"This Firefox"** in the left sidebar.
3. Click the **"Load Temporary Add-on..."** button.
4. Select the **`manifest.json`** inside the **`pagemark-extension/build/firefox-mv3-dev`** folder.

## Preview

![pagemark-1](./pagemark-thumb-2.jpg)
![pagemark-2](./pagemark-thumb-3.jpg)
