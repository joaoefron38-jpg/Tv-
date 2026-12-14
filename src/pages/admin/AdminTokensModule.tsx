import { useEffect, useState } from 'react';
import { Check, Eye, KeyRound, Plus, Shield, Trash2 } from 'lucide-react';
import { formatDatePT } from '../../lib/api';
import {
  assignTokenToWinner,
  deleteRewardToken,
  listAdminWinners,
  listRewardTokens,
  logAdminAction,
  markTokenStatus,
  registerRewardTokens,
} from '../../lib/firestoreApi';
import type { RewardTokenItem, WinnerItem } from '../../types';

export function AdminTokensModule() {
  const [tokens, setTokens] = useState<RewardTokenItem[]>([]);
  const [winners, setWinners] = useState<WinnerItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [codesText, setCodesText] = useState('');
  const [tier, setTier] = useState('VIP 90 Dias');
  const [expiresAt, setExpiresAt] = useState('');
  const [notes, setNotes] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  const [revealedCode, setRevealedCode] = useState<{ id: string; code: string } | null>(null);
  const [selectedWinnerByToken, setSelectedWinnerByToken] = useState<Record<string, string>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    Promise.all([listRewardTokens(), listAdminWinners()])
      .then(([tRes, wRes]) => {
        setTokens(tRes);
        setWinners(wRes);
      })
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await registerRewardTokens({
        codesText,
        tier,
        expires_at: expiresAt,
        notes,
      });
      setCodesText('');
      setNotes('');
      setShowAdd(false);
      load();
    } catch (err: any) {
      setError(err.message || 'Falha ao registar tokens.');
    }
  };

  const handleAssign = async (tokenId: string) => {
    const winnerId = selectedWinnerByToken[tokenId];
    const winner = winners.find((w) => w.id === winnerId);
    if (!winner) return;
    setError('');
    try {
      await assignTokenToWinner(tokenId, winner);
      load();
    } catch (err: any) {
      setError(err.message || 'Erro ao atribuir token.');
    }
  };

  const handleMarkStatus = async (tokenItem: RewardTokenItem, status: 'delivered' | 'revoked') => {
    await markTokenStatus(tokenItem, status);
    load();
  };

  const handleDeleteToken = async (tokenItem: RewardTokenItem) => {
    setError('');
    try {
      await deleteRewardToken(tokenItem.id, tokenItem.code_masked);
      setConfirmDeleteId(null);
      if (revealedCode?.id === tokenItem.id) setRevealedCode(null);
      load();
    } catch (err: any) {
      setError(err.message || 'Erro ao apagar token.');
    }
  };

  const handleReveal = async (tokenItem: RewardTokenItem) => {
    if (!tokenItem.code_value) return;
    setRevealedCode({ id: tokenItem.id, code: tokenItem.code_value });
    await logAdminAction(
      'REVEAL_TOKEN',
      'reward_token',
      tokenItem.id,
      `Visualização administrativa (${tokenItem.code_masked})`
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-white">Gestão & Distribuição de Tokens</h2>
          <p className="text-xs text-[#999999]">
            Registe apenas tokens oficiais emitidos pelo sistema efRon TV+. Acesso restrito ao administrador.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((p) => !p)}
          className="inline-flex items-center gap-2 rounded-lg bg-[#E50920] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#FF263F]"
        >
          <Plus className="h-4 w-4" />
          <span>Registar Tokens Reais</span>
        </button>
      </div>

      <div className="flex items-center gap-2.5 rounded-lg border border-white/10 bg-[#111114] px-4 py-3 text-xs text-[#CCCCCC]">
        <Shield className="h-4 w-4 text-[#00C875] shrink-0" />
        <span>
          Segurança ativa: tokens são mascarados por defeito, protegidos por regras Firebase e nunca expostos em páginas públicas.
        </span>
      </div>

      {error && (
        <div className="rounded-lg border border-[#E50920]/40 bg-[#E50920]/10 px-4 py-3 text-xs text-white">
          {error}
        </div>
      )}

      {revealedCode && (
        <div className="flex items-center justify-between gap-4 rounded-xl border border-[#00C875]/40 bg-[#00C875]/10 px-5 py-4">
          <div>
            <p className="text-xs text-[#CCCCCC]">Token para entrega (operação registada no log):</p>
            <p className="mt-1 font-mono text-base font-bold text-white">{revealedCode.code}</p>
          </div>
          <button
            type="button"
            onClick={() => setRevealedCode(null)}
            className="text-xs font-semibold text-[#00C875] hover:text-white"
          >
            Ocultar
          </button>
        </div>
      )}

      {showAdd && (
        <form onSubmit={handleRegister} className="rounded-xl border border-white/15 bg-[#111114] p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-white">Importar / Registar Tokens</h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="block text-xs text-[#CCCCCC]">Categoria / Plano</label>
              <input
                type="text"
                required
                value={tier}
                onChange={(e) => setTier(e.target.value)}
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080808] px-3 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-[#CCCCCC]">Validade (opcional)</label>
              <input
                type="date"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080808] px-3 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-[#CCCCCC]">Notas</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Lote oficial"
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080808] px-3 text-sm text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#CCCCCC]">Códigos de Token oficiais (1 por linha)</label>
            <textarea
              rows={4}
              required
              value={codesText}
              onChange={(e) => setCodesText(e.target.value)}
              placeholder="Cole aqui os tokens emitidos pelo sistema oficial do aplicativo..."
              className="mt-1 w-full rounded-lg border border-white/15 bg-[#080808] p-3 font-mono text-xs text-white"
            />
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="rounded-lg border border-white/15 px-4 py-2 text-xs text-[#999999]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#E50920] px-5 py-2 text-xs font-semibold text-white hover:bg-[#FF263F]"
            >
              Registar Tokens
            </button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border border-white/10 bg-[#111114]">
        {loading ? (
          <div className="p-8 text-sm text-[#999999]">A carregar cofre de tokens...</div>
        ) : tokens.length === 0 ? (
          <div className="p-8 text-sm text-[#999999]">
            Nenhum token registado ainda. Clique em &ldquo;Registar Tokens Reais&rdquo; para adicionar códigos oficiais.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs uppercase text-[#999999]">
                  <th className="py-3 px-4">Token</th>
                  <th className="py-3 px-4">Plano</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4">Vencedor Associado</th>
                  <th className="py-3 px-4">Validade</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {tokens.map((t) => (
                  <tr key={t.id} className="hover:bg-white/[0.02]">
                    <td className="py-3.5 px-4 font-mono text-xs text-white">
                      <span className="inline-flex items-center gap-1.5">
                        <KeyRound className="h-3.5 w-3.5 text-[#E50920]" />
                        {t.code_masked}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-[#CCCCCC]">{t.tier}</td>
                    <td className="py-3.5 px-4 text-xs">
                      <span
                        className={
                          t.status === 'delivered'
                            ? 'text-[#00C875]'
                            : t.status === 'assigned'
                              ? 'text-white'
                              : t.status === 'revoked'
                                ? 'text-[#FF263F]'
                                : 'text-[#999999]'
                        }
                      >
                        {t.status === 'available'
                          ? 'Disponível'
                          : t.status === 'assigned'
                            ? 'Atribuído'
                            : t.status === 'delivered'
                              ? 'Entregue'
                              : 'Revogado'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#CCCCCC]">
                      {t.winner_name ? (
                        <span>{t.winner_name}</span>
                      ) : t.status === 'available' ? (
                        <div className="flex items-center gap-2">
                          <select
                            value={selectedWinnerByToken[t.id] || ''}
                            onChange={(e) =>
                              setSelectedWinnerByToken((prev) => ({ ...prev, [t.id]: e.target.value }))
                            }
                            className="h-8 rounded border border-white/15 bg-[#080808] px-2 text-xs text-white max-w-[160px]"
                          >
                            <option value="">Selecionar vencedor...</option>
                            {winners.map((w) => (
                              <option key={w.id} value={w.id}>
                                {w.display_name} ({w.prize_name})
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => void handleAssign(t.id)}
                            disabled={!selectedWinnerByToken[t.id]}
                            className="rounded bg-[#E50920] px-2.5 py-1 text-xs font-semibold text-white disabled:opacity-40"
                          >
                            Associar
                          </button>
                        </div>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-[#999999] tabular-nums">
                      {t.expires_at ? formatDatePT(t.expires_at) : 'Sem validade'}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2">
                      <button
                        type="button"
                        onClick={() => void handleReveal(t)}
                        className="inline-flex items-center gap-1 rounded border border-white/15 px-2.5 py-1 text-xs text-white hover:border-white/35"
                      >
                        <Eye className="h-3 w-3" /> Revelar
                      </button>
                      {t.status === 'assigned' && (
                        <button
                          type="button"
                          onClick={() => void handleMarkStatus(t, 'delivered')}
                          className="inline-flex items-center gap-1 rounded border border-[#00C875]/40 px-2.5 py-1 text-xs text-[#00C875]"
                        >
                          <Check className="h-3 w-3" /> Entregue
                        </button>
                      )}
                      {confirmDeleteId === t.id ? (
                        <>
                          <button
                            type="button"
                            onClick={() => void handleDeleteToken(t)}
                            className="inline-flex items-center rounded bg-[#E50920] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#FF263F]"
                          >
                            Confirmar
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="inline-flex items-center rounded border border-white/15 px-2 py-1 text-xs text-[#999999] hover:text-white"
                          >
                            Cancelar
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(t.id)}
                          className="inline-flex items-center gap-1 rounded border border-[#E50920]/40 px-2.5 py-1 text-xs text-[#FF263F] hover:bg-[#E50920]/15"
                        >
                          <Trash2 className="h-3 w-3" /> Apagar
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
