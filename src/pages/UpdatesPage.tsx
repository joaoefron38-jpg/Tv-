import { useEffect, useState } from 'react';
import { ArrowDownToLine, CheckCircle2, Info, ShieldAlert, Sparkles, Wrench } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { formatBytes, formatDatePT } from '../lib/api';
import { listPublicUpdates, recordUpdateDownload } from '../lib/firestoreApi';
import type { UpdateItem } from '../types';

export function UpdatesPage() {
  const [updates, setUpdates] = useState<UpdateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'info'; text: string } | null>(null);

  const loadUpdates = () => {
    setLoading(true);
    listPublicUpdates()
      .then(setUpdates)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadUpdates();
  }, []);

  const handleDownload = async (item: UpdateItem) => {
    if (!item.is_active) {
      setFeedback({ type: 'error', text: 'Versão indisponível ou desativada pelo administrador.' });
      return;
    }
    setFeedback(null);
    setDownloadingId(item.id);
    try {
      await recordUpdateDownload(item);
      if (item.apk_filename) {
        const link = document.createElement('a');
        link.href = `/api/public/apk/${encodeURIComponent(item.apk_filename)}?name=${encodeURIComponent(`efRon-TV-Plus-v${item.version}`)}`;
        link.setAttribute('download', `efRon-TV-Plus-v${item.version}.apk`);
        document.body.appendChild(link);
        link.click();
        link.remove();
        setFeedback({ type: 'info', text: `Download da versão v${item.version} iniciado.` });
        setTimeout(loadUpdates, 800);
      } else if (item.download_url) {
        window.location.assign(item.download_url);
      } else {
        setFeedback({ type: 'error', text: 'Link de download não configurado para esta versão.' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Não foi possível iniciar o download.' });
    } finally {
      setDownloadingId(null);
    }
  };

  const current = updates.find((u) => u.is_current) || updates[0] || null;
  const previous = updates.filter((u) => !current || u.id !== current.id);

  const urgencyLabel = (urgency: string) => {
    if (urgency === 'mandatory') return { label: 'Atualização Obrigatória', color: 'text-[#FF263F]' };
    if (urgency === 'recommended') return { label: 'Atualização Recomendada', color: 'text-[#00C875]' };
    return { label: 'Atualização Opcional', color: 'text-[#999999]' };
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Central de Atualizações
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#999999]">
          Descarregue sempre a versão oficial mais recente do efRon TV+ e consulte o histórico completo de melhorias e correções.
        </p>
      </div>

      {feedback && (
        <div
          className={`mt-6 flex items-center gap-2.5 rounded-lg border px-4 py-3 text-sm ${
            feedback.type === 'error'
              ? 'border-[#E50920]/40 bg-[#E50920]/10 text-white'
              : 'border-[#00C875]/40 bg-[#00C875]/10 text-white'
          }`}
        >
          <Info className="h-4 w-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      {loading ? (
        <div className="mt-8 h-96 animate-pulse rounded-xl border border-white/10 bg-[#111114]" />
      ) : !current ? (
        <div className="mt-8 rounded-xl border border-white/10 bg-[#111114] p-12 text-center text-sm text-[#999999]">
          Nenhuma versão disponível no momento.
        </div>
      ) : (
        <>
          <section className="mt-8 overflow-hidden rounded-xl border border-white/15 bg-[#111114]">
            <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
              {current.banner_url && (
                <div className="lg:col-span-5 bg-[#080808]">
                  <SafeImage
                    src={current.banner_url}
                    alt={current.title}
                    className="h-full min-h-[240px] w-full object-cover"
                  />
                </div>
              )}

              <div className={`${current.banner_url ? 'lg:col-span-7' : 'lg:col-span-12'} p-6 sm:p-8 flex flex-col justify-between`}>
                <div>
                  <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#999999]">
                    <span className="font-mono font-semibold text-white tabular-nums">v{current.version}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{formatDatePT(current.release_date)}</span>
                    <span aria-hidden="true">·</span>
                    <span className={urgencyLabel(current.urgency).color}>{urgencyLabel(current.urgency).label}</span>
                    {current.apk_size_bytes > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{formatBytes(current.apk_size_bytes)}</span>
                      </>
                    )}
                  </div>

                  <h2 className="mt-3 font-display text-2xl font-bold text-white sm:text-3xl">
                    {current.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#CCCCCC]">{current.description}</p>

                  <div className="mt-6 grid grid-cols-1 gap-6 border-t border-white/10 pt-6 md:grid-cols-3">
                    <div>
                      <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-white">
                        <Sparkles className="h-3.5 w-3.5 text-[#FF263F]" />
                        Novas funcionalidades
                      </h3>
                      <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#999999]">
                        {current.features.map((item, i) => (
                          <li key={i}>• {item}</li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-white">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#00C875]" />
                        Melhorias
                      </h3>
                      <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#999999]">
                        {current.improvements.map((item, i) => (
                          <li key={i}>• {item}</li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-white">
                        <Wrench className="h-3.5 w-3.5 text-white" />
                        Correções
                      </h3>
                      <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#999999]">
                        {current.fixes.map((item, i) => (
                          <li key={i}>• {item}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {current.release_notes && (
                    <p className="mt-5 text-xs text-[#999999] border-t border-white/10 pt-4">
                      Nota de lançamento: {current.release_notes}
                    </p>
                  )}
                </div>

                <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6">
                  <button
                    type="button"
                    disabled={!current.download_available || downloadingId === current.id}
                    onClick={() => void handleDownload(current)}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-[#E50920] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#FF263F] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <ArrowDownToLine className="h-4 w-4" />
                    <span>{downloadingId === current.id ? 'A preparar...' : 'BAIXAR AGORA'}</span>
                  </button>

                  <div className="text-xs text-[#999999] font-mono tabular-nums">
                    {current.download_count.toLocaleString('pt-PT')} downloads registados
                  </div>
                </div>
              </div>
            </div>
          </section>

          {previous.length > 0 && (
            <section className="mt-14">
              <h2 className="font-display text-xl font-bold text-white">Versões Anteriores</h2>
              <p className="mt-1 text-sm text-[#999999]">
                Arquivo histórico de lançamentos e notas de versão da aplicação.
              </p>

              <div className="mt-6 space-y-4">
                {previous.map((v) => (
                  <div
                    key={v.id}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-white/10 bg-[#111114] p-5 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#999999]">
                        <span className="font-mono font-semibold text-white tabular-nums">v{v.version}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{formatDatePT(v.release_date)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{v.is_active ? 'Disponível' : 'Link desativado'}</span>
                      </div>
                      <h3 className="mt-1.5 font-display text-base font-bold text-white">{v.title}</h3>
                      <p className="mt-1 text-sm text-[#999999]">{v.description}</p>
                    </div>

                    <div className="shrink-0">
                      {v.download_available ? (
                        <button
                          type="button"
                          onClick={() => void handleDownload(v)}
                          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-white/15 bg-[#080808] px-4 py-2 text-xs font-semibold text-white hover:border-white/35 transition-colors whitespace-nowrap shrink-0"
                        >
                          <ArrowDownToLine className="h-3.5 w-3.5 text-[#E50920]" />
                          <span>Descarregar v{v.version}</span>
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs text-[#999999]">
                          <ShieldAlert className="h-3.5 w-3.5" />
                          Indisponível
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
