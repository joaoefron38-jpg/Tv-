import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Send, Trophy } from 'lucide-react';
import { formatDatePT } from '../lib/api';
import { listPublicWinners } from '../lib/firestoreApi';
import type { WinnerItem } from '../types';

export function WinnersPage() {
  const [winners, setWinners] = useState<WinnerItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listPublicWinners()
      .then(setWinners)
      .finally(() => setLoading(false));
  }, []);

  const renderStatus = (status: WinnerItem['delivery_status']) => {
    if (status === 'delivered') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00C875]">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          Entregue
        </span>
      );
    }
    if (status === 'assigned') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
          <Send className="h-3.5 w-3.5 text-[#FF263F]" aria-hidden="true" />
          Token atribuído
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#999999]">
        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
        Em processamento
      </span>
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Vencedores Oficiais
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#999999]">
          Lista pública e auditada dos participantes premiados nos sorteios oficiais do efRon TV+. Por privacidade e segurança, contactos completos e tokens nunca são exibidos publicamente.
        </p>
      </div>

      {loading ? (
        <div className="mt-8 h-64 animate-pulse rounded-xl border border-white/10 bg-[#111114]" />
      ) : winners.length === 0 ? (
        <div className="mt-8 rounded-xl border border-white/10 bg-[#111114] p-12 text-center text-sm text-[#999999]">
          Ainda não existem vencedores publicados.
        </div>
      ) : (
        <div className="mt-8 overflow-hidden rounded-xl border border-white/10 bg-[#111114]">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-xs uppercase tracking-wider text-[#999999]">
                  <th className="py-3.5 px-5 font-medium">Vencedor</th>
                  <th className="py-3.5 px-5 font-medium">Sorteio</th>
                  <th className="py-3.5 px-5 font-medium">Prémio</th>
                  <th className="py-3.5 px-5 font-medium">Data do Resultado</th>
                  <th className="py-3.5 px-5 font-medium text-right">Estado da Entrega</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 text-sm">
                {winners.map((w) => (
                  <tr key={w.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-4 px-5 font-semibold text-white">
                      <span className="inline-flex items-center gap-2">
                        <Trophy className="h-4 w-4 text-[#E50920] shrink-0" aria-hidden="true" />
                        {w.display_name}
                      </span>
                    </td>
                    <td className="py-4 px-5 text-[#CCCCCC]">{w.giveaway_title}</td>
                    <td className="py-4 px-5 text-[#999999]">{w.prize_name}</td>
                    <td className="py-4 px-5 font-mono text-xs text-[#999999] tabular-nums">
                      {formatDatePT(w.won_at)}
                    </td>
                    <td className="py-4 px-5 text-right whitespace-nowrap">{renderStatus(w.delivery_status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
