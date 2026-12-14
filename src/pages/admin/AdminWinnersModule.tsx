import { useEffect, useState } from 'react';
import { Eye, EyeOff, Trash2 } from 'lucide-react';
import { formatDatePT } from '../../lib/api';
import { deleteWinner, listAdminWinners, updateWinnerStatus } from '../../lib/firestoreApi';
import type { WinnerItem } from '../../types';

export function AdminWinnersModule() {
  const [winners, setWinners] = useState<WinnerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    listAdminWinners()
      .then(setWinners)
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleUpdate = async (w: WinnerItem, published: boolean, delivery_status: WinnerItem['delivery_status']) => {
    await updateWinnerStatus(w.id, published, delivery_status);
    load();
  };

  const handleDelete = async (w: WinnerItem) => {
    await deleteWinner(w.id, w.display_name);
    setConfirmDeleteId(null);
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-white">Vencedores e Publicação</h2>
        <p className="text-xs text-[#999999]">
          Controle a publicação pública e o estado de entrega dos prémios de cada vencedor apurado.
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-white/10 bg-[#111114]">
        {loading ? (
          <div className="p-8 text-sm text-[#999999]">A carregar vencedores...</div>
        ) : winners.length === 0 ? (
          <div className="p-8 text-sm text-[#999999]">Nenhum vencedor registado ainda.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs uppercase text-[#999999]">
                  <th className="py-3 px-4">Vencedor</th>
                  <th className="py-3 px-4">Sorteio</th>
                  <th className="py-3 px-4">Prémio</th>
                  <th className="py-3 px-4">Data</th>
                  <th className="py-3 px-4">Entrega</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {winners.map((w) => (
                  <tr key={w.id} className="hover:bg-white/[0.02]">
                    <td className="py-3.5 px-4 font-semibold text-white">{w.display_name}</td>
                    <td className="py-3.5 px-4 text-[#CCCCCC]">{w.giveaway_title}</td>
                    <td className="py-3.5 px-4 text-[#999999]">{w.prize_name}</td>
                    <td className="py-3.5 px-4 font-mono text-xs text-[#999999] tabular-nums">
                      {formatDatePT(w.won_at)}
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={w.delivery_status}
                        onChange={(e) =>
                          void handleUpdate(w, w.published, e.target.value as WinnerItem['delivery_status'])
                        }
                        className="h-8 rounded border border-white/15 bg-[#080808] px-2 text-xs text-white"
                      >
                        <option value="pending">Em processamento</option>
                        <option value="assigned">Token atribuído</option>
                        <option value="delivered">Entregue</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2">
                      <button
                        type="button"
                        onClick={() => void handleUpdate(w, !w.published, w.delivery_status)}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${
                          w.published
                            ? 'border-[#00C875]/40 text-[#00C875]'
                            : 'border-white/15 text-[#999999]'
                        }`}
                      >
                        {w.published ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                        <span>{w.published ? 'Publicado' : 'Oculto'}</span>
                      </button>
                      {confirmDeleteId === w.id ? (
                        <>
                          <button
                            type="button"
                            onClick={() => void handleDelete(w)}
                            className="inline-flex items-center rounded-lg bg-[#E50920] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#FF263F]"
                          >
                            Confirmar
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="inline-flex items-center rounded-lg border border-white/15 px-2.5 py-1.5 text-xs text-[#999999] hover:text-white"
                          >
                            Cancelar
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(w.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E50920]/40 px-2.5 py-1.5 text-xs text-[#FF263F] hover:bg-[#E50920]/15"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Apagar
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
