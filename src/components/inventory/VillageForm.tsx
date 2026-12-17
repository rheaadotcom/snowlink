import { useId } from 'react'
import { useSimulation } from '../../hooks/useSimulation'
import type { Village } from '../../types'
import { isVillage } from '../../utils/validation'
import { InventoryDialog } from './InventoryDialog'
import { EntryField, FormActions, StockFields } from './StockFields'
import { readQuantities, useStockForm } from './useStockForm'

interface VillageFormProps {
  village?: Village
  onClose: () => void
}

export function VillageForm({ village, onClose }: VillageFormProps) {
  const { villages, saveVillage } = useSimulation()
  const stateList = useId()
  const { errors, submit, recheck } = useStockForm(data => {
    const entry: Village = {
      id: village?.id ?? crypto.getRandomValues(new Uint32Array(4)).join('-'),
      name: String(data.get('name')).trim(),
      state: String(data.get('state')).trim(),
      population: Number(data.get('population')),
      vulnerablePopulation: Number(data.get('vulnerablePopulation')),
      isolationDays: Number(data.get('isolationDays')),
      inventory: readQuantities(data),
      dailyConsumption: readQuantities(data, true),
    }
    if (!isVillage(entry)) return false
    saveVillage(entry)
    onClose()
    return true
  })
  return (
    <InventoryDialog
      title={village ? 'Edit village' : 'Add village'} onClose={onClose}
      description="All fields are required. Use simulated values only."
    >
      <form onSubmit={submit} onChange={recheck} noValidate>
        <div className="inventory-body">
          <div className="village-fields">
            <EntryField name="name" label="Village name" value={village?.name} kind="text" errors={errors} />
            <EntryField name="state" label="State" value={village?.state} list={stateList} kind="text" errors={errors} />
            <datalist id={stateList}>
              {[...new Set(villages.map(item => item.state))].sort().map(state => <option key={state} value={state} />)}
            </datalist>
            <EntryField name="population" label="Total population" value={village?.population} errors={errors} />
            <EntryField name="vulnerablePopulation" label="Vulnerable population" value={village?.vulnerablePopulation} errors={errors} />
            <EntryField name="isolationDays" label="Expected isolation (days)" value={village?.isolationDays} errors={errors} />
          </div>
          <h3>Inventory &amp; consumption</h3>
          <p className="muted">Enter daily use for the entire village. Medicines use standard kits.</p>
          <StockFields inventory={village?.inventory} dailyConsumption={village?.dailyConsumption} errors={errors} />
        </div>
        <FormActions errors={errors} submitLabel={village ? 'Save changes' : 'Add village'} onClose={onClose} />
      </form>
    </InventoryDialog>
  )
}
