import { useId } from 'react'
import type { Errors } from './useStockForm'
import { Droplets, Flame, Pill, Wheat } from 'lucide-react'
import type { ResourceInventory, ResourceType } from '../../types'
import { labels, resources, units } from '../../utils/resources'

const icons = { food: Wheat, water: Droplets, medicines: Pill, fuel: Flame }

export function ResourceIcon({ resource }: { resource: ResourceType }) {
  const Icon = icons[resource]
  return <span className={`resource-icon resource-${resource}`}><Icon size={19} aria-hidden /></span>
}

interface EntryFieldProps {
  name: string
  label: string
  value?: string | number
  errors: Errors
  kind?: 'text' | 'whole' | 'quantity'
  list?: string
  unit?: string
}

export function EntryField({ name, label, value, errors, kind = 'whole', list, unit }: EntryFieldProps) {
  const errorId = useId()
  const error = errors[name]
  return (
    <label className="inventory-entry">
      <span className={unit ? 'sr-only' : undefined}>{label}</span>
      <span className="inventory-input">
        <input
          name={name} aria-label={label} className="field" defaultValue={value} required list={list}
          type={kind === 'text' ? 'text' : 'number'}
          maxLength={kind === 'text' ? 80 : undefined}
          min={kind === 'text' ? undefined : Number(name === 'population')}
          max={kind === 'text' ? undefined : 1_000_000_000}
          step={kind === 'text' ? undefined : kind === 'whole' ? 1 : 0.01}
          inputMode={kind === 'text' ? 'text' : kind === 'whole' ? 'numeric' : 'decimal'}
          aria-invalid={!!error} aria-describedby={error ? errorId : undefined}
        />
        {unit && <span aria-hidden>{unit}</span>}
      </span>
      {error && <span className="entry-error" id={errorId}>{error}</span>}
    </label>
  )
}

interface StockFieldsProps {
  inventory?: ResourceInventory
  dailyConsumption?: ResourceInventory
  warehouse?: boolean
  errors: Errors
}

export function StockFields({ inventory, dailyConsumption, warehouse, errors }: StockFieldsProps) {
  return (
    <div className={warehouse ? 'stock-fields warehouse-fields' : 'stock-fields'}>
      <div className="stock-labels muted">
        <span>Resource</span>
        <span>Available</span>
        {!warehouse && <span>Daily use</span>}
      </div>
      {resources.map(key => (
        <div key={key}>
          <div className="stock-name"><ResourceIcon resource={key} />{labels[key]}</div>
          <EntryField
            name={key} label={`Available ${labels[key]} (${units[key]})`} unit={units[key]}
            errors={errors} kind={key === 'medicines' ? 'whole' : 'quantity'} value={inventory?.[key]}
          />
          {!warehouse && (
            <EntryField
              name={`daily-${key}`} label={`Daily ${labels[key]} consumption (${units[key]})`}
              unit={units[key]} errors={errors} kind="quantity" value={dailyConsumption?.[key]}
            />
          )}
        </div>
      ))}
    </div>
  )
}

export function FormActions({ submitLabel, errors, onClose }: {
  submitLabel: string
  errors: Errors
  onClose: () => void
}) {
  return (
    <footer>
      {Object.keys(errors).length > 0 && (
        <span className="entry-error" role="alert">{errors.form ?? 'Check the highlighted fields.'}</span>
      )}
      <button type="button" className="btn" onClick={onClose}>Cancel</button>
      <button className="btn primary" type="submit">{submitLabel}</button>
    </footer>
  )
}
