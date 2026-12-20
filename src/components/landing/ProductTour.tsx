import { ArrowUpRight, Maximize2 } from 'lucide-react'
import { useRef, useState, type KeyboardEvent } from 'react'
import { Link } from 'react-router-dom'

const screens = [
  { id: 'overview', label: 'Overview', route: '/dashboard', description: 'Resource demand and potential coverage across five demo villages.' },
  { id: 'inventory', label: 'Village Inventory', route: '/inventory', description: 'Village populations, isolation periods and local supplies.' },
  { id: 'risk', label: 'Risk Assessment', route: '/risk', description: 'Projected resource shortages and risk levels during isolation.' },
  { id: 'allocation', label: 'Smart Allocation', route: '/allocation', description: 'A proposed distribution of warehouse stock to villages in need.' },
  { id: 'comparison', label: 'Strategy Comparison', route: '/allocation#comparison', description: 'Results for Priority First, Proportional Distribution and Balanced Relief.' },
  { id: 'simulations', label: 'Saved Simulations', route: '/simulations', description: 'Workspace for retrieving previous simulation results.' },
]

function Screenshot({ screen }: { screen: typeof screens[number] }) {
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const src = `/previews/${screen.id}.webp`
  return (
    <div className="tour-frame">
      <div className="tour-toolbar">
        <span><i aria-hidden />SnowLink <span aria-hidden>/</span> {screen.label}</span>
        {state !== 'failed' && (
          <a href={src} target="_blank" rel="noopener noreferrer" aria-label="View full size in a new tab">
            <Maximize2 size={16} aria-hidden /><span>View full size</span>
          </a>
        )}
      </div>
      <div className={`tour-capture ${state}`} aria-busy={state === 'loading'}>
        {state === 'failed' ? (
          <p role="status">This preview is unavailable. <Link to={screen.route}>Open {screen.label} <ArrowUpRight size={16} aria-hidden /></Link></p>
        ) : (
          <img src={src} alt={screen.description} width="1440" height="900" loading="lazy"
            onLoad={() => setState('ready')} onError={() => setState('failed')} />
        )}
      </div>
    </div>
  )
}

export function ProductTour() {
  const [active, setActive] = useState(0)
  const tabs = useRef<HTMLDivElement>(null)

  function navigate(event: KeyboardEvent<HTMLButtonElement>) {
    const last = screens.length - 1
    let next: number
    switch (event.key) {
      case 'ArrowRight': next = active === last ? 0 : active + 1; break
      case 'ArrowLeft': next = active === 0 ? last : active - 1; break
      case 'Home': next = 0; break
      case 'End': next = last; break
      default: return
    }
    event.preventDefault()
    setActive(next)
    tabs.current?.querySelectorAll('button')[next].focus()
  }

  return (
    <section id="tour" className="home-panel home-tour" aria-labelledby="tour-title">
      <p className="home-label">Product tour</p>
      <h2 id="tour-title">From uncertainty to informed action.</h2>
      <div className="tour-tabs" role="tablist" aria-label="Dashboard previews" ref={tabs}>
        {screens.map(({ id, label }, index) => (
          <button type="button" key={id} role="tab" id={`tab-${id}`} aria-controls={`preview-${id}`}
            aria-selected={index === active} tabIndex={index === active ? 0 : -1}
            onClick={() => setActive(index)} onKeyDown={navigate}>
            {label}
          </button>
        ))}
      </div>
      {screens.map((screen, index) => (
        <div key={screen.id} id={`preview-${screen.id}`} role="tabpanel" aria-labelledby={`tab-${screen.id}`} hidden={index !== active}>
          {active === index && <Screenshot screen={screen} />}
        </div>
      ))}
      <div className="tour-caption">
        <span>Synthetic demonstration data</span>
        <Link to={screens[active].route}>Open {screens[active].label} <ArrowUpRight size={17} aria-hidden /></Link>
      </div>
    </section>
  )
}
