import { useEffect, useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, Gift, X } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { formatDatePT } from '../lib/api';
import { enterGiveaway, listGiveaways } from '../lib/firestoreApi';
import type { GiveawayItem } from '../types';

export function GiveawaysPage() {
  const [items, setItems] = useState<GiveawayItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedRulesId, setExpandedRulesId] = useState<string | null>(null);
  const [selectedGiveaway, setSelectedGiveaway] = useState<GiveawayItem | null>(null);

  const [displayName, setDisplayName] = useState('');
  const [contact, setContact] = useState('');
  const [acceptedRules, setAcceptedRules] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  const loadGiveaways = () => {
    setLoading(true);
    listGiveaways()
      .then(setItems)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadGiveaways();
  }, []);

  const openModal = (g: GiveawayItem) => {
    setSelectedGiveaway(g);
    setDisplayName('');
    setContact('');
    setAcceptedRules(false);
    setFormError('');
    setFormSuccess('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGiveaway) return;
    setFormError('');
    setFormSuccess('');
    setSubmitting(true);

    try {
      const msg = await enterGiveaway(selectedGiveaway.id, displayName, contact, acceptedRules);
      setFormSuccess(msg);
      loadGiveaways();
    } catch (err: any) {
      setFormError(err.message || 'Não foi possível registar a participação.');
    } finally {
      setSubmitting(false);
    }
  };

  const statusText = (status: GiveawayItem['status']) => {
    if (status === 'active') return { label: 'Inscrições Abertas', color: 'text-[#00C875]' };
    if (status === 'closed') return { label: 'Inscrições Encerradas', color: 'text-[#999999]' };
    return { label: 'Sorteio Concluído', color: 'text-white' };
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Sorteios de Tokens
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#999999]">
          Participe gratuitamente nas campanhas oficiais do efRon TV+. Não é necessário criar conta — os vencedores são selecionados aleatoriamente no servidor e divulgados na secção Vencedores.
        </p>
      </div>

      {loading ? (
        <div className="mt-8 space-y-6">
          {[1, 2].map((i) => (
            <div key={i} className="h-64 animate-pulse rounded-xl border border-white/10 bg-[#111114]" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="mt-8 rounded-xl border border-white/10 bg-[#111114] p-12 text-center text-sm text-[#999999]">
          Nenhum sorteio publicado de momento.
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          {items.map((g) => {
            const st = statusText(g.status);
            const isRulesOpen = expandedRulesId === g.id;
            return (
              <article
                key={g.id}
                className="overflow-hidden rounded-xl border border-white/10 bg-[#111114]"
              >
                <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
                  {g.banner_url && (
                    <div className="lg:col-span-5 bg-[#080808]">
                      <SafeImage
                        src={g.banner_url}
                        alt={g.title}
                        className="h-full min-h-[220px] w-full object-cover"
                      />
                    </div>
                  )}

                  <div className={`${g.banner_url ? 'lg:col-span-7' : 'lg:col-span-12'} p-6 sm:p-8 flex flex-col justify-between`}>
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#999999]">
                        <span className={`font-semibold ${st.color}`}>{st.label}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{g.winner_count} vencedores</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{g.entries_count} participantes</span>
                      </div>

                      <h2 className="mt-2.5 font-display text-2xl font-bold text-white">{g.title}</h2>
                      <p className="mt-2 text-sm leading-relaxed text-[#CCCCCC]">{g.description}</p>

                      <dl className="mt-5 grid grid-cols-1 gap-4 border-t border-white/10 pt-5 sm:grid-cols-3 text-sm">
                        <div>
                          <dt className="text-xs text-[#999999]">Prémio</dt>
                          <dd className="mt-0.5 font-semibold text-white">{g.prize_name}</dd>
                        </div>
                        <div>
                          <dt className="text-xs text-[#999999]">Início</dt>
                          <dd className="mt-0.5 font-mono text-xs text-white tabular-nums">{formatDatePT(g.start_date)}</dd>
                        </div>
                        <div>
                          <dt className="text-xs text-[#999999]">Encerramento</dt>
                          <dd className="mt-0.5 font-mono text-xs text-white tabular-nums">{formatDatePT(g.end_date)}</dd>
                        </div>
                      </dl>

                      {/* Rules Accordion */}
                      <div className="mt-5 border-t border-white/10 pt-4">
                        <button
                          type="button"
                          onClick={() => setExpandedRulesId(isRulesOpen ? null : g.id)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#999999] hover:text-white transition-colors"
                        >
                          <span>Regulamento do Sorteio</span>
                          {isRulesOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                        </button>
                        {isRulesOpen && (
                          <div className="mt-3 whitespace-pre-line rounded-lg bg-[#080808] p-4 text-xs leading-relaxed text-[#999999] border border-white/10">
                            {g.rules}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
                      {g.status === 'active' ? (
                        <button
                          type="button"
                          onClick={() => openModal(g)}
                          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#E50920] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#FF263F]"
                        >
                          <Gift className="h-4 w-4" />
                          <span>PARTICIPAR</span>
                        </button>
                      ) : (
                        <span className="text-xs font-medium text-[#999999]">
                          {g.status === 'completed'
                            ? 'Sorteio finalizado — consulte a página Vencedores.'
                            : 'Participações encerradas — aguarda apuramento.'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Participation Modal */}
      {selectedGiveaway && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-sorteio-title"
        >
          <div className="w-full max-w-lg rounded-xl border border-white/15 bg-[#111114] p-6 sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#FF263F]">
                  Participação Oficial
                </p>
                <h2 id="modal-sorteio-title" className="mt-1 font-display text-xl font-bold text-white">
                  {selectedGiveaway.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedGiveaway(null)}
                aria-label="Fechar formulário"
                className="rounded-lg p-1.5 text-[#999999] hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formSuccess ? (
              <div className="mt-6 rounded-lg border border-[#00C875]/40 bg-[#00C875]/10 p-5 text-center">
                <CheckCircle2 className="mx-auto h-9 w-9 text-[#00C875]" />
                <p className="mt-3 text-base font-semibold text-white">Inscrição Confirmada</p>
                <p className="mt-1 text-sm text-[#CCCCCC]">{formSuccess}</p>
                <button
                  type="button"
                  onClick={() => setSelectedGiveaway(null)}
                  className="mt-5 rounded-lg bg-[#E50920] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#FF263F]"
                >
                  Concluir
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="entry-name" className="block text-xs font-medium text-[#CCCCCC]">
                    Nome de exibição (será publicado caso vença)
                  </label>
                  <input
                    id="entry-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={60}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Ex.: Carlos M."
                    className="mt-1.5 h-11 w-full rounded-lg border border-white/15 bg-[#080808] px-3.5 text-sm text-white placeholder-[#666666] focus:border-[#E50920] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="entry-contact" className="block text-xs font-medium text-[#CCCCCC]">
                    Contacto para envio do prémio (Email ou WhatsApp)
                  </label>
                  <input
                    id="entry-contact"
                    type="text"
                    required
                    minLength={6}
                    maxLength={100}
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="Ex.: nome@email.com ou +244 900 000 000"
                    className="mt-1.5 h-11 w-full rounded-lg border border-white/15 bg-[#080808] px-3.5 text-sm text-white placeholder-[#666666] focus:border-[#E50920] focus:outline-none"
                  />
                  <p className="mt-1 text-[11px] text-[#999999]">
                    O seu contacto nunca será exibido publicamente na lista de vencedores.
                  </p>
                </div>

                <label className="flex items-start gap-2.5 pt-1 text-xs text-[#CCCCCC] cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={acceptedRules}
                    onChange={(e) => setAcceptedRules(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-white/20 bg-[#080808] accent-[#E50920]"
                  />
                  <span>Li e aceito o regulamento deste sorteio e confirmo apenas uma participação.</span>
                </label>

                {formError && (
                  <p className="rounded-lg border border-[#E50920]/40 bg-[#E50920]/10 px-3.5 py-2.5 text-xs text-white">
                    {formError}
                  </p>
                )}

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedGiveaway(null)}
                    className="min-h-[42px] rounded-lg border border-white/15 px-4 py-2 text-xs font-semibold text-[#999999] hover:text-white"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="min-h-[42px] rounded-lg bg-[#E50920] px-5 py-2 text-xs font-semibold text-white hover:bg-[#FF263F] disabled:opacity-50"
                  >
                    {submitting ? 'A registar...' : 'Confirmar Participação'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
