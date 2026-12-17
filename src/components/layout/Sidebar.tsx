import { ChevronRight, MountainSnow, X } from 'lucide-react'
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
        <Link to="/" onClick={close} aria-label="SnowLink overview">
          <img src="/favicon.svg" alt="" width="42" height="42" />
          <span className="side-text">
            <strong>SnowLink</strong>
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
        {navigation.map(link)}
        <hr />
        <span className="side-group side-text">System</span>
        {link(settings)}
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

