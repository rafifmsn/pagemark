import React, { Component, type ReactNode } from "react"
import MarkdownPage from "./tabs/markdown"

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
}

class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  public componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("Uncaught error in sidepanel:", error, errorInfo)
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="p-4 bg-background text-foreground h-screen flex flex-col justify-center items-center font-sans">
          <div className="w-full max-w-md p-5 rounded-xl border border-error/30 bg-card shadow-2xl">
            <h1 className="text-sm font-semibold text-error mb-2">
              Sidepanel Render Crash
            </h1>
            <p className="text-xs text-muted-foreground mb-4">
              An unexpected rendering error occurred in the Side Panel:
            </p>
            <textarea
              readOnly
              value={`${this.state.error?.name}: ${this.state.error?.message}\n\nStack:\n${this.state.error?.stack}`}
              className="w-full h-48 p-3 bg-background border border-input rounded-lg text-[10px] font-mono text-muted-foreground leading-relaxed outline-none resize-none"
            />
            <button
              onClick={() => window.location.reload()}
              className="mt-4 w-full px-4 py-2 bg-primary hover:bg-primary/90 border border-primary text-primary-foreground rounded-lg text-xs font-semibold transition-colors">
              Reload Side Panel
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

export default function SidePanelIndex() {
  return (
    <ErrorBoundary>
      <MarkdownPage />
    </ErrorBoundary>
  )
}
