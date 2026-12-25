import React, { useState } from "react"
import type { CollectionItem } from "~/lib/collection"
import {
  RiAddLine,
  RiCheckLine,
  RiCloseLine,
  RiDeleteBinLine,
  RiDownload2Line,
  RiFileCopyLine,
  RiFilter3Line,
  RiStackLine
} from "./Icons"

interface HistoryQueueViewProps {
  clipWhitelist: string
  onChangeClipWhitelist: (val: string) => void
  items: CollectionItem[]
  quotaStatus: {
    megabytes: number
    ratio: number
    isNearQuota: boolean
  }
  onEnqueueUrl: (url: string) => Promise<{ ok: boolean; error?: string }>
  onClipAllTabs: (
    whitelist?: string
  ) => Promise<{ ok: boolean; total?: number; error?: string }>
  onSelectItem: (item: CollectionItem) => void
  onCopyItem: (item: CollectionItem) => void
  onDownloadItem: (item: CollectionItem) => void
  onRemoveItem: (id: string) => void
}

const STATUS_BADGE_CLASS: Record<CollectionItem["status"], string> = {
  queued: "bg-muted text-muted-foreground border-border",
  clipping: "bg-secondary text-foreground border-input animate-pulse",
  ready: "bg-success/10 text-success border-success/30",
  error: "bg-error/10 text-error border-error/30"
}

const STATUS_LABEL: Record<CollectionItem["status"], string> = {
  queued: "Queued",
  clipping: "Clipping",
  ready: "Ready",
  error: "Error"
}

export function HistoryQueueView({
  clipWhitelist,
  onChangeClipWhitelist,
  items,
  quotaStatus,
  onEnqueueUrl,
  onClipAllTabs,
  onSelectItem,
  onCopyItem,
  onDownloadItem,
  onRemoveItem
}: HistoryQueueViewProps) {
  const [urlInput, setUrlInput] = useState("")
  const [queueError, setQueueError] = useState("")
  const [adding, setAdding] = useState(false)
  const [clippingAll, setClippingAll] = useState(false)
  const [showWhitelist, setShowWhitelist] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!urlInput.trim() || adding) return
    setAdding(true)
    setQueueError("")
    const res = await onEnqueueUrl(urlInput)
    setAdding(false)
    if (res.ok) {
      setUrlInput("")
    } else {
      setQueueError(res.error || "Failed to queue URL.")
    }
  }

  const handleClipAll = async () => {
    if (clippingAll) return
    setClippingAll(true)
    setQueueError("")
    const res = await onClipAllTabs(clipWhitelist)
    setClippingAll(false)
    if (!res.ok) {
      setQueueError(res.error || "Failed to clip open tabs.")
    } else if (res.total === 0) {
      setQueueError("No clippable tabs found in this window.")
    }
  }

  const handleCopyClick = (e: React.MouseEvent, item: CollectionItem) => {
    e.stopPropagation()
    onCopyItem(item)
    setCopiedId(item.id)
    setTimeout(
      () => setCopiedId((prev) => (prev === item.id ? null : prev)),
      1500
    )
  }

  return (
    <div
      className="h-full flex flex-col gap-2 overflow-hidden"
      data-testid="history-view">
      <div className="rounded-xl border border-border bg-card p-2.5 flex flex-col gap-2 shrink-0">
        {quotaStatus.isNearQuota && (
          <div className="text-[10px] text-warning bg-warning/10 border border-warning/30 rounded-lg px-2.5 py-1.5">
            Storage is near the 10 MB browser limit. Clear old items to avoid
            save failures.
          </div>
        )}

        <form onSubmit={handleAddSubmit} className="flex items-center gap-1.5">
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="https://example.com/article"
            aria-label="Queue URL"
            className="flex-1 min-w-0 text-[11px] px-2.5 py-1.5 bg-background border border-input rounded-lg text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-outline font-mono"
          />
          <button
            type="submit"
            disabled={adding || !urlInput.trim()}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg bg-primary hover:bg-primary/90 border border-primary disabled:opacity-40 text-primary-foreground transition-colors shrink-0">
            <RiAddLine className="w-3.5 h-3.5" />
            Add
          </button>
        </form>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleClipAll}
            disabled={clippingAll}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium rounded-lg bg-secondary hover:bg-accent border border-border text-foreground disabled:opacity-50 transition-colors">
            <RiStackLine className="w-3.5 h-3.5 text-muted-foreground" />
            {clippingAll ? "Queuing open tabs..." : "Clip All Open Tabs"}
          </button>
          <button
            type="button"
            onClick={() => setShowWhitelist((prev) => !prev)}
            title="Skip sites matching whitelist patterns"
            className={`inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded-lg border transition-colors shrink-0 ${
              showWhitelist || clipWhitelist.trim()
                ? "bg-accent border-input text-foreground"
                : "bg-secondary hover:bg-accent border-border text-muted-foreground hover:text-foreground"
            }`}>
            <RiFilter3Line className="w-3.5 h-3.5" />
            Whitelist
          </button>
        </div>

        {showWhitelist && (
          <textarea
            value={clipWhitelist}
            onChange={(e) => onChangeClipWhitelist(e.target.value)}
            placeholder="Skip sites: *.google.com, localhost:3000"
            rows={2}
            className="w-full text-[11px] p-2 bg-background border border-input rounded-lg text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-outline resize-none font-mono"
          />
        )}

        {queueError && (
          <div className="text-[10px] text-error px-1">{queueError}</div>
        )}
      </div>

      <div className="flex-1 min-h-0 rounded-xl border border-border bg-card/50 overflow-y-auto p-1.5 flex flex-col gap-1.5">
        {items.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-4 text-muted-foreground select-none">
            <p className="text-xs font-medium text-foreground mb-1">
              No saved or queued pages yet
            </p>
            <p className="text-[11px] text-muted-foreground max-w-[230px] leading-relaxed">
              Add a URL above, right-click any link, or clip all open tabs.
            </p>
          </div>
        ) : (
          items.map((item) => {
            const isReady = item.status === "ready" && Boolean(item.markdown)
            return (
              <div
                key={item.id}
                onClick={() => {
                  if (isReady) onSelectItem(item)
                }}
                className={`group rounded-lg border border-border bg-card p-2.5 flex items-start justify-between gap-2 transition-colors ${
                  isReady
                    ? "cursor-pointer hover:bg-accent/50 hover:border-input"
                    : "opacity-85"
                }`}>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    {item.source === "queue" && item.status !== "ready" && (
                      <span
                        className={`text-[9px] font-medium px-1.5 py-0.5 rounded border shrink-0 ${
                          STATUS_BADGE_CLASS[item.status]
                        }`}>
                        {STATUS_LABEL[item.status]}
                      </span>
                    )}
                    <span className="text-xs font-medium text-foreground truncate">
                      {item.title || item.url}
                    </span>
                  </div>
                  <div className="text-[10px] text-muted-foreground font-mono truncate">
                    {item.url}
                  </div>
                  {item.status === "error" && item.error && (
                    <div className="text-[10px] text-error mt-0.5 truncate">
                      {item.error}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-0.5 shrink-0">
                  {isReady && (
                    <>
                      <button
                        type="button"
                        onClick={(e) => handleCopyClick(e, item)}
                        title="Copy item Markdown"
                        aria-label="Copy item Markdown"
                        className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent transition-colors">
                        {copiedId === item.id ? (
                          <RiCheckLine className="w-3.5 h-3.5 text-success" />
                        ) : (
                          <RiFileCopyLine className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          onDownloadItem(item)
                        }}
                        title="Download item Markdown"
                        aria-label="Download item Markdown"
                        className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent transition-colors">
                        <RiDownload2Line className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      onRemoveItem(item.id)
                    }}
                    title={
                      item.source === "queue"
                        ? "Remove from queue"
                        : "Delete item"
                    }
                    aria-label={
                      item.source === "queue"
                        ? "Remove from queue"
                        : "Delete item"
                    }
                    className="p-1 rounded-md text-muted-foreground hover:text-error hover:bg-accent transition-colors">
                    {item.source === "queue" ? (
                      <RiCloseLine className="w-3.5 h-3.5" />
                    ) : (
                      <RiDeleteBinLine className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
