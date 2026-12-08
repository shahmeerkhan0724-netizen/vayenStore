import { Link } from 'react-router-dom';

const SIZE_CLASSES = {
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-12 w-12',
};

/**
 * Brand logo using the original VAYEN STORE asset from `client/public/logo icon.webp`
 * without distortion or recreation.
 */
function BrandLogo({
  size = 'md',
  variant = 'dark',
  showWordmark = true,
  className = '',
  to = '/',
}) {
  const textColor =
    variant === 'light' ? 'text-pure-white' : 'text-forest';
  const subColor =
    variant === 'light' ? 'text-sand/85' : 'text-charcoal/60';

  const content = (
    <span className={`inline-flex items-center gap-3 select-none ${className}`}>
      <img
        src="/logo%20icon.webp"
        alt="VAYEN STORE logo"
        className={`${SIZE_CLASSES[size] || SIZE_CLASSES.md} aspect-square shrink-0 rounded-lg object-contain ring-1 ring-sand/50 bg-cream`}
      />
      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span
            className={`text-base sm:text-lg font-bold tracking-[0.18em] uppercase ${textColor}`}
          >
            VAYEN
          </span>
          <span
            className={`text-[10px] font-semibold tracking-[0.34em] uppercase mt-0.5 ${subColor}`}
          >
            STORE
          </span>
        </span>
      )}
    </span>
  );

  if (!to) {
    return content;
  }

  return (
    <Link
      to={to}
      aria-label="VAYEN STORE Home"
      className="inline-flex items-center focus-visible:rounded-lg"
    >
      {content}
    </Link>
  );
}

export default BrandLogo;
