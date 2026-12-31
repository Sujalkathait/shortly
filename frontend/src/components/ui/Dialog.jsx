import { useEffect } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { TriangleAlert, X } from 'lucide-react'
import { Button } from './Button.jsx'

export function Modal({ open, onClose, title, icon: Icon, role = 'dialog', labelledBy = 'modal-title', busy = false, children }) {
  useEffect(() => {
    if (!open) return
    const onKey = e => {
      if (e.key === 'Escape' && !busy) onClose?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, busy, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={() => !busy && onClose?.()}
        >
          <motion.div
            className="share-modal delete-modal"
            role={role}
            aria-modal="true"
            aria-labelledby={labelledBy}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.18 }}
            onClick={e => e.stopPropagation()}
          >
            <div className="card-head">
              <h2 id={labelledBy}>
                {Icon && <Icon size={18} strokeWidth={1.9} className={role === 'alertdialog' ? 'danger-icon' : ''} />} {title}
              </h2>
              <button type="button" className="icon-btn" aria-label="Close dialog" disabled={busy} onClick={() => onClose?.()}>
                <X size={17} strokeWidth={1.85} />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  busy = false,
  disabled = false,
  error = '',
  children,
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} icon={TriangleAlert} role="alertdialog" busy={busy}>
      {description && <p className="muted small">{description}</p>}
      {children}
      {error && <p className="error" role="alert">{error}</p>}
      <div className="delete-actions">
        <Button variant="ghost" disabled={busy} onClick={onClose}>{cancelLabel}</Button>
        <Button variant="danger" loading={busy} disabled={disabled} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  )
}
