import { ArrowLeft, ChevronRight, MountainSnow, X } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import { navigation, settings } from './navigation'

interface SidebarProps {
  collapsed?: boolean
  close?: () => void
}

export function Sidebar({ collapsed, close }: SidebarProps) {
  const link = ({ to, label, Icon }: typeof settings) => (
    <NavLink key={to} to={to} title={collapsed ? label : undefined} onClick={close}>
      <Icon size={19} strokeWidth={1.8} aria-hidden="true" />
      <span className="side-text">{label}</span>
    </NavLink>
  )

  return (
    <div className="sidebar">
      <div className="sidebar-brand">
        <Link to="/dashboard" onClick={close} aria-label={collapsed ? 'SnowLink overview' : undefined}>
          <img src="/favicon.svg" alt="" width="42" height="42" />
          <span className="side-text">
            <strong>SnowLink</strong>{' '}
            <small>Deliver Before Disaster</small>
          </span>
        </Link>
        {close && (
          <button type="button" className="shell-toggle" aria-label="Close navigation" onClick={close}>
            <X size={20} />
          </button>
        )}
      </div>
      <nav className="side-nav" aria-label="Main navigation">
        <span className="side-group side-text">Workspace</span>
        {navigation.slice(0, 4).map(link)}
        <hr />
        <span className="side-group side-text">Review</span>
        {navigation.slice(4).map(link)}
        <hr />
        {link(settings)}
        <Link to="/" title={collapsed ? 'Back to Home' : undefined} onClick={close}>
          <ArrowLeft size={19} strokeWidth={1.8} aria-hidden />
          <span className="side-text">Back to Home</span>
        </Link>
      </nav>
      <Link className="sidebar-workspace" to="/settings" onClick={close} title="About this simulation">
        <MountainSnow aria-hidden="true" size={23} strokeWidth={1.65} />
        <span className="side-text">
          <strong>Simulation workspace</strong>
          <small>Synthetic data only</small>
        </span>
        <ChevronRight className="side-text" size={15} aria-hidden="true" />
      </Link>
    </div>
  )
}

