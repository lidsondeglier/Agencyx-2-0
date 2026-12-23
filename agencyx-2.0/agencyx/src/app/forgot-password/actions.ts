'use server';

import { createSupabaseServer } from '@/lib/supabase/server';
import { emailSchema } from '@/lib/validation';
import type { AuthState } from '@/app/login/actions';

export async function forgotPasswordAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = emailSchema.safeParse(formData.get('email'));
  const values = { email: String(formData.get('email') ?? '').slice(0, 254) };
  if (!email.success) return { error: 'Informe um e-mail válido.', values };

  const supabase = await createSupabaseServer();
  await supabase.auth.resetPasswordForEmail(email.data);
  // Resposta idêntica exista ou não a conta (evita enumeração de usuários).
  return { message: 'Se esse e-mail estiver cadastrado, você receberá um link para criar uma nova senha.', values };
}
