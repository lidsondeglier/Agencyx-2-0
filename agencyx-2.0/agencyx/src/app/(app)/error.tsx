'use client';

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="state-page" role="alert">
      <div>
        <h1>Não foi possível carregar os dados</h1>
        <p>Verifique sua conexão e tente de novo. Seus dados não foram alterados.</p>
        {error.digest && <p style={{ fontSize: 11 }}>Código: {error.digest}</p>}
        <button className="btn btn-primary" onClick={reset}>
          Tentar novamente
        </button>
      </div>
    </div>
  );
}
