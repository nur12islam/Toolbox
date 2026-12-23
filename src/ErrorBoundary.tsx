import { Component, type ErrorInfo, type ReactNode } from 'react'

type State = { failed: boolean }

export default class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ToolBox encountered an unexpected error.', error, info)
  }

  render() {
    if (this.state.failed) {
      return (
        <main
          role="alert"
          style={{
            minHeight: '100vh',
            display: 'grid',
            placeItems: 'center',
            padding: '24px',
            background: '#060c20',
            color: '#f8fafc',
          }}
        >
          <div className="rg-glass-thick rg-panel-pad" style={{ maxWidth: 460, textAlign: 'center' }}>
            <h2>This view could not load.</h2>
            <p style={{ margin: '10px 0 18px' }}>
              Refresh the page to recover. Any files you picked stay safely on your device.
            </p>
            <button
              type="button"
              className="rg-btn rg-btn-prominent"
              onClick={() => window.location.reload()}
            >
              Reload ToolBox
            </button>
          </div>
        </main>
      )
    }
    return this.props.children
  }
}
