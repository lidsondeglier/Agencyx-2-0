import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="state-page">
      <div>
        <h1>Página não encontrada</h1>
        <p>O endereço que você acessou não existe ou foi movido.</p>
        <Link className="btn btn-primary" href="/dashboard">
          Ir para a visão geral
        </Link>
      </div>
    </div>
  );
}
