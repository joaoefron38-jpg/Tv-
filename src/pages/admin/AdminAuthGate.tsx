import { useState } from 'react';
import type { User } from 'firebase/auth';
import { ArrowLeft, Lock, LogOut, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ADMIN_EMAIL, isAuthorizedAdminUser, signInAdminWithGoogle, signOutAdmin } from '../../lib/firebase';

export interface AdminUser {
  uid: string;
  email: string;
  displayName: string;
  role: string;
}

interface AdminAuthGateProps {
  currentUser: User | null;
  onAuthenticated: () => void;
}

export function AdminAuthGate({ currentUser, onAuthenticated }: AdminAuthGateProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const wrongAccountSignedIn = Boolean(currentUser && !isAuthorizedAdminUser(currentUser));

  const handleGoogleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      const user = await signInAdminWithGoogle();
      if (!isAuthorizedAdminUser(user)) {
        await signOutAdmin();
        setError(`Acesso negado. Apenas a conta administrativa autorizada (${ADMIN_EMAIL}) pode entrar neste painel.`);
        return;
      }
      onAuthenticated();
    } catch (err: any) {
      if (err?.code === 'auth/popup-closed-by-user') {
        setError('Autenticação cancelada.');
      } else {
        setError(err?.message || 'Não foi possível concluir a autenticação com Google.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSignOutOther = async () => {
    setLoading(true);
    try {
      await signOutAdmin();
      setError('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#080808] px-4 py-12">
      <div className="w-full max-w-md">
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#111114] px-4 py-2 text-xs font-semibold text-white hover:border-white/35 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-[#E50920]" />
          <span>Voltar ao Site</span>
        </Link>

        <div className="mt-5 rounded-xl border border-white/15 bg-[#111114] p-7">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#E50920]/15 text-[#FF263F]">
              {wrongAccountSignedIn ? <ShieldAlert className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#FF263F]">
                efRon TV+ Control Center
              </p>
              <h1 className="font-display text-xl font-bold text-white">
                Acesso Administrativo Privado
              </h1>
            </div>
          </div>

          {wrongAccountSignedIn ? (
            <div className="mt-6 space-y-4">
              <div className="rounded-lg border border-[#E50920]/40 bg-[#E50920]/10 p-4 text-xs leading-relaxed text-white">
                A sessão atual (<strong>{currentUser?.email}</strong>) não tem permissão administrativa nesta plataforma.
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={handleSignOutOther}
                className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#080808] px-4 py-2.5 text-sm font-semibold text-white hover:border-white/35"
              >
                <LogOut className="h-4 w-4" />
                <span>Trocar de Conta Google</span>
              </button>
            </div>
          ) : (
            <div className="mt-6 space-y-5">
              <p className="text-xs leading-relaxed text-[#CCCCCC]">
                Área exclusiva para gestão de novidades, atualizações APK, sorteios, tokens e configurações do efRon TV+. A sessão permanece guardada na nuvem entre acessos.
              </p>

              <div className="flex items-start gap-2.5 rounded-lg border border-white/10 bg-[#080808] p-3.5 text-xs text-[#999999]">
                <ShieldCheck className="h-4 w-4 text-[#00C875] shrink-0 mt-0.5" />
                <span>
                  O botão <strong className="text-white">Painel Admin</strong> no site público aparece automaticamente apenas quando estiver autenticado com a conta de administrador.
                </span>
              </div>

              {error && (
                <p className="rounded-lg border border-[#E50920]/40 bg-[#E50920]/10 px-3.5 py-2.5 text-xs text-white">
                  {error}
                </p>
              )}

              <button
                type="button"
                disabled={loading}
                onClick={handleGoogleLogin}
                className="flex w-full min-h-[46px] items-center justify-center gap-3 rounded-lg bg-[#E50920] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#FF263F] disabled:opacity-50"
              >
                <span>{loading ? 'A autenticar...' : 'Entrar com Conta Google'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
