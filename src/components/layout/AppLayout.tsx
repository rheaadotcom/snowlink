import { ChevronRight, Database, FlaskConical, Menu, PanelLeft } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { EngineBadge } from '../ui/EngineStatus'
import { Sidebar } from './Sidebar'
import { navigation, settings } from './navigation'
import './layout.css'

export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const drawer = useRef<HTMLDialogElement>(null)
  const { pathname } = useLocation()
  const route = pathname.replace(/\/+$/, '') || '/'
  const currentPage = [...navigation, settings].find(item => item.to === route)?.label
  const localView = route === '/dashboard' || route === '/inventory'

  useEffect(() => {
    window.scrollTo(0, 0)
    document.title = currentPage ? currentPage + ' · SnowLink' : 'SnowLink'
    drawer.current?.close()
  }, [currentPage])

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)')
    const closeDrawer = () => drawer.current?.close()
    desktop.addEventListener('change', closeDrawer)
    return () => desktop.removeEventListener('change', closeDrawer)
  }, [])

  return (
    <div className={collapsed ? 'app-shell minimized' : 'app-shell'}>
      <a className="skip-navigation" href="#content">Skip to content</a>
      <aside id="side-panel"><Sidebar collapsed={collapsed} /></aside>
      <dialog
        ref={drawer}
        id="mobile-navigation"
        aria-label="Navigation"
        onClick={event => {
          if (event.target === event.currentTarget) drawer.current?.close()
        }}
      >
        <Sidebar close={() => drawer.current?.close()} />
      </dialog>
      <div className="workspace">
        <header className="workspace-bar">
          <button
            type="button"
            className="shell-toggle toggle-desktop"
            aria-controls="side-panel"
            aria-expanded={!collapsed}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={() => setCollapsed(!collapsed)}
          >
            <PanelLeft size={19} strokeWidth={1.75} />
          </button>
          <button
            type="button"
            className="shell-toggle toggle-mobile"
            onClick={() => drawer.current?.showModal()}
            aria-label="Open navigation"
            aria-haspopup="dialog"
            aria-controls="mobile-navigation"
          >
            <Menu size={22} />
          </button>
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link to="/dashboard">
              <span>Workspace</span>
              <span><img src="/favicon.svg" width="25" height="25" alt="" />SnowLink</span>
            </Link>
            <ChevronRight size={14} aria-hidden="true" />
            <span aria-current="page">{currentPage}</span>
          </nav>
          <div className="workspace-status">
            {localView && <EngineBadge source="browser" />}
            <span className="workspace-storage">
              <Database size={15} aria-hidden />
              {route === '/simulations' ? 'ID history in this browser' : 'Browser inventory'}
            </span>
          </div>
          <Link className="mode-link" to="/settings" title="View simulation settings">
            <FlaskConical aria-hidden="true" size={15} strokeWidth={1.9} />
            Simulation Mode
          </Link>
        </header>
        <main id="content" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}

