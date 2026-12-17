import { useState, type FormEvent } from 'react'
import type { ResourceInventory } from '../../types'
import { resources } from '../../utils/resources'

export type Errors = Record<string, string>

function fieldError(input: HTMLInputElement, data: FormData) {
  if (input.validity.badInput) return 'Enter a valid number.'
  if (!input.value.trim()) return 'This field is required.'
  if (input.type !== 'number') return
  const value = input.valueAsNumber
  if (!Number.isFinite(value)) return 'Enter a valid number.'
  if (value < 0) return 'Enter zero or more.'
  if (value > 1_000_000_000) return 'Maximum value is 1,000,000,000.'
  if (input.step === '1' && !Number.isInteger(value)) return 'Enter a whole number.'
  if (Math.round(value * 100) / 100 !== value) return 'Use up to two decimal places.'
  if (input.name === 'population' && !value) return 'Enter at least one person.'
  if (input.name === 'vulnerablePopulation' && value > Number(data.get('population'))) {
    return 'Cannot exceed the total population.'
  }
}

export function useStockForm(save: (data: FormData) => boolean) {
  const [errors, setErrors] = useState<Errors>({})
  function validate(event: FormEvent<HTMLFormElement>) {
    const submitting = event.type === 'submit'
    if (submitting) event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const problems: Errors = {}
    let firstError: HTMLInputElement | undefined
    for (const input of form.querySelectorAll('input')) {
      const error = fieldError(input, data)
      if (error) {
        firstError ??= input
        problems[input.name] = error
      }
    }
    if (firstError) {
      if (submitting) firstError.focus()
    } else if (submitting && !save(data)) {
      problems.form = 'Check that every field has a valid value.'
    }
    setErrors(problems)
  }
  return { errors, submit: validate, recheck: Object.keys(errors).length ? validate : undefined }
}

export function readQuantities(data: FormData, daily = false): ResourceInventory {
  const values = {} as ResourceInventory
  for (const key of resources) values[key] = Number(data.get(daily ? `daily-${key}` : key))
  return values
}

