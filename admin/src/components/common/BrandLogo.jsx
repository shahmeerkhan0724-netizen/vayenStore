function BrandLogo({ size = 'md', variant = 'dark', collapsed = false, className = '' }) {
  const imgSizes = {
    sm: 'h-8 w-8',
    md: 'h-9 w-9',
    lg: 'h-12 w-12',
  };

  const titleColor = variant === 'light' ? 'text-pure-white' : 'text-forest';
  const subColor = variant === 'light' ? 'text-sand/85' : 'text-charcoal/60';

  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      <img
        src="/logo%20icon.webp"
        alt="VAYEN STORE logo"
        className={`${imgSizes[size] || imgSizes.md} aspect-square shrink-0 rounded-lg object-contain bg-cream ring-1 ring-sand/50`}
      />
      {!collapsed && (
        <div className="flex flex-col leading-none">
          <span className={`text-sm font-bold tracking-[0.2em] uppercase ${titleColor}`}>
            VAYEN
          </span>
          <span className={`mt-0.5 text-[10px] font-semibold tracking-[0.28em] uppercase ${subColor}`}>
            ADMIN
          </span>
        </div>
      )}
    </div>
  );
}

export default BrandLogo;
