import { RefreshCw, TriangleAlert, Wrench } from 'lucide-react'
import { Component, type ReactNode } from 'react'
import { clearAppCache, healAndReload, isLoadFailure } from '../lib/selfHeal'

/** What replaces a blank page: what happened, and the two ways out. */
export function AppErrorView({ message, onReload, onRepair }: { message: string; onReload: () => void; onRepair: () => void }) {
  return (
    <main className="app-error" role="alert">
      <section className="app-error-card">
        <span className="app-error-icon" aria-hidden="true"><TriangleAlert size={30} /></span>
        <h1>Algo salió mal al abrir esta pantalla</h1>
        <p>Casi siempre se arregla recargando. Si sigue igual, «Reparar» borra la copia de la app que guarda este navegador y la baja de nuevo; tu sesión no se cierra.</p>
        <div className="app-error-actions">
          <button type="button" onClick={onReload}><RefreshCw size={18} aria-hidden="true" /> Recargar</button>
          <button type="button" className="ghost" onClick={onRepair}><Wrench size={18} aria-hidden="true" /> Reparar</button>
        </div>
        {message && <small className="app-error-detail">{message}</small>}
      </section>
    </main>
  )
}

// Catches what fails while drawing (before this, any fault left the page blank). A file that did not arrive is repaired on its own.
export default class AppErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error) {
    if (isLoadFailure(error)) void healAndReload()
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children
    return (
      <AppErrorView
        message={error.message}
        onReload={() => location.reload()}
        onRepair={() => void clearAppCache().then(() => location.reload())}
      />
    )
  }
}
