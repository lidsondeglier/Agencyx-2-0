'use client';

export default function GlobalRouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="state-page" role="alert">
      <div>
        <h1>Algo deu errado</h1>
        <p>Não foi possível carregar esta página. Tente novamente em instantes.</p>
        {error.digest && <p style={{ fontSize: 11 }}>Código: {error.digest}</p>}
        <button className="btn btn-primary" onClick={reset}>
          Tentar novamente
        </button>
      </div>
    </div>
  );
}
