"use client";

export function CatalogUnavailable({ inline = false }: { inline?: boolean }) {
  const Tag = inline ? "div" : "main";

  return (
    <Tag
      id={inline ? undefined : "main"}
      className="empty-state catalog-unavailable"
    >
      <div>
        <h2>Shop temporarily unavailable.</h2>
        <p role="status">
          We can’t verify prices right now. Your saved bag will be here when you
          retry.
        </p>
        <button
          type="button"
          className="btn"
          onClick={() => window.location.reload()}
        >
          Try again
        </button>
      </div>
    </Tag>
  );
}
