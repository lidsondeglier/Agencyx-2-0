import Link from 'next/link';
import { AuthShell } from '@/components/AuthShell';
import { AuthForm } from '@/components/AuthForm';
import { forgotPasswordAction } from './actions';

export const metadata = { title: 'Recuperar senha — AgencyX' };

export default function ForgotPasswordPage() {
  return (
    <AuthShell title="Recuperar senha" subtitle="Informe seu e-mail e enviaremos um link para criar uma nova senha.">
      <AuthForm
        action={forgotPasswordAction}
        submitLabel="Enviar link"
        fields={[{ name: 'email', label: 'E-mail', type: 'email', autoComplete: 'email' }]}
      />
      <p className="auth-links">
        <Link href="/login">Voltar para o login</Link>
      </p>
    </AuthShell>
  );
}
