import { useState } from 'react'
import { PencilLine } from 'lucide-react'
import { useSimulation } from '../../hooks/useSimulation'
import { fmt, labels, resources, units } from '../../utils/resources'
import { isInventory } from '../../utils/validation'
import { InventoryDialog } from './InventoryDialog'
import { FormActions, ResourceIcon, StockFields } from './StockFields'
import { readQuantities, useStockForm } from './useStockForm'
import './inventory.css'

function WarehouseForm({ onClose }: { onClose: () => void }) {
  const { warehouse, saveWarehouse } = useSimulation()
  const { errors, submit, recheck } = useStockForm(data => {
    const stock = readQuantities(data)
    if (!isInventory(stock)) return false
    saveWarehouse(stock)
    onClose()
    return true
  })
  return (
    <InventoryDialog title="Edit warehouse stock" description="Enter all four stock levels for this simulation." onClose={onClose}>
      <form onSubmit={submit} onChange={recheck} noValidate>
        <div className="inventory-body">
          <StockFields warehouse inventory={warehouse} errors={errors} />
        </div>
        <FormActions errors={errors} submitLabel="Save changes" onClose={onClose} />
      </form>
    </InventoryDialog>
  )
}

export function WarehouseInventory() {
  const [editing, setEditing] = useState(false)
  const { warehouse } = useSimulation()
  return (
    <section className="stock-section" aria-labelledby="warehouse-title">
      <div className="inventory-heading">
        <h2 id="warehouse-title">Central Warehouse</h2>
        <button className="btn" onClick={() => setEditing(true)}><PencilLine size={16} />Edit stock</button>
      </div>
      <dl className="warehouse-cards">
        {resources.map(key => (
          <div key={key} className="card">
            <dt className="stock-name"><ResourceIcon resource={key} />{labels[key]}</dt>
            <dd>{fmt(warehouse[key])} <span>{units[key]}</span></dd>
          </div>
        ))}
      </dl>
      {editing && <WarehouseForm onClose={() => setEditing(false)} />}
    </section>
  )
}
