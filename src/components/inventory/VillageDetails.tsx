import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Village } from '../../types'
import { assess } from '../../utils/calculations'
import { duration, fmt, labels, resources, units } from '../../utils/resources'
import { RiskIndicator } from '../ui/RiskIndicator'
import { InventoryDialog } from './InventoryDialog'
import { ResourceIcon } from './StockFields'

export function VillageDetails({ village, onClose }: { village: Village, onClose: () => void }) {
  return (
    <InventoryDialog title={village.name} description={village.state} onClose={onClose}>
      <div className="inventory-body">
        <dl className="detail-facts">
          <div><dt>Population</dt><dd>{fmt(village.population)}</dd></div>
          <div><dt>Vulnerable</dt><dd>{fmt(village.vulnerablePopulation)}</dd></div>
          <div><dt>Isolation</dt><dd>{duration(village.isolationDays)}</dd></div>
        </dl>
        {resources.map(key => {
          const { available, shortage, risk, days } = assess(village, key)
          return (
            <div className="detail-stock" key={key}>
              <div className="inventory-heading">
                <h3 className="stock-name"><ResourceIcon resource={key} />{labels[key]}</h3>
                <RiskIndicator risk={risk} />
              </div>
              <dl className="detail-facts">
                <div><dt>Available</dt><dd>{fmt(available)} {units[key]}</dd></div>
                <div><dt>Daily use</dt><dd>{fmt(village.dailyConsumption[key])} {units[key]}</dd></div>
                <div><dt>Stock left</dt><dd>{duration(days)}</dd></div>
                <div><dt>Shortage</dt><dd>{fmt(shortage)} {units[key]}</dd></div>
              </dl>
            </div>
          )
        })}
      </div>
      <footer>
        <Link className="btn primary" to={`/risk?village=${encodeURIComponent(village.id)}`}>
          Open Risk Assessment <ArrowRight size={16} />
        </Link>
      </footer>
    </InventoryDialog>
  )
}
