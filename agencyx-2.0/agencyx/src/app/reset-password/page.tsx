import { redirect } from 'next/navigation';
import { AuthShell } from '@/components/AuthShell';
import { AuthForm } from '@/components/AuthForm';
import { createSupabaseServer } from '@/lib/supabase/server';
import { resetPasswordAction } from './actions';

export const metadata = { title: 'Definir senha — AgencyX' };

export default async function ResetPasswordPage() {
  const supabase = await createSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login?error=link');

  return (
    <AuthShell title="Defina sua senha" subtitle="Escolha uma senha com pelo menos 8 caracteres para acessar o AgencyX.">
      <AuthForm
        action={resetPasswordAction}
        submitLabel="Salvar senha e entrar"
        fields={[
          { name: 'password', label: 'Nova senha', type: 'password', autoComplete: 'new-password' },
          { name: 'confirm', label: 'Repita a senha', type: 'password', autoComplete: 'new-password' },
        ]}
      />
    </AuthShell>
  );
}
