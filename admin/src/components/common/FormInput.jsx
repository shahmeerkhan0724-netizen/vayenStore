function FormInput({
  label,
  error,
  hint,
  required = false,
  as = 'input',
  className = '',
  children,
  ...props
}) {
  const baseClass = `w-full rounded-xl border bg-pure-white px-3.5 py-2.5 text-sm text-charcoal placeholder:text-charcoal/40 focus:outline-none ${
    error
      ? 'border-red-400 focus:border-red-600'
      : 'border-sand/80 focus:border-forest'
  } ${className}`;

  return (
    <div className="space-y-1.5">
      {label && (
        <label className="block text-xs font-semibold uppercase tracking-wide text-charcoal/80">
          {label}
          {required && <span className="ml-1 text-red-600">*</span>}
        </label>
      )}
      {as === 'textarea' ? (
        <textarea className={baseClass} {...props} />
      ) : as === 'select' ? (
        <select className={baseClass} {...props}>
          {children}
        </select>
      ) : (
        <input className={baseClass} {...props} />
      )}
      {hint && !error && <p className="text-xs text-charcoal/60">{hint}</p>}
      {error && <p className="text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
}

export default FormInput;
