import { type EmailOtpType } from '@supabase/supabase-js';
import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseServer } from '@/lib/supabase/server';
import { safeNext } from '@/lib/validation';

const ALLOWED_TYPES: EmailOtpType[] = ['invite', 'recovery', 'email', 'magiclink', 'email_change'];

// Destino dos links dos e-mails (convite e recuperação de senha).
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get('token_hash');
  const type = searchParams.get('type') as EmailOtpType | null;
  const next = safeNext(searchParams.get('next'), '/reset-password');

  const url = request.nextUrl.clone();
  url.search = '';

  if (tokenHash && type && ALLOWED_TYPES.includes(type)) {
    const supabase = await createSupabaseServer();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) {
      url.pathname = next;
      return NextResponse.redirect(url);
    }
  }

  url.pathname = '/login';
  url.searchParams.set('error', 'link');
  return NextResponse.redirect(url);
}
