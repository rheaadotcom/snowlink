import { ArrowDown, ArrowUpRight, CircleAlert, Cloud, Database, Snowflake, Wheat } from 'lucide-react'
import { Link } from 'react-router-dom'
import { demoVillages } from '../../data/villages'
import { demoWarehouse } from '../../data/warehouse'
import { compareStrategies, strategyLabels } from '../../utils/allocation'
import { allocation, assess, overallRisk } from '../../utils/calculations'
import { fmt, percent } from '../../utils/resources'

// Always preview the original demo, independent of this browser’s inventory edits.
const food = allocation(demoVillages, demoWarehouse, 'food')
const critical = demoVillages.filter(village => overallRisk(village) === 'Critical')
const comparisons = compareStrategies(demoVillages, {
  resource: 'food', stock: food.stock, isolationDays: null, strategy: 'priority', target: 25,
})
const village = demoVillages[0]
const shortfall = assess(village, 'food')

function DemoCoverage() {
  return (
    <aside className="hero-metrics" aria-label="Synthetic demonstration scenario">
      <div className="hero-coverage">
        <div className="coverage-heading"><Wheat size={18} aria-hidden />Food coverage</div>
        <div className="hero-ring">
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle cx="60" cy="60" r="54" />
            <circle cx="60" cy="60" r="54" pathLength="100" strokeDasharray={`${food.coverage ?? 0} 100`} />
          </svg>
          <strong>{percent(food.coverage)}</strong>
          <span>Demo data</span>
        </div>
        <dl>
          <div><dt>Warehouse stock</dt><dd>{fmt(food.stock)} kg</dd></div>
          <div><dt>Total shortage</dt><dd>{fmt(food.shortage)} kg</dd></div>
        </dl>
      </div>
      <div className="hero-alert">
        <span><CircleAlert size={22} aria-hidden /></span>
        <div><strong>{critical.length} critical villages</strong><p>Urgent review needed</p></div>
      </div>
    </aside>
  )
}

export function Hero() {
  return (
    <section className="home-panel home-hero" aria-labelledby="hero-title">
      <div className="hero-text">
        <p className="home-label">Preparedness for every community</p>
        <h1 id="hero-title">No community<br /> left behind<br /> this winter.</h1>
        <p>SnowLink helps relief coordinators anticipate winter shortages, prioritize vulnerable communities and intelligently distribute limited supplies before isolation becomes a crisis.</p>
        <div className="home-actions">
          <Link className="home-button violet" to="/dashboard">Explore SnowLink <ArrowUpRight size={19} aria-hidden /></Link>
          <a className="home-button border-button" href="#how-it-works">How It Works <ArrowDown size={17} aria-hidden /></a>
        </div>
      </div>
      <div className="hero-visual">
        <Snowflake className="hero-flake" strokeWidth={1.8} aria-hidden />
        <img src="/winter/coordinator.webp" width="1254" height="1254" fetchPriority="high"
          alt="Illustration of a winter relief coordinator in an orange parka reviewing a tablet" />
        <DemoCoverage />
      </div>
    </section>
  )
}

export function Features() {
  return (
    <section className="home-panel home-features" id="features" aria-labelledby="features-title">
      <h2 className="sr-only" id="features-title">Features</h2>
      <article className="feature-stock">
        <div>
          <h3>Anticipate shortages.</h3>
          <p>Estimate food, water, medicine and fuel shortages.</p>
        </div>
        <img src="/previews/risk.webp" alt="Risk Assessment in the SnowLink demo" width="1440" height="900" loading="lazy" />
      </article>
      <article className="feature-risk">
        <h3>Understand community vulnerability.</h3>
        <p>Identify communities with urgent resource needs.</p>
        <div className="feature-priority">
          <strong>Demo villages at critical risk</strong>
          {critical.map(item => (
            <div key={item.id}><CircleAlert size={17} aria-hidden /> {item.name} <span>{item.vulnerablePopulation} vulnerable residents</span></div>
          ))}
        </div>
      </article>
      <article className="feature-allocation">
        <img loading="lazy" width="1200" height="800" src="/winter/supplies.webp" alt="Illustration of volunteers packing lentils and other supplies for winter" />
        <div>
          <h3>Allocate with intelligence.</h3>
          <p>Distribute limited supplies using transparent prioritization.</p>
        </div>
      </article>
      <article className="feature-comparison">
        <div>
          <h3>Compare different strategies.</h3>
          <p>Explore Priority First, Proportional Distribution and Balanced Relief.</p>
        </div>
        <div className="strategy-chart">
          <strong>Villages assisted in the food demo</strong>
          {comparisons.map(({ scenario, assisted, rows }) => (
            <div key={scenario.strategy}>
              <span>{strategyLabels[scenario.strategy]}</span><b>{assisted} of {rows.length}</b>
              <div><i style={{ width: `${assisted / rows.length * 100}%` }} /></div>
            </div>
          ))}
        </div>
      </article>
      <article className="feature-duration">
        <div>
          <h3>Prepare for uncertainty.</h3>
          <p>Simulate different winter isolation durations and resource availability.</p>
        </div>
        <div className="duration-demo">
          <Snowflake size={22} aria-hidden />
          <span>{village.name} · Food demo</span>
          <strong>{village.isolationDays} days</strong>
          <p>of isolation</p>
          <p>{fmt(shortfall.shortage)} kg short</p>
        </div>
      </article>
      <article className="feature-history">
        <div>
          <h3>Preserve planning history.</h3>
          <p>Save and retrieve simulation results through DynamoDB.</p>
        </div>
        <div className="history-icons"><Cloud aria-hidden /><span /><Database aria-hidden /></div>
        <small>Available in API mode</small>
      </article>
    </section>
  )
}
