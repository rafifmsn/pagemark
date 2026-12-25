import "@fontsource-variable/instrument-sans"
import Markdown from "markdown-to-jsx/react"
import { useEffect, useMemo, useState } from "react"
import type { CollectionItem } from "~/lib/collection"
import { PM_MESSAGES } from "~/lib/messages"
import { formatMarkdown, mergeMarkdownItems } from "~/lib/parser"
import { isRestrictedUrl, isUrlWhitelisted } from "~/lib/url"
import { ConfirmDialog } from "./components/ConfirmDialog"
import { HistoryQueueView } from "./components/HistoryQueueView"
import {
  RiAlertLine,
  RiArrowLeftLine,
  RiCheckLine,
  RiDeleteBinLine,
  RiDownload2Line,
  RiEqualizer2Line,
  RiErrorWarningLine,
  RiFileCopyLine,
  RiHistoryLine,
  RiLoader4Line,
  RiRefreshLine,
  RiSendPlaneLine
} from "./components/Icons"
import { SettingsView } from "./components/SettingsView"
import { useCollection } from "./hooks/useCollection"
import { usePageData } from "./hooks/usePageData"
import { usePagemarkSettings } from "./hooks/useSettings"

import "./style.css"

export default function MarkdownPage() {
  const { toggles, setToggles, handleToggle } = usePagemarkSettings()
  const {
    pageData,
    status,
    setStatus,
    error,
    hasHostPermission,
    requestHostPermission,
    triggerConversion
  } = usePageData()
  const {
    allItems,
    readyItems,
    quotaStatus,
    clearAll,
    removeItem,
    enqueueUrl,
    clipAllTabs
  } = useCollection()

  const [markdown, setMarkdown] = useState("")
  const [hasAutoCopied, setHasAutoCopied] = useState(false)
  const [pendingAutoCopy, setPendingAutoCopy] = useState(false)
  const [viewMode, setViewMode] = useState<"edit" | "preview">("edit")
  const [showHistory, setShowHistory] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [inspectedItem, setInspectedItem] = useState<CollectionItem | null>(
    null
  )
  const [confirmClearAll, setConfirmClearAll] = useState(false)
  const [copiedIcon, setCopiedIcon] = useState<"markdown" | "download" | null>(
    null
  )
  const [webhookSending, setWebhookSending] = useState(false)
  const [webhookStatus, setWebhookStatus] = useState<
    "success" | "error" | null
  >(null)
  const [hasAutoSentWebhook, setHasAutoSentWebhook] = useState(false)

  useEffect(() => {
    let port: any = null
    if (typeof chrome !== "undefined" && chrome.runtime?.connect) {
      port = chrome.runtime.connect({ name: "pagemark-sidepanel" })
      port.onMessage.addListener((msg: any) => {
        if (msg && msg.action === PM_MESSAGES.CLOSE) {
          window.close()
        }
      })
    }
    return () => {
      if (port) {
        port.disconnect()
      }
    }
  }, [])

  useEffect(() => {
    if (pageData) {
      setHasAutoCopied(false)
      setHasAutoSentWebhook(false)
    }
  }, [pageData])

  useEffect(() => {
    const activeSource = inspectedItem || pageData
    if (!activeSource || !activeSource.markdown) return

    const finalMd = formatMarkdown(
      activeSource.markdown,
      {
        title: activeSource.title,
        url: activeSource.url,
        date: activeSource.date ? new Date(activeSource.date) : undefined
      },
      toggles
    )

    setMarkdown(finalMd)
  }, [pageData, inspectedItem, toggles])

  const mergedCollectionMarkdown = useMemo(() => {
    if (!showHistory || readyItems.length === 0) return ""
    return mergeMarkdownItems(readyItems, toggles)
  }, [showHistory, readyItems, toggles])

  const delegateCopyToContentScript = (
    text: string,
    onSuccess: () => void,
    isAuto: boolean
  ) => {
    if (typeof chrome !== "undefined" && chrome.tabs) {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const activeTab = tabs?.[0]
        if (activeTab?.id && !isRestrictedUrl(activeTab.url || "")) {
          chrome.tabs.sendMessage(
            activeTab.id,
            { action: PM_MESSAGES.COPY_TO_CLIPBOARD, text },
            (response) => {
              if (chrome.runtime?.lastError) {
                if (isAuto) setPendingAutoCopy(true)
                return
              }
              if (response && response.success) {
                onSuccess()
              } else {
                if (isAuto) setPendingAutoCopy(true)
              }
            }
          )
        } else {
          if (isAuto) setPendingAutoCopy(true)
        }
      })
    } else {
      if (isAuto) setPendingAutoCopy(true)
    }
  }

  const copyMarkdown = (text: string, isAuto: boolean) => {
    if (!text) return

    const showSuccessStatus = () => {
      setStatus(isAuto ? "Auto-copied!" : "Copied!")
      if (isAuto) {
        setHasAutoCopied(true)
        setPendingAutoCopy(false)
      }
      setTimeout(() => setStatus(""), 2000)
    }

    if (
      typeof navigator !== "undefined" &&
      navigator.clipboard &&
      document.hasFocus()
    ) {
      navigator.clipboard
        .writeText(text)
        .then(() => {
          showSuccessStatus()
        })
        .catch(() => {
          delegateCopyToContentScript(text, showSuccessStatus, isAuto)
        })
    } else {
      delegateCopyToContentScript(text, showSuccessStatus, isAuto)
    }
  }

  const isCurrentUrlWhitelisted =
    pageData?.url && toggles.whitelist
      ? isUrlWhitelisted(pageData.url, toggles.whitelist)
      : false

  useEffect(() => {
    if (
      !inspectedItem &&
      toggles.autoCopy &&
      !isCurrentUrlWhitelisted &&
      markdown &&
      !hasAutoCopied
    ) {
      copyMarkdown(markdown, true)
    }
  }, [
    markdown,
    hasAutoCopied,
    toggles.autoCopy,
    isCurrentUrlWhitelisted,
    inspectedItem
  ])

  useEffect(() => {
    const handleFocus = () => {
      if (
        !inspectedItem &&
        toggles.autoCopy &&
        !isCurrentUrlWhitelisted &&
        pendingAutoCopy &&
        markdown &&
        !hasAutoCopied
      ) {
        copyMarkdown(markdown, true)
      }
    }
    window.addEventListener("focus", handleFocus)
    return () => window.removeEventListener("focus", handleFocus)
  }, [
    pendingAutoCopy,
    markdown,
    hasAutoCopied,
    toggles.autoCopy,
    isCurrentUrlWhitelisted,
    inspectedItem
  ])

  const triggerDownload = (content: string, filename: string) => {
    const blob = new Blob([content], { type: "text/markdown" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const handleCopy = () => {
    if (typeof navigator === "undefined" || !navigator.clipboard) {
      setStatus("Clipboard unavailable")
      setTimeout(() => setStatus(""), 2000)
      return
    }
    const textToCopy = showHistory ? mergedCollectionMarkdown : markdown
    if (!textToCopy) {
      setStatus(showHistory ? "No ready items" : "Nothing to copy")
      setTimeout(() => setStatus(""), 1500)
      return
    }
    navigator.clipboard.writeText(textToCopy).then(() => {
      setStatus("Copied!")
      setCopiedIcon("markdown")
      setTimeout(() => {
        setStatus("")
        setCopiedIcon(null)
      }, 1500)
    })
  }

  const handleDownload = () => {
    const content = showHistory ? mergedCollectionMarkdown : markdown
    if (!content) {
      setStatus(showHistory ? "No ready items" : "Nothing to download")
      setTimeout(() => setStatus(""), 1500)
      return
    }
    const activeTitle = showHistory
      ? "pagemark-collection"
      : (inspectedItem || pageData)?.title
    const filename = `${activeTitle ? activeTitle.replace(/\s+/g, "_") : "page"}.md`
    triggerDownload(content, filename)

    setStatus("Downloaded!")
    setCopiedIcon("download")
    setTimeout(() => {
      setStatus("")
      setCopiedIcon(null)
    }, 1500)
  }

  const handleCopyItem = (item: CollectionItem) => {
    if (typeof navigator === "undefined" || !navigator.clipboard) return
    const formatted = formatMarkdown(
      item.markdown,
      {
        title: item.title,
        url: item.url,
        date: item.date ? new Date(item.date) : undefined
      },
      toggles
    )
    navigator.clipboard.writeText(formatted).then(() => {
      setStatus("Copied item!")
      setTimeout(() => setStatus(""), 1500)
    })
  }

  const handleDownloadItem = (item: CollectionItem) => {
    const formatted = formatMarkdown(
      item.markdown,
      {
        title: item.title,
        url: item.url,
        date: item.date ? new Date(item.date) : undefined
      },
      toggles
    )
    const filename = `${item.title ? item.title.replace(/\s+/g, "_") : "page"}.md`
    triggerDownload(formatted, filename)
    setStatus("Downloaded!")
    setTimeout(() => setStatus(""), 1500)
  }

  const handleSendWebhook = () => {
    if (!toggles.webhookUrl) return
    const activeSource = inspectedItem || pageData
    setWebhookSending(true)
    setWebhookStatus(null)
    setStatus("Sending webhook...")
    setHasAutoSentWebhook(true)

    chrome.runtime.sendMessage(
      {
        action: PM_MESSAGES.TRIGGER_WEBHOOK,
        markdown: showHistory ? mergedCollectionMarkdown : markdown,
        title: showHistory ? "Merged Collection" : activeSource?.title,
        url: showHistory ? "" : activeSource?.url,
        author: showHistory ? "" : activeSource?.author,
        date: showHistory ? new Date().toISOString() : activeSource?.date,
        webhookUrl: toggles.webhookUrl,
        webhookHeaders: toggles.webhookHeaders
      },
      (response) => {
        setWebhookSending(false)
        if (response && response.success) {
          setWebhookStatus("success")
          setStatus("Webhook sent!")
          setTimeout(() => {
            setWebhookStatus(null)
            setStatus("")
          }, 2000)
        } else {
          setWebhookStatus("error")
          const errMsg = response?.error || "Connection failed"
          setStatus(`Webhook failed: ${errMsg}`)
          setTimeout(() => {
            setWebhookStatus(null)
            setStatus("")
          }, 3000)
        }
      }
    )
  }

  useEffect(() => {
    if (
      !inspectedItem &&
      toggles.autoWebhook &&
      toggles.webhookUrl &&
      markdown &&
      !hasAutoSentWebhook
    ) {
      handleSendWebhook()
    }
  }, [
    markdown,
    hasAutoSentWebhook,
    toggles.autoWebhook,
    toggles.webhookUrl,
    inspectedItem
  ])

  const handleHeaderChange = (
    index: number,
    field: "key" | "value",
    val: string
  ) => {
    setToggles((prev) => {
      const updatedHeaders = [...(prev.webhookHeaders || [])]
      if (updatedHeaders[index]) {
        updatedHeaders[index] = { ...updatedHeaders[index], [field]: val }
      }
      return { ...prev, webhookHeaders: updatedHeaders }
    })
  }

  const handleAddHeader = () => {
    setToggles((prev) => ({
      ...prev,
      webhookHeaders: [...(prev.webhookHeaders || []), { key: "", value: "" }]
    }))
  }

  const handleRemoveHeader = (index: number) => {
    setToggles((prev) => ({
      ...prev,
      webhookHeaders: (prev.webhookHeaders || []).filter(
        (_, idx) => idx !== index
      )
    }))
  }

  const handleHistoryToggleButton = () => {
    if (showSettings) {
      setShowSettings(false)
      return
    }
    if (inspectedItem) {
      setInspectedItem(null)
      setShowHistory(true)
      return
    }
    setShowHistory((prev) => !prev)
  }

  const handleSettingsToggle = () => {
    setShowSettings((prev) => {
      const next = !prev
      if (next) {
        setShowHistory(false)
      }
      return next
    })
  }

  const handleClearAction = () => {
    if (showHistory) {
      if (allItems.length > 0) {
        setConfirmClearAll(true)
      }
      return
    }
    setMarkdown("")
  }

  const handleConfirmDialog = () => {
    clearAll()
    setConfirmClearAll(false)
  }

  const activeText = showHistory ? mergedCollectionMarkdown : markdown
  const tokenEstimate = Math.ceil(activeText.length / 4)
  const isShowingBack = showHistory || showSettings || Boolean(inspectedItem)

  return (
    <div className="h-screen flex flex-col bg-background text-foreground overflow-hidden font-sans relative">
      <header className="px-3 py-2.5 border-b border-border bg-card flex flex-col gap-2 z-10 shrink-0 select-none">
        <div className="flex items-center gap-1.5 w-full">
          <button
            type="button"
            onClick={handleCopy}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] rounded-lg bg-primary hover:bg-primary/90 border border-primary text-primary-foreground font-semibold transition-all duration-150 active:scale-[0.98] outline-none">
            {copiedIcon === "markdown" ? (
              <RiCheckLine className="w-3.5 h-3.5 text-primary-foreground" />
            ) : (
              <RiFileCopyLine className="w-3.5 h-3.5" />
            )}
            Copy
          </button>

          <button
            type="button"
            onClick={handleHistoryToggleButton}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium rounded-lg border bg-secondary hover:bg-accent border-border text-foreground transition-all duration-150 active:scale-[0.98] outline-none">
            {isShowingBack ? (
              <RiArrowLeftLine className="w-3.5 h-3.5 text-muted-foreground" />
            ) : (
              <RiHistoryLine className="w-3.5 h-3.5 text-muted-foreground" />
            )}
            {isShowingBack ? "Back" : "History"}
          </button>

          {toggles.webhookUrl && (
            <button
              type="button"
              onClick={handleSendWebhook}
              disabled={webhookSending}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium rounded-lg bg-secondary hover:bg-accent border border-border text-foreground transition-all duration-150 active:scale-[0.98] outline-none disabled:opacity-50">
              {webhookSending ? (
                <RiLoader4Line className="w-3.5 h-3.5 animate-spin text-muted-foreground" />
              ) : webhookStatus === "success" ? (
                <RiCheckLine className="w-3.5 h-3.5 text-success" />
              ) : webhookStatus === "error" ? (
                <RiErrorWarningLine className="w-3.5 h-3.5 text-error" />
              ) : (
                <RiSendPlaneLine className="w-3.5 h-3.5 text-muted-foreground" />
              )}
              Webhook
            </button>
          )}

          <button
            type="button"
            onClick={handleDownload}
            aria-label="Download"
            title="Download"
            className="inline-flex items-center justify-center p-1.5 rounded-lg bg-secondary hover:bg-accent border border-border text-foreground transition-all duration-150 active:scale-[0.98] outline-none shrink-0">
            {copiedIcon === "download" ? (
              <RiCheckLine className="w-3.5 h-3.5 text-success" />
            ) : (
              <RiDownload2Line className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        <div className="flex items-center justify-between w-full">
          {showSettings ? (
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-[11px] font-medium text-foreground truncate">
                Settings &amp; Filters
              </span>
            </div>
          ) : showHistory ? (
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-[11px] font-medium text-foreground truncate">
                History &amp; Queue
              </span>
              <span className="text-[10px] text-muted-foreground font-mono shrink-0">
                ({allItems.length})
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-0.5 p-1 bg-background border border-border rounded-lg">
              <button
                type="button"
                onClick={() => setViewMode("edit")}
                className={`px-2.5 py-0.5 text-[11px] font-medium transition-colors rounded-md border ${
                  viewMode === "edit"
                    ? "bg-accent border-input text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}>
                Editor
              </button>
              <button
                type="button"
                onClick={() => setViewMode("preview")}
                className={`px-2.5 py-0.5 text-[11px] font-medium transition-colors rounded-md border ${
                  viewMode === "preview"
                    ? "bg-accent border-input text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}>
                Preview
              </button>
            </div>
          )}

          <div className="flex items-center gap-1">
            {!showSettings && (
              <button
                type="button"
                onClick={handleClearAction}
                aria-label={showHistory ? "Clear All" : "Clear"}
                title={showHistory ? "Clear All" : "Clear"}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-error hover:bg-accent transition-colors outline-none">
                <RiDeleteBinLine className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={() => triggerConversion()}
              aria-label="Refresh"
              title="Refresh"
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-colors outline-none">
              <RiRefreshLine className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={handleSettingsToggle}
              aria-label="Settings & Filters"
              aria-pressed={showSettings}
              title="Settings & Filters"
              className={`p-1.5 rounded-lg border transition-colors outline-none ${
                showSettings
                  ? "bg-accent border-input text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground hover:bg-accent"
              }`}>
              <RiEqualizer2Line className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {error && !showHistory && !showSettings && !inspectedItem && (
        <div className="px-3 py-2 text-xs text-error bg-error/10 border-b border-error/25 shrink-0">
          {error}
        </div>
      )}

      {inspectedItem && !showHistory && !showSettings && (
        <div className="px-3 py-1.5 text-[10px] text-muted-foreground bg-card border-b border-border flex items-center justify-between gap-2 shrink-0">
          <span className="truncate">
            Viewing saved item: {inspectedItem.title || inspectedItem.url}
          </span>
        </div>
      )}

      <main className="flex-1 min-h-0 bg-background p-2.5 relative flex flex-col">
        {showSettings ? (
          <SettingsView
            toggles={toggles}
            onToggle={handleToggle}
            onUpdate={setToggles}
            onAddHeader={handleAddHeader}
            onHeaderChange={handleHeaderChange}
            onRemoveHeader={handleRemoveHeader}
          />
        ) : showHistory ? (
          <HistoryQueueView
            clipWhitelist={toggles.clipWhitelist || ""}
            onChangeClipWhitelist={(val) =>
              setToggles((prev) => ({ ...prev, clipWhitelist: val }))
            }
            items={allItems}
            quotaStatus={quotaStatus}
            onEnqueueUrl={enqueueUrl}
            onClipAllTabs={clipAllTabs}
            onSelectItem={(item) => {
              setInspectedItem(item)
              setShowHistory(false)
            }}
            onCopyItem={handleCopyItem}
            onDownloadItem={handleDownloadItem}
            onRemoveItem={removeItem}
          />
        ) : !hasHostPermission ? (
          <div className="h-full rounded-xl border border-border bg-card flex flex-col justify-center items-center p-6 text-center select-none">
            <RiAlertLine className="w-9 h-9 text-muted-foreground mb-3" />
            <h3 className="text-foreground text-sm font-semibold mb-1">
              Access Permission Required
            </h3>
            <p className="text-xs text-muted-foreground max-w-xs leading-relaxed mb-4">
              Pagemark needs host permissions to read and convert this web
              page&apos;s content.
            </p>
            <button
              type="button"
              onClick={requestHostPermission}
              className="px-4 py-2 bg-primary hover:bg-primary/90 border border-primary text-primary-foreground rounded-lg text-xs font-semibold active:scale-[0.98] transition-all duration-150">
              Grant Access
            </button>
          </div>
        ) : viewMode === "edit" ? (
          <div className="h-full rounded-xl border border-border bg-card flex flex-col overflow-hidden">
            <textarea
              value={markdown}
              spellCheck={false}
              onChange={(e) => setMarkdown(e.target.value)}
              className="flex-1 w-full p-3 bg-transparent outline-none text-[12px] font-mono text-foreground/90 leading-relaxed resize-none placeholder:text-muted-foreground/50 overflow-y-auto"
              placeholder="Paste or write markdown here..."
            />
          </div>
        ) : (
          <div className="h-full rounded-xl border border-border bg-card flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto overflow-x-hidden p-3.5">
              <article className="md-preview prose prose-invert prose-xs text-[14px] leading-relaxed max-w-none prose-headings:text-foreground prose-headings:font-medium prose-headings:tracking-tight prose-h1:text-lg prose-h2:text-base prose-h3:text-sm prose-p:text-muted-foreground prose-a:text-foreground prose-a:underline prose-a:decoration-outline prose-a:underline-offset-2 prose-pre:bg-background prose-pre:border prose-pre:border-border prose-strong:text-foreground prose-code:text-foreground prose-code:rounded prose-li:text-muted-foreground prose-ul:marker:text-muted-foreground prose-ol:marker:text-muted-foreground prose-blockquote:border-l-outline prose-blockquote:text-muted-foreground prose-blockquote:font-normal prose-blockquote:not-italic prose-hr:border-border prose-pre:leading-none prose-p:my-0 prose-hr:my-3">
                <Markdown>{markdown}</Markdown>
              </article>
            </div>
          </div>
        )}
      </main>

      <footer className="px-3 py-1.5 border-t border-border bg-card flex items-center justify-between text-[10px] text-muted-foreground font-mono shrink-0 select-none">
        <div className="flex items-center gap-2 min-w-0">
          <span data-testid="stats-counter">
            {activeText.length.toLocaleString()} chars | ~
            {tokenEstimate.toLocaleString()} tokens
          </span>
          {status && (
            <span
              data-testid="status-badge"
              className="text-[10px] text-foreground px-1.5 py-0.5 rounded bg-muted border border-border truncate font-sans">
              {status}
            </span>
          )}
        </div>
        <div className="shrink-0">
          {showHistory ? (
            <span
              className={quotaStatus.isNearQuota ? "text-warning" : undefined}
              title="Local storage usage out of 10 MB quota">
              {quotaStatus.megabytes.toFixed(2)} / 10 MB
            </span>
          ) : null}
        </div>
      </footer>

      <ConfirmDialog
        open={confirmClearAll}
        title="Clear All Saved & Queued Items?"
        message="This will permanently remove all saved history and queued items."
        confirmLabel="Clear All"
        onConfirm={handleConfirmDialog}
        onCancel={() => setConfirmClearAll(false)}
      />
    </div>
  )
}
