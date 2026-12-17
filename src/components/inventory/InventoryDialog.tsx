import { useLayoutEffect, useId, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

interface InventoryDialogProps {
  title: string
  description: string
  onClose: () => void
  children: ReactNode
}

export function InventoryDialog({ title, description, onClose, children }: InventoryDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useId()

  useLayoutEffect(() => {
    const element = dialog.current!
    element.showModal()
    element.querySelector('input')?.focus()
    return () => element.close()
  }, [])

  return (
    <dialog className="inventory-dialog" ref={dialog} aria-labelledby={heading} onCancel={onClose}>
      <header>
        <div>
          <h2 id={heading}>{title}</h2>
          <p className="muted">{description}</p>
        </div>
        <button type="button" className="inventory-icon" aria-label="Close" onClick={onClose}>
          <X size={19} />
        </button>
      </header>
      {children}
    </dialog>
  )
}
