import { ChevronDown, Droplets, Flame, Pill, Wheat } from 'lucide-react'
import { useSimulation } from '../../hooks/useSimulation'
import type { ResourceType } from '../../types'
import { labels, resources } from '../../utils/resources'

const icons = { food: Wheat, water: Droplets, medicines: Pill, fuel: Flame }

export function ResourceSelector() {
  const { resource, setResource } = useSimulation()
  const Icon = icons[resource]

  return (
    <label className="resource-selector">
      <Icon size={15} aria-hidden="true" />
      <span aria-hidden="true">{labels[resource]}</span>
      <ChevronDown size={14} aria-hidden="true" />
      <select
        aria-label="Resource"
        value={resource}
        onChange={event => setResource(event.target.value as ResourceType)}
      >
        {resources.map(key => <option key={key} value={key}>{labels[key]}</option>)}
      </select>
    </label>
  )
}
