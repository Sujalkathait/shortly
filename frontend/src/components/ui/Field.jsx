import { forwardRef } from 'react'

export const Label = forwardRef(function Label({ className = '', children, ...props }, ref) {
  return (
    <label ref={ref} className={['form-label', className].filter(Boolean).join(' ')} {...props}>
      {children}
    </label>
  )
})

export const Input = forwardRef(function Input({ icon: Icon, prefix, suffix, error, className = '', ...props }, ref) {
  return (
    <span className={['field', error ? 'field-error' : '', className].filter(Boolean).join(' ')}>
      {Icon && <Icon size={17} strokeWidth={1.85} aria-hidden="true" />}
      {prefix && <span className="prefix">{prefix}</span>}
      <input ref={ref} aria-invalid={error ? 'true' : undefined} {...props} />
      {suffix}
    </span>
  )
})

export function FormField({ label, optional = false, hint, error, children, className = '' }) {
  return (
    <Label className={className}>
      <span>
        {label} {optional && <span className="muted">(optional)</span>}
      </span>
      {children}
      {hint && !error && <span className="muted small field-note">{hint}</span>}
      {error && <span className="field-err-msg" role="alert">{error}</span>}
    </Label>
  )
}
