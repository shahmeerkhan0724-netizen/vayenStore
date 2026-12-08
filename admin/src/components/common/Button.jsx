import { Loader2 } from 'lucide-react';

const VARIANT_CLASSES = {
  primary: 'bg-forest text-pure-white hover:bg-forest-dark border border-forest shadow-xs',
  secondary: 'bg-sand text-charcoal hover:bg-sand/85 border border-sand',
  outline: 'bg-pure-white text-forest border border-sand hover:border-forest hover:bg-cream-light',
  ghost: 'bg-transparent text-charcoal hover:bg-cream border border-transparent',
  danger: 'bg-red-700 text-pure-white hover:bg-red-800 border border-red-700',
};

const SIZE_CLASSES = {
  xs: 'px-2.5 py-1.5 text-xs rounded-lg',
  sm: 'px-3.5 py-2 text-xs rounded-lg',
  md: 'px-4 py-2.5 text-sm rounded-xl',
  lg: 'px-6 py-3 text-sm rounded-xl',
};

function Button({
  children,
  type = 'button',
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  className = '',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-semibold cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary
      } ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

export default Button;
