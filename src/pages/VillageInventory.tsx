import { useState } from 'react'
import { Plus } from 'lucide-react'
import { VillageForm } from '../components/inventory/VillageForm'
import { VillageTable } from '../components/inventory/VillageTable'
import { WarehouseInventory } from '../components/inventory/WarehouseInventory'
import { PageHeader } from '../components/ui/PageHeader'

export default function VillageInventory() {
  const [adding, setAdding] = useState(false)
  return (
    <div className="stack">
      <PageHeader
        title="Village Inventory"
        description="Manage village supplies, consumption and warehouse stock."
        action={<button className="btn primary" onClick={() => setAdding(true)}><Plus size={18} />Add village</button>}
      />
      <WarehouseInventory />
      <VillageTable inventory />
      {adding && <VillageForm onClose={() => setAdding(false)} />}
    </div>
  )
}
