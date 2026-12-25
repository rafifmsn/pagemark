import React from "react"

interface ConfirmDialogProps {
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  destructive?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive = true,
  onConfirm,
  onCancel
}: ConfirmDialogProps) {
  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pm-confirm-title">
      <div className="w-full max-w-xs rounded-xl border border-input bg-popover p-4 shadow-2xl">
        <h3
          id="pm-confirm-title"
          className="text-xs font-semibold text-foreground mb-1.5">
          {title}
        </h3>
        <p className="text-[11px] text-muted-foreground leading-relaxed mb-4">
          {message}
        </p>
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-3 py-1.5 text-[11px] font-medium rounded-lg bg-secondary hover:bg-accent border border-border text-foreground transition-colors">
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-3 py-1.5 text-[11px] rounded-lg border transition-colors ${
              destructive
                ? "font-medium bg-error/20 hover:bg-error/30 border-error/40 text-error"
                : "font-semibold bg-primary hover:bg-primary/90 border-primary text-primary-foreground"
            }`}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
