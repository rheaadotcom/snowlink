import { Bookmark, Boxes, ClipboardList, LayoutGrid, Route, Settings, ShieldAlert } from 'lucide-react'

export const navigation = [
  { to: '/dashboard', label: 'Overview', Icon: LayoutGrid },
  { to: '/inventory', label: 'Village Inventory', Icon: Boxes },
  { to: '/risk', label: 'Risk Assessment', Icon: ShieldAlert },
  { to: '/allocation', label: 'Smart Allocation', Icon: Route },
  { to: '/simulations', label: 'Saved Simulations', Icon: Bookmark },
  { to: '/plans', label: 'Action Plans', Icon: ClipboardList },
]

export const settings = { to: '/settings', label: 'Settings', Icon: Settings }

