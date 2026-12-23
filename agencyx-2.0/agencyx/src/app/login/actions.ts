'use server';

import { redirect } from 'next/navigation';
import { createSupabaseServer } from '@/lib/supabase/server';
import { emailSchema, safeNext } from '@/lib/validation';

export type AuthState = { error?: string; message?: string; values?: Record<string, string> };

export async function loginAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = emailSchema.safeParse(formData.get('email'));
  const password = String(formData.get('password') ?? '');
  const values = { email: String(formData.get('email') ?? '').slice(0, 254) };
  if (!email.success || !password) return { error: 'Informe e-mail e senha.', values };

  const supabase = await createSupabaseServer();
  const { error } = await supabase.auth.signInWithPassword({ email: email.data, password });
  if (error) {
    // Mensagem única: não revela se o e-mail existe.
    return { error: 'E-mail ou senha incorretos.', values };
  }
  redirect(safeNext(String(formData.get('next') ?? ''), '/dashboard'));
}
