export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`brand${compact ? " brand--compact" : ""}`}>
      <span className="brand__mark" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path d="M12 2 4.5 6v6c0 4.7 3.2 8.9 7.5 10 4.3-1.1 7.5-5.3 7.5-10V6L12 2Z" />
          <path d="m8.7 12 2.1 2.1 4.6-5" />
        </svg>
      </span>
      <span>
        <strong>AI EDU</strong>
        {!compact && <small>Akıllı Eğitim Platformu</small>}
      </span>
    </div>
  );
}
