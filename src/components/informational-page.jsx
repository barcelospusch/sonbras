export function PageHeading({ eyebrow, title, description }) {
  return (
    <header className="page-heading">
      <p className="eyebrow">{eyebrow}</p>
      <h1>
        {title}<span className="accent">.</span>
      </h1>
      <p>{description}</p>
    </header>
  );
}

export function FeatureCard({ icon: Icon, title, children, step }) {
  return (
    <article className="guide-card">
      <div className="guide-card-heading">
        {Icon && (
          <span className="tile-icon" aria-hidden="true">
            <Icon size={23} weight="duotone" aria-hidden="true" />
          </span>
        )}
        {step && <span className="guide-card-step" aria-hidden="true">{step}</span>}
        <h3>{title}</h3>
      </div>
      <div className="guide-card-content">{children}</div>
    </article>
  );
}
