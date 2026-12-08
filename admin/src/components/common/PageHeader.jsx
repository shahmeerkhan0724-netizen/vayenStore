function PageHeader({ title, description, actions, className = '' }) {
  return (
    <div
      className={`flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between ${className}`}
    >
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-forest">{title}</h1>
        {description && (
          <p className="mt-1 text-sm text-charcoal/70">{description}</p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2.5">{actions}</div>
      )}
    </div>
  );
}

export default PageHeader;
