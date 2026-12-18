import { useEffect, useState, type ReactNode } from 'react'
import { SimulationContext } from '../hooks/useSimulation'
import { demo, localSimulation } from '../services/simulation'
import type { Scenario } from '../types/allocation'
import type { ResourceType, Simulation, Village } from '../types'
import { isInventory, isVillage } from '../utils/validation'

export function SimulationProvider({ children }: { children: ReactNode }) {
  const [{ data, warning }, setSnapshot] = useState(localSimulation.load)
  const [resource, setResource] = useState<ResourceType>('food')
  const [scenario, setScenario] = useState<Scenario>()
  const [notice, setNotice] = useState<{ text: string }>()
  const { villages } = data
  const notify = (text: string) => setNotice({ text })

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(undefined), 3500)
    return () => clearTimeout(timer)
  }, [notice])

  function commit(next: Simulation, message: string) {
    setScenario(undefined)
    const error = localSimulation.save(next)
    setSnapshot({ data: next, warning: error })
    if (!error) notify(message)
  }

  function saveVillage(village: Village) {
    if (!isVillage(village)) return notify('Check village details and resource quantities.')
    const exists = villages.some(item => item.id === village.id)
    const updated = exists ? villages.map(item => item.id === village.id ? village : item) : [...villages, village]
    commit({ ...data, villages: updated }, exists ? 'Village updated' : 'Village added')
  }

  return (
    <SimulationContext.Provider value={{
      ...data, resource, scenario, setScenario, saveVillage, notify,
      setResource: selected => {
        setResource(selected)
        if (selected !== resource) setScenario(undefined)
      },
      deleteVillage: id => commit({ ...data, villages: villages.filter(v => v.id !== id) }, 'Village deleted'),
      saveWarehouse: warehouse => {
        if (!isInventory(warehouse)) return notify('Check warehouse quantities.')
        commit({ ...data, warehouse }, 'Warehouse updated')
      },
      reset: () => {
        setResource('food')
        commit(demo, 'Demo data restored')
      },
    }}>
      {children}
      <div role="status" className="fixed bottom-5 left-1/2 z-50 w-max max-w-[92vw] -translate-x-1/2 rounded-xl bg-zinc-900 px-5 py-3 text-sm text-white shadow-lg empty:hidden">
        {warning || notice?.text}
        {warning && <button className="ml-3 underline" onClick={() => setSnapshot({ data, warning: '' })}>Dismiss</button>}
      </div>
    </SimulationContext.Provider>
  )
}
