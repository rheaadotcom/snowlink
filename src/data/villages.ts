import type { Village } from '../types/index.ts'

// Entirely fictional planning scenarios. The place names are for demonstration only.
export const demoVillages: Village[] = [
  {
    id: 'mana', name: 'Mana', state: 'Uttarakhand',
    population: 800, vulnerablePopulation: 160, isolationDays: 10,
    inventory: { food: 1300, water: 14400, medicines: 30, fuel: 540 },
    dailyConsumption: { food: 320, water: 2400, medicines: 4, fuel: 120 },
  },
  {
    id: 'harsil', name: 'Harsil', state: 'Uttarakhand',
    population: 750, vulnerablePopulation: 110, isolationDays: 8,
    inventory: { food: 1600, water: 19300, medicines: 21, fuel: 820 },
    dailyConsumption: { food: 300, water: 2250, medicines: 3, fuel: 125 },
  },
  {
    id: 'chitkul', name: 'Chitkul', state: 'Himachal Pradesh',
    population: 500, vulnerablePopulation: 130, isolationDays: 14,
    inventory: { food: 1200, water: 9500, medicines: 16, fuel: 650 },
    dailyConsumption: { food: 200, water: 1500, medicines: 3, fuel: 90 },
  },
  {
    id: 'nako', name: 'Nako', state: 'Himachal Pradesh',
    population: 450, vulnerablePopulation: 85, isolationDays: 10,
    inventory: { food: 1500, water: 11400, medicines: 24, fuel: 820 },
    dailyConsumption: { food: 180, water: 1350, medicines: 2, fuel: 80 },
  },
  {
    id: 'komic', name: 'Komic', state: 'Himachal Pradesh',
    population: 375, vulnerablePopulation: 62, isolationDays: 7,
    inventory: { food: 1400, water: 9000, medicines: 20, fuel: 670 },
    dailyConsumption: { food: 150, water: 1125, medicines: 2, fuel: 68 },
  },
]
