'use client';

import { useActionState } from 'react';
import type { AuthState } from '@/app/login/actions';

type Field = { name: string; label: string; type: string; autoComplete?: string; placeholder?: string };

export function AuthForm({
  action,
  fields,
  submitLabel,
  hidden,
}: {
  action: (prev: AuthState, formData: FormData) => Promise<AuthState>;
  fields: Field[];
  submitLabel: string;
  hidden?: Record<string, string>;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="auth-form" noValidate>
      {Object.entries(hidden ?? {}).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      {fields.map((f) => (
        <div className="field" key={f.name + (state.values?.[f.name] ?? '')}>
          <label htmlFor={f.name}>{f.label}</label>
          <input
            id={f.name}
            name={f.name}
            type={f.type}
            required
            autoComplete={f.autoComplete}
            placeholder={f.placeholder}
            defaultValue={state.values?.[f.name]}
          />
        </div>
      ))}
      {state.error && (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      )}
      {state.message && (
        <p className="form-ok" role="status">
          {state.message}
        </p>
      )}
      <button className="btn btn-primary btn-block" type="submit" disabled={pending}>
        {pending ? 'Aguarde…' : submitLabel}
      </button>
    </form>
  );
}
