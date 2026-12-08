import { Loader2 } from 'lucide-react';

const VARIANT_STYLES = {
  primary:
    'bg-forest text-pure-white hover:bg-forest-dark shadow-sm border border-forest',
  secondary:
    'bg-sand text-charcoal hover:bg-sand/85 border border-sand',
  outline:
    'bg-transparent text-forest border border-forest/35 hover:border-forest hover:bg-forest/5',
  ghost:
    'bg-transparent text-charcoal hover:bg-sand/25 border border-transparent',
  danger:
    'bg-red-700 text-pure-white hover:bg-red-800 border border-red-700',
};

const SIZE_STYLES = {
  sm: 'px-3.5 py-2 text-xs rounded-lg',
  md: 'px-5 py-2.5 text-sm rounded-xl',
  lg: 'px-7 py-3.5 text-sm sm:text-base rounded-xl',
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
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={`inline-flex items-center justify-center gap-2 font-semibold tracking-wide cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
        VARIANT_STYLES[variant] || VARIANT_STYLES.primary
      } ${SIZE_STYLES[size] || SIZE_STYLES.md} ${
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
