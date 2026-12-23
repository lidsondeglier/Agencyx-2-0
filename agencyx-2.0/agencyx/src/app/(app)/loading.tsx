export default function Loading() {
  return (
    <div className="state-page" role="status" aria-live="polite">
      <div>
        <div className="spinner" />
        Carregando…
      </div>
    </div>
  );
}
