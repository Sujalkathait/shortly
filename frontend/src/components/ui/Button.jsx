import { forwardRef } from 'react'
import { Spinner } from '../Loaders.jsx'

const VARIANT_CLASS = {
  primary: 'btn-primary',
  ghost: 'btn-ghost',
  outline: 'btn-outline',
  danger: 'btn-danger',
}

export const Button = forwardRef(function Button(
  { variant = 'primary', size = 'default', loading = false, disabled = false, className = '', children, type = 'button', ...props },
  ref,
) {
  const variantCls = VARIANT_CLASS[variant] || VARIANT_CLASS.primary
  const sizeCls = size === 'sm' ? 'small-btn' : size === 'lg' ? 'big' : ''
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={[variantCls, sizeCls, className].filter(Boolean).join(' ')}
      {...props}
    >
      {loading && <Spinner size={15} label="Loading" />}
      {children}
    </button>
  )
})
