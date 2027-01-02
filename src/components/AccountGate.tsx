import { FormEvent, useState } from 'react';
import { LockKeyhole, Mail, ShieldCheck } from 'lucide-react';

interface AccountGateProps {
  onLogin: (email: string, password: string) => Promise<void>;
  onRegister: (email: string, password: string) => Promise<void>;
}

export function AccountGate({ onLogin, onRegister }: AccountGateProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (mode === 'login') await onLogin(email, password);
      else await onRegister(email, password);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Não foi possível acessar a conta.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-dvh bg-[#050507] text-[#F4F1EA] flex items-center justify-center p-4">
      <section className="w-full max-w-sm rounded-2xl border border-[#D4AF37]/25 bg-[#111115] p-6 shadow-2xl">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full border border-[#D4AF37]/40 bg-[#1B170D]">
            <ShieldCheck className="h-6 w-6 text-[#D4AF37]" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#F3D878]">Mafia Life</h1>
          <p className="mt-2 text-sm text-[#A6A199]">
            Entre ou crie uma conta para salvar sua vida no servidor.
          </p>
        </div>

        <form className="space-y-4" onSubmit={(event) => void submit(event)}>
          <label className="block space-y-1.5 text-sm">
            <span className="text-[#D8D3CA]">E-mail</span>
            <span className="relative block">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9C978E]" />
              <input
                autoComplete="email"
                className="w-full rounded-xl border border-white/10 bg-[#09090B] py-3 pl-10 pr-3 text-[#F4F1EA] outline-none focus:border-[#D4AF37]/60"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                maxLength={254}
                required
              />
            </span>
          </label>

          <label className="block space-y-1.5 text-sm">
            <span className="text-[#D8D3CA]">Senha</span>
            <span className="relative block">
              <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9C978E]" />
              <input
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                className="w-full rounded-xl border border-white/10 bg-[#09090B] py-3 pl-10 pr-3 text-[#F4F1EA] outline-none focus:border-[#D4AF37]/60"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                minLength={10}
                maxLength={128}
                required
              />
            </span>
            {mode === 'register' && (
              <span className="block text-xs text-[#9C978E]">Use pelo menos 10 caracteres.</span>
            )}
          </label>

          {error && (
            <p role="alert" className="rounded-lg border border-red-500/30 bg-red-950/30 p-3 text-sm text-red-200">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-[#8F1D1D] px-4 py-3 font-semibold text-white hover:bg-[#A52222] disabled:cursor-wait disabled:opacity-60"
          >
            {busy ? 'Conectando...' : mode === 'login' ? 'Entrar' : 'Criar conta'}
          </button>
        </form>

        <button
          type="button"
          onClick={() => {
            setMode((current) => (current === 'login' ? 'register' : 'login'));
            setError(null);
          }}
          className="mt-4 w-full py-2 text-sm text-[#D4AF37] hover:text-[#F3D878]"
        >
          {mode === 'login' ? 'Ainda não tenho conta' : 'Já tenho uma conta'}
        </button>
        <p className="mt-4 text-center text-xs text-[#77736D]">
          É necessário estar conectado à internet para jogar e salvar.
        </p>
      </section>
    </main>
  );
}
