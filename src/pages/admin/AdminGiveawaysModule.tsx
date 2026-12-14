import { useEffect, useState } from 'react';
import { Dices, Edit3, Lock, Plus, Trash2, Users } from 'lucide-react';
import { AdminImagePicker } from '../../components/admin/AdminImagePicker';
import { formatDatePT } from '../../lib/api';
import { deleteGiveaway, listGiveawayEntries, listGiveaways, runGiveawayDraw, saveGiveaway } from '../../lib/firestoreApi';
import type { GiveawayEntryItem, GiveawayItem } from '../../types';

export function AdminGiveawaysModule() {
  const [items, setItems] = useState<GiveawayItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Partial<GiveawayItem> | null>(null);
  const [entriesModal, setEntriesModal] = useState<{
    giveaway: GiveawayItem;
    entries: GiveawayEntryItem[];
  } | null>(null);
  const [drawResult, setDrawResult] = useState<{
    auditSeedHash: string;
    eligibleCount: number;
    winners: Array<{ id: string; display_name: string; prize_name: string }>;
  } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    listGiveaways()
      .then(setItems)
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setError('');
    try {
      await saveGiveaway(editing);
      setEditing(null);
      load();
    } catch (err: any) {
      setError(err.message || 'Erro ao guardar sorteio.');
    }
  };

  const viewEntries = async (giveaway: GiveawayItem) => {
    const entries = await listGiveawayEntries(giveaway.id);
    setEntriesModal({ giveaway, entries });
  };

  const executeDraw = async (giveaway: GiveawayItem) => {
    setError('');
    try {
      const res = await runGiveawayDraw(giveaway);
      setDrawResult(res);
      load();
    } catch (err: any) {
      setError(err.message || 'Não foi possível realizar o sorteio.');
    }
  };

  const handleDelete = async (giveaway: GiveawayItem) => {
    setError('');
    setDeletingId(giveaway.id);
    try {
      await deleteGiveaway(giveaway.id, giveaway.title);
      setConfirmDeleteId(null);
      if (editing?.id === giveaway.id) {
        setEditing(null);
      }
      load();
    } catch (err: any) {
      setError(err.message || 'Não foi possível apagar o sorteio.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-white">Gestão de Sorteios</h2>
          <p className="text-xs text-[#999999]">
            Crie sorteios, consulte participantes e execute a seleção aleatória segura no servidor.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              title: '',
              description: '',
              prize_name: '',
              winner_count: 3,
              start_date: new Date().toISOString().slice(0, 10),
              end_date: new Date(Date.now() + 14 * 86400_000).toISOString().slice(0, 10),
              banner_url: '',
              rules: '1. Apenas uma participação por contacto.\n2. Não é necessária conta no site.\n3. Seleção aleatória auditada no servidor.',
              status: 'active',
            })
          }
          className="inline-flex items-center gap-2 rounded-lg bg-[#E50920] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#FF263F]"
        >
          <Plus className="h-4 w-4" />
          <span>Criar Sorteio</span>
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-[#E50920]/40 bg-[#E50920]/10 px-4 py-3 text-xs text-white">
          {error}
        </div>
      )}

      {drawResult && (
        <div className="rounded-xl border border-[#00C875]/40 bg-[#00C875]/10 p-5 space-y-2">
          <p className="text-sm font-bold text-white">
            Sorteio realizado no servidor ({drawResult.eligibleCount} participantes elegíveis)
          </p>
          <p className="font-mono text-xs text-[#CCCCCC]">Hash de auditoria: {drawResult.auditSeedHash}</p>
          <ul className="mt-2 space-y-1 text-xs text-white">
            {drawResult.winners.map((w) => (
              <li key={w.id}>• {w.display_name} — {w.prize_name}</li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => setDrawResult(null)}
            className="mt-2 text-xs font-semibold text-[#00C875] hover:text-white"
          >
            Fechar resumo
          </button>
        </div>
      )}

      {editing && (
        <form onSubmit={handleSave} className="rounded-xl border border-white/15 bg-[#111114] p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-white">
            {editing.id ? 'Editar Sorteio' : 'Novo Sorteio'}
          </h3>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs text-[#CCCCCC]">Nome do Sorteio</label>
              <input
                type="text"
                required
                value={editing.title || ''}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080808] px-3 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-[#CCCCCC]">Prémio</label>
              <input
                type="text"
                required
                value={editing.prize_name || ''}
                onChange={(e) => setEditing({ ...editing, prize_name: e.target.value })}
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080808] px-3 text-sm text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <div>
              <label className="block text-xs text-[#CCCCCC]">Qtd. Vencedores</label>
              <input
                type="number"
                min={1}
                max={100}
                required
                value={editing.winner_count || 1}
                onChange={(e) => setEditing({ ...editing, winner_count: Number(e.target.value) })}
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080808] px-3 font-mono text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-[#CCCCCC]">Início</label>
              <input
                type="date"
                required
                value={(editing.start_date || '').slice(0, 10)}
                onChange={(e) => setEditing({ ...editing, start_date: e.target.value })}
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080808] px-3 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-[#CCCCCC]">Encerramento</label>
              <input
                type="date"
                required
                value={(editing.end_date || '').slice(0, 10)}
                onChange={(e) => setEditing({ ...editing, end_date: `${e.target.value}T23:59:59Z` })}
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080808] px-3 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-[#CCCCCC]">Estado</label>
              <select
                value={editing.status || 'active'}
                onChange={(e) => setEditing({ ...editing, status: e.target.value as any })}
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#080808] px-3 text-sm text-white"
              >
                <option value="active">Aberto</option>
                <option value="closed">Encerrado</option>
              </select>
            </div>
          </div>

          <AdminImagePicker
            label="Banner do Sorteio (opcional)"
            value={editing.banner_url || ''}
            onChange={(url) => setEditing((prev) => (prev ? { ...prev, banner_url: url } : prev))}
          />

          <div>
            <label className="block text-xs text-[#CCCCCC]">Descrição</label>
            <textarea
              rows={2}
              required
              value={editing.description || ''}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              className="mt-1 w-full rounded-lg border border-white/15 bg-[#080808] p-3 text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-xs text-[#CCCCCC]">Regulamento</label>
            <textarea
              rows={3}
              required
              value={editing.rules || ''}
              onChange={(e) => setEditing({ ...editing, rules: e.target.value })}
              className="mt-1 w-full rounded-lg border border-white/15 bg-[#080808] p-3 text-xs text-white"
            />
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-lg border border-white/15 px-4 py-2 text-xs text-[#999999]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#E50920] px-5 py-2 text-xs font-semibold text-white hover:bg-[#FF263F]"
            >
              Guardar Sorteio
            </button>
          </div>
        </form>
      )}

      <div className="space-y-4">
        {loading ? (
          <div className="rounded-xl border border-white/10 bg-[#111114] p-8 text-sm text-[#999999]">
            A carregar sorteios...
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#111114] p-8 text-sm text-[#999999]">
            Nenhum sorteio criado ainda.
          </div>
        ) : (
          items.map((g) => (
            <div
              key={g.id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-white/10 bg-[#111114] p-5 lg:flex-row lg:items-center"
            >
              <div className="flex min-w-0 flex-1 items-start gap-4">
                {g.banner_url && (
                  <img
                    src={g.banner_url}
                    alt={g.title}
                    referrerPolicy="no-referrer"
                    className="h-16 w-24 shrink-0 rounded-lg border border-white/10 bg-[#080808] object-cover"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#999999]">
                    <span className={g.status === 'active' ? 'text-[#00C875] font-semibold' : 'text-white'}>
                      {g.status === 'active' ? 'Aberto' : g.status === 'closed' ? 'Encerrado' : 'Concluído'}
                    </span>
                    <span>·</span>
                    <span className="font-mono tabular-nums">{g.entries_count} participantes</span>
                    <span>·</span>
                    <span className="tabular-nums">{g.winner_count} vencedores</span>
                    <span>·</span>
                    <span className="tabular-nums">Fim: {formatDatePT(g.end_date)}</span>
                  </div>
                  <h3 className="mt-1.5 font-display text-lg font-bold text-white">{g.title}</h3>
                  <p className="text-xs text-[#999999]">Prémio: {g.prize_name}</p>
                  {g.draw_seed_hash && (
                    <p className="mt-1 font-mono text-[11px] text-[#00C875]">
                      Auditado ({formatDatePT(g.drawn_at)}) · Hash: {g.draw_seed_hash}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void viewEntries(g)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#080808] px-3 py-2 text-xs font-medium text-white hover:border-white/35"
                >
                  <Users className="h-3.5 w-3.5" />
                  <span>Participantes</span>
                </button>

                {g.status === 'completed' ? (
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-xs text-[#999999]">
                    <Lock className="h-3.5 w-3.5" /> Resultado Bloqueado
                  </span>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setEditing(g)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-white hover:border-white/35"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => void executeDraw(g)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#E50920] px-4 py-2 text-xs font-semibold text-white hover:bg-[#FF263F]"
                    >
                      <Dices className="h-3.5 w-3.5" /> Realizar Sorteio
                    </button>
                  </>
                )}

                {confirmDeleteId === g.id ? (
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={deletingId === g.id}
                      onClick={() => void handleDelete(g)}
                      className="rounded-lg bg-[#E50920] px-3 py-2 text-xs font-semibold text-white hover:bg-[#FF263F] disabled:opacity-50"
                    >
                      {deletingId === g.id ? 'A apagar...' : 'Confirmar'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="rounded-lg border border-white/15 px-2.5 py-2 text-xs text-[#999999] hover:text-white"
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(g.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E50920]/40 px-3 py-2 text-xs font-medium text-[#FF263F] hover:bg-[#E50920]/15"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Apagar</span>
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {entriesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-xl border border-white/15 bg-[#111114] p-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-display text-lg font-bold text-white">
                Participantes — {entriesModal.giveaway.title}
              </h3>
              <button
                type="button"
                onClick={() => setEntriesModal(null)}
                className="text-xs text-[#999999] hover:text-white"
              >
                Fechar
              </button>
            </div>
            <div className="mt-4 max-h-80 overflow-y-auto divide-y divide-white/10 text-sm">
              {entriesModal.entries.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#999999]">Sem participantes registados.</p>
              ) : (
                entriesModal.entries.map((e) => (
                  <div key={e.id} className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="font-medium text-white">{e.display_name}</p>
                      <p className="font-mono text-xs text-[#999999]">{e.contact_masked}</p>
                    </div>
                    <span className="font-mono text-xs text-[#999999] tabular-nums">
                      {e.created_at.slice(0, 16)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
