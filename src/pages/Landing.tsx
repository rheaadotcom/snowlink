import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, ClipboardCheck, Code2, ListChecks,
  Menu, PackageSearch, Route, Snowflake, X,
} from 'lucide-react'
import { Hero, Features } from '../components/landing/Highlights'
import { ProductTour } from '../components/landing/ProductTour'
import '../components/landing/landing.css'

const repo = 'https://github.com/rheaadotcom/snowlink'
const sections = [
  ['platform', 'Platform'], ['features', 'Features'], ['how-it-works', 'How It Works'], ['architecture', 'Architecture'],
]

const workflow = [
  { title: 'Assess community inventory.', Icon: PackageSearch, body: 'Record supplies and daily use for each village. Check the central warehouse stock.' },
  { title: 'Simulate winter isolation.', Icon: Snowflake, body: 'Choose how long roads might stay closed. See which supplies could run out first.' },
  { title: 'Optimize relief allocation.', Icon: Route, body: 'Compare three strategies. Check how much each village would receive and what it would still need.' },
  { title: 'Review and save recommendations.', Icon: ClipboardCheck, body: 'Coordinators review the reasoning, approve a plan and save it before taking action.' },
]

const services = [
  { id: 'amplify', name: 'AWS Amplify', body: 'Hosts the React app and delivers it to the coordinator’s browser.' },
  { id: 'gateway', name: 'Amazon API Gateway', body: 'Receives API requests from the app and invokes Lambda.' },
  { id: 'lambda', name: 'AWS Lambda', body: 'Calculates resource risk, compares allocations and handles simulation saves and lookups.' },
  { id: 'dynamodb', name: 'Amazon DynamoDB', body: 'Stores the simulation snapshots that Lambda writes and reads by ID.' },
]

function Brand() {
  return (
    <a className="home-brand" href="#top" aria-label="SnowLink home">
      <img src="/favicon.svg" width="40" height="40" alt="" />SnowLink
    </a>
  )
}

function Navigation() {
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)

  return (
    <header className="home-header" onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
    }} onKeyDown={event => {
      if (open && event.key === 'Escape') {
        setOpen(false)
        toggle.current?.focus()
      }
    }}>
      <Brand />
      <button ref={toggle} className="home-menu" type="button" aria-controls="home-nav" aria-expanded={open}
        onClick={() => setOpen(!open)} aria-label={open ? 'Close menu' : 'Open menu'}>
        {open ? <X aria-hidden /> : <Menu aria-hidden />}
      </button>
      <nav aria-label="Main" id="home-nav" className={open ? 'is-open' : ''} onClick={() => setOpen(false)}>
        {sections.map(([id, label]) => <a href={`#${id}`} key={id}>{label}</a>)}
        <a href={repo} target="_blank" rel="noopener noreferrer">GitHub <ArrowUpRight size={15} aria-hidden /></a>
      </nav>
      <Link className="home-button citron" to="/dashboard">Launch Dashboard <ArrowUpRight size={18} aria-hidden /></Link>
    </header>
  )
}

function Platform() {
  return (
    <>
      <section className="home-panel home-facts" id="platform" aria-label="Platform capabilities">
        <dl>
          <div><dt>Resource categories</dt><dd>4</dd></div>
          <div><dt>Allocation strategies</dt><dd>3</dd></div>
          <div><dt>Integrated AWS services</dt><dd>4</dd></div>
          <div><dt>Explainable recommendations</dt><dd><ListChecks size={28} aria-hidden /><span className="sr-only">Included</span></dd></div>
        </dl>
      </section>
      <section className="home-panel home-story" aria-labelledby="problem-heading">
        <div className="story-photo">
          <img loading="lazy" width="900" height="600" src="/winter/village.webp" alt="Illustration of a road winding through snow toward Himalayan homes" />
        </div>
        <div className="story-copy">
          <p className="home-label">The challenge</p>
          <h2 id="problem-heading">Winter is unpredictable. Preparedness <span>shouldn't be.</span></h2>
          <p>When snow closes the only road into a village, the supplies already there have to last until it reopens.</p>
          <p>One community may run out of medicine in days. Another may need fuel to keep homes warm. With limited stock and a narrowing delivery window, coordinators have to decide what to send and where to send it first.</p>
        </div>
      </section>
    </>
  )
}

function Workflow() {
  return (
    <section className="home-panel home-workflow" id="how-it-works" aria-labelledby="workflow-title">
      <h2 id="workflow-title">How It Works</h2>
      <ol>
        {workflow.map(({ title, body, Icon }, index) => (
          <li key={title}>
            <div aria-hidden="true"><strong>0{index + 1}</strong><Icon size={24} /><ArrowRight className="step-arrow" size={20} /></div>
            <h3>{title}</h3>
            <p>{body}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}

function Architecture() {
  return (
    <section className="home-panel home-architecture" id="architecture" aria-labelledby="architecture-title">
      <p className="home-label">Architecture</p>
      <h2 id="architecture-title">Human-centered preparedness.<br /> Powered by AWS.</h2>
      <ol>
        {services.map(({ id, name, body }) => (
          <li key={id}>
            <div>
              <img src={`/aws/${id}.svg`} width="64" height="64" loading="lazy" alt="" />
              <ArrowRight size={20} aria-hidden />
            </div>
            <h3>{name}</h3>
            <p>{body}</p>
          </li>
        ))}
      </ol>
      <p className="architecture-return"><ArrowLeft size={19} aria-hidden />Lambda returns results through API Gateway to the browser.</p>
      <p>In local mode, the browser runs the calculations. Cloud simulation storage requires API mode.</p>
    </section>
  )
}

function Impact() {
  return (
    <section className="home-panel home-story home-impact" aria-labelledby="impact-title">
      <div className="story-copy">
        <p className="home-label">Community impact</p>
        <h2 id="impact-title">Technology that puts communities first.</h2>
        <p>Would sharing supplies more widely leave a village with an urgent need? SnowLink helps coordinators see those gaps, weigh fairness against urgency and explain their decisions before a road closes.</p>
        <p>SnowLink is a decision-support prototype using synthetic data. All images are illustrative.</p>
      </div>
      <div className="story-photo">
        <img loading="lazy" width="1200" height="800" src="/winter/community.webp" alt="Illustration of three neighbors discussing a map together" />
      </div>
    </section>
  )
}

function Closing() {
  return (
    <section className="home-panel home-closing" aria-labelledby="closing-title">
      <Snowflake className="closing-flake" strokeWidth={1.3} aria-hidden />
      <h2 id="closing-title">Deliver before disaster.</h2>
      <p>A smarter approach to winter relief preparedness.</p>
      <div className="home-actions">
        <Link className="home-button citron" to="/dashboard">Launch SnowLink <ArrowUpRight size={19} aria-hidden /></Link>
        <a className="home-button border-button" href={repo} target="_blank" rel="noopener noreferrer">
          <Code2 size={19} aria-hidden /> View Source Code
        </a>
      </div>
    </section>
  )
}

function Footer() {
  return (
    <footer className="home-footer">
      <div>
        <div><Brand /><p>Deliver Before Disaster</p></div>
        <nav aria-label="Footer">
          {sections.map(([id, label]) => <a href={`#${id}`} key={id}>{label}</a>)}
          <a href={repo} target="_blank" rel="noopener noreferrer">GitHub <ArrowUpRight size={15} aria-hidden /></a>
        </nav>
        <a href="#top" aria-label="Back to top"><ArrowUp size={21} aria-hidden /></a>
      </div>
      <div>
        <p>Built for WeMakeDevs × AWS Winter Hacks</p>
        <p>Powered by Amazon Web Services</p>
        <p>Prototype with synthetic data only</p>
      </div>
    </footer>
  )
}

export default function Landing() {
  useEffect(() => {
    document.title = 'SnowLink — Deliver Before Disaster'
    const target = document.getElementById(window.location.hash.slice(1))
    if (target) target.scrollIntoView({ behavior: 'instant' })
    else window.scrollTo({ top: 0, behavior: 'instant' })
  }, [])

  return (
    <div className="landing" id="top">
      <a className="home-skip" href="#intro">Skip to content <ArrowDown size={16} aria-hidden /></a>
      <Navigation />
      <main id="intro">
        <Hero />
        <Platform />
        <Features />
        <ProductTour />
        <Workflow />
        <Architecture />
        <Impact />
        <Closing />
      </main>
      <Footer />
    </div>
  )
}
