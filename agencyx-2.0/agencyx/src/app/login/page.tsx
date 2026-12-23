import Link from 'next/link';
import { AuthShell } from '@/components/AuthShell';
import { AuthForm } from '@/components/AuthForm';
import { loginAction } from './actions';
import { safeNext } from '@/lib/validation';

export const metadata = { title: 'Entrar — AgencyX' };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  return (
    <AuthShell title="Entrar no AgencyX" subtitle="O acesso é feito por convite. Use o e-mail e a senha da sua conta.">
      {error === 'link' && (
        <p className="form-error" role="alert">
          Esse link é inválido ou expirou. Peça um novo convite ou use “Esqueci minha senha”.
        </p>
      )}
      <AuthForm
        action={loginAction}
        submitLabel="Entrar"
        hidden={{ next: safeNext(next) }}
        fields={[
          { name: 'email', label: 'E-mail', type: 'email', autoComplete: 'email', placeholder: 'voce@agencia.com.br' },
          { name: 'password', label: 'Senha', type: 'password', autoComplete: 'current-password' },
        ]}
      />
      <p className="auth-links">
        <Link href="/forgot-password">Esqueci minha senha</Link>
      </p>
    </AuthShell>
  );
}
