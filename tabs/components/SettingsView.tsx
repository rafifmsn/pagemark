import React from "react"
import type { PagemarkSettings } from "../hooks/useSettings"
import {
  RiAddLine,
  RiArrowDownSLine,
  RiCalendarLine,
  RiClipboardLine,
  RiCloseLine,
  RiCodeSSlashLine,
  RiExternalLinkLine,
  RiHeading,
  RiImageLine,
  RiLink,
  RiNodeTree,
  RiSendPlaneLine,
  RiTable2
} from "./Icons"

interface SettingsViewProps {
  toggles: PagemarkSettings
  onToggle: (key: keyof PagemarkSettings) => void
  onUpdate: (updater: (prev: PagemarkSettings) => PagemarkSettings) => void
  onAddHeader: () => void
  onHeaderChange: (index: number, field: "key" | "value", val: string) => void
  onRemoveHeader: (index: number) => void
}

interface SwitchRowProps {
  icon: React.ReactNode
  label: string
  checked: boolean
  onChange: () => void
}

function SwitchRow({ icon, label, checked, onChange }: SwitchRowProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg text-left hover:bg-accent/50 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-outline">
      <span className="flex items-center gap-2.5 text-xs text-foreground min-w-0">
        <span className="text-muted-foreground shrink-0">{icon}</span>
        <span className="truncate">{label}</span>
      </span>
      <span
        className={`relative inline-flex shrink-0 items-center rounded-full border transition-colors ${
          checked
            ? "bg-primary border-primary"
            : "bg-background border-input"
        }`}
        style={{ height: "18px", width: "32px" }}>
        <span
          className={`inline-block h-3.5 w-3.5 rounded-full transition-transform ${
            checked
              ? "translate-x-[15px] bg-primary-foreground"
              : "translate-x-[2px] bg-muted-foreground/80"
          }`}
        />
      </span>
    </button>
  )
}

export function SettingsView({
  toggles,
  onToggle,
  onUpdate,
  onAddHeader,
  onHeaderChange,
  onRemoveHeader
}: SettingsViewProps) {
  return (
    <div
      className="h-full overflow-y-auto flex flex-col gap-2.5 pr-0.5"
      data-testid="settings-view">
      <section className="rounded-xl border border-border bg-card p-2 flex flex-col gap-0.5">
        <div className="px-2.5 pt-1 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Filters &amp; Content
        </div>
        <SwitchRow
          icon={<RiImageLine className="w-3.5 h-3.5" />}
          label="Include Images"
          checked={toggles.includeImages}
          onChange={() => onToggle("includeImages")}
        />
        <SwitchRow
          icon={<RiLink className="w-3.5 h-3.5" />}
          label="Include Links"
          checked={toggles.includeLinks}
          onChange={() => onToggle("includeLinks")}
        />
        <SwitchRow
          icon={<RiCodeSSlashLine className="w-3.5 h-3.5" />}
          label="Include Code Blocks"
          checked={toggles.includeCodeBlocks}
          onChange={() => onToggle("includeCodeBlocks")}
        />
        <SwitchRow
          icon={<RiTable2 className="w-3.5 h-3.5" />}
          label="Include Tables"
          checked={toggles.includeTables}
          onChange={() => onToggle("includeTables")}
        />
      </section>

      <section className="rounded-xl border border-border bg-card p-2 flex flex-col gap-0.5">
        <div className="px-2.5 pt-1 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Front Matter Headers
        </div>
        <SwitchRow
          icon={<RiHeading className="w-3.5 h-3.5" />}
          label="Include Title"
          checked={toggles.showTitle}
          onChange={() => onToggle("showTitle")}
        />
        <SwitchRow
          icon={<RiCalendarLine className="w-3.5 h-3.5" />}
          label="Include Date"
          checked={toggles.showDate}
          onChange={() => onToggle("showDate")}
        />
        <SwitchRow
          icon={<RiExternalLinkLine className="w-3.5 h-3.5" />}
          label="Include Source URL"
          checked={toggles.showSourceUrl}
          onChange={() => onToggle("showSourceUrl")}
        />
      </section>

      <section className="rounded-xl border border-border bg-card p-2 flex flex-col gap-0.5">
        <div className="px-2.5 pt-1 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Page Map Options
        </div>
        <SwitchRow
          icon={<RiNodeTree className="w-3.5 h-3.5" />}
          label="Include Page Map"
          checked={toggles.showPageMap}
          onChange={() => onToggle("showPageMap")}
        />
        {toggles.showPageMap && (
          <div className="flex items-center justify-between gap-2 px-2.5 py-2 border-t border-border mt-1">
            <span className="text-xs text-muted-foreground">Format</span>
            <div className="relative">
              <select
                aria-label="Page Map Format"
                value={toggles.pageMapStyle || "text"}
                onChange={(e) =>
                  onUpdate((p) => ({
                    ...p,
                    pageMapStyle: e.target.value as "text" | "links"
                  }))
                }
                className="appearance-none bg-background border border-input text-foreground text-[11px] rounded-lg pl-2.5 pr-7 py-1.5 outline-none focus:border-outline">
                <option value="text">Plain Text</option>
                <option value="links">Clickable TOC</option>
              </select>
              <RiArrowDownSLine className="w-3.5 h-3.5 text-muted-foreground pointer-events-none absolute right-2 top-1/2 -translate-y-1/2" />
            </div>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-border bg-card p-2 flex flex-col gap-1">
        <div className="px-2.5 pt-1 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Automation &amp; Webhook
        </div>
        <SwitchRow
          icon={<RiClipboardLine className="w-3.5 h-3.5" />}
          label="Auto-copy on Tab Switch"
          checked={toggles.autoCopy}
          onChange={() => onToggle("autoCopy")}
        />
        <SwitchRow
          icon={<RiSendPlaneLine className="w-3.5 h-3.5" />}
          label="Auto-send Webhook"
          checked={toggles.autoWebhook}
          onChange={() => onToggle("autoWebhook")}
        />

        <div className="flex flex-col gap-1.5 px-2.5 pt-2 border-t border-border mt-1">
          <label
            htmlFor="pm-whitelist-patterns"
            className="text-[11px] text-muted-foreground font-medium">
            Whitelist URL Patterns
          </label>
          <textarea
            id="pm-whitelist-patterns"
            value={toggles.whitelist}
            onChange={(e) =>
              onUpdate((p) => ({ ...p, whitelist: e.target.value }))
            }
            placeholder="*.google.com, localhost:3000"
            rows={2}
            className="w-full text-[11px] p-2 bg-background border border-input rounded-lg text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-outline resize-none font-mono"
          />
        </div>

        <div className="flex flex-col gap-1.5 px-2.5 pt-2 pb-1">
          <label
            htmlFor="pm-webhook-url"
            className="text-[11px] text-muted-foreground font-medium">
            Webhook Target URL
          </label>
          <input
            id="pm-webhook-url"
            type="text"
            value={toggles.webhookUrl || ""}
            onChange={(e) =>
              onUpdate((p) => ({ ...p, webhookUrl: e.target.value }))
            }
            placeholder="https://your-api.com/webhook"
            className="w-full text-[11px] px-2.5 py-1.5 bg-background border border-input rounded-lg text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-outline font-mono"
          />
        </div>

        {toggles.webhookUrl && (
          <div className="flex flex-col gap-1.5 px-2.5 pt-1 pb-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-muted-foreground font-medium">
                Custom Headers
              </span>
              <button
                type="button"
                onClick={onAddHeader}
                className="inline-flex items-center gap-1 text-[11px] text-foreground hover:text-muted-foreground transition-colors">
                <RiAddLine className="w-3 h-3" />
                Add Header
              </button>
            </div>
            <div className="flex flex-col gap-1.5 max-h-28 overflow-y-auto">
              {(toggles.webhookHeaders || []).map((header, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  <input
                    type="text"
                    placeholder="Header"
                    aria-label={`Header key ${idx + 1}`}
                    value={header.key}
                    onChange={(e) => onHeaderChange(idx, "key", e.target.value)}
                    className="flex-1 min-w-0 text-[11px] px-2 py-1 bg-background border border-input rounded-md text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-outline font-mono"
                  />
                  <input
                    type="text"
                    placeholder="Value"
                    aria-label={`Header value ${idx + 1}`}
                    value={header.value}
                    onChange={(e) =>
                      onHeaderChange(idx, "value", e.target.value)
                    }
                    className="flex-1 min-w-0 text-[11px] px-2 py-1 bg-background border border-input rounded-md text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-outline font-mono"
                  />
                  <button
                    type="button"
                    aria-label={`Remove header ${idx + 1}`}
                    onClick={() => onRemoveHeader(idx)}
                    className="p-1 rounded-md text-muted-foreground hover:text-error hover:bg-accent transition-colors">
                    <RiCloseLine className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
