import { Link } from 'react-router-dom';
import { ArrowDownToLine, ArrowRight, Gift, ShieldCheck, Smartphone, Trophy, Tv } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { formatDatePT } from '../lib/api';
import type { BootstrapData } from '../types';

interface HomePageProps {
  data: BootstrapData | null;
  loading: boolean;
}

export function HomePage({ data, loading }: HomePageProps) {
  const settings = data?.settings;
  const heroImage = settings?.hero_banner_url || '';
  const currentUpdate = data?.currentUpdate;
  const latestNews = data?.latestNews || [];
  const activeGiveaways = data?.activeGiveaways || [];
  const recentWinners = data?.recentWinners || [];
  const announcements = data?.announcements || [];

  const features = currentUpdate ? currentUpdate.features.slice(0, 3) : [];

  return (
    <div>
      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b border-white/10 bg-[#080808]">
        {heroImage ? (
          <div className="absolute inset-0">
            <SafeImage
              src={heroImage}
              alt="efRon TV+ Banner Oficial"
              className="h-full w-full object-cover object-center opacity-55"
            />
            <div
              className="absolute inset-0 bg-gradient-to-r from-[#080808] via-[#080808]/85 to-[#080808]/35"
              aria-hidden="true"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#080808] via-transparent to-[#080808]/40"
              aria-hidden="true"
            />
          </div>
        ) : (
          <div
            className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(229,9,32,0.18)_0%,_rgba(8,8,8,0)_55%)]"
            aria-hidden="true"
          />
        )}

        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8 lg:py-36">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#FF263F]">
              Plataforma Oficial efRon TV+
            </p>
            <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight text-white sm:text-6xl text-balance">
              {settings?.platform_name || 'efRon TV+'}
            </h1>
            <p className="mt-3 font-display text-xl font-semibold text-white/95 sm:text-2xl text-balance">
              {settings?.slogan || 'Sua diversão, em um só lugar.'}
            </p>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#CCCCCC]">
              Acompanha todas as novidades, atualizações e oportunidades especiais da plataforma.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/sobre"
                className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-[#E50920] px-6 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#FF263F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white whitespace-nowrap shrink-0"
              >
                <span>Conhecer a Aplicação</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/atualizacoes"
                className="inline-flex min-h-[46px] items-center gap-2 rounded-lg border border-white/20 bg-[#111114]/85 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm transition-colors duration-150 hover:border-white/40 hover:bg-[#1A1A20] whitespace-nowrap shrink-0"
              >
                <ArrowDownToLine className="h-4 w-4 text-[#FF263F]" aria-hidden="true" />
                <span>Última Atualização</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4-COLUMN PLATFORM METRICS STRIP */}
      <section className="border-b border-white/10 bg-[#111114]">
        <div className="mx-auto grid max-w-7xl grid-cols-2 divide-y divide-white/10 sm:grid-cols-4 sm:divide-x sm:divide-y-0 px-4 sm:px-6 lg:px-8">
          <div className="py-5 sm:px-6 first:sm:pl-0">
            <p className="text-xs text-[#999999]">Versão Atual</p>
            <p className="mt-1 font-mono text-lg font-semibold text-white tabular-nums">
              {currentUpdate ? `v${currentUpdate.version}` : loading ? '...' : '—'}
            </p>
          </div>
          <div className="py-5 px-4 sm:px-6">
            <p className="text-xs text-[#999999]">Sorteios Abertos</p>
            <p className="mt-1 font-mono text-lg font-semibold text-[#00C875] tabular-nums">
              {activeGiveaways.length} {activeGiveaways.length === 1 ? 'ativo' : 'ativos'}
            </p>
          </div>
          <div className="py-5 sm:px-6">
            <p className="text-xs text-[#999999]">Dispositivos</p>
            <p className="mt-1 text-sm font-semibold text-white">Android · Smart TV · Box</p>
          </div>
          <div className="py-5 px-4 sm:px-6 last:sm:pr-0">
            <p className="text-xs text-[#999999]">Canal Oficial</p>
            <p className="mt-1 text-sm font-semibold text-white">Downloads Verificados</p>
          </div>
        </div>
      </section>

      {/* NOVIDADES EM DESTAQUE — ASYMMETRIC BENTO GRID */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Novidades & Comunicados
            </h2>
            <p className="mt-1.5 text-sm text-[#999999]">
              Acompanhe melhorias técnicas, lançamentos e avisos oficiais da equipa efRon TV+.
            </p>
          </div>
          <Link
            to="/novidades"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#FF263F] hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            <span>Ver todas as novidades</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading && latestNews.length === 0 ? (
          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-72 animate-pulse rounded-xl border border-white/10 bg-[#111114]" />
            ))}
          </div>
        ) : latestNews.length === 0 ? (
          <div className="mt-8 rounded-xl border border-white/10 bg-[#111114] p-10 text-center text-sm text-[#999999]">
            Ainda não existem publicações disponíveis.
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {latestNews[0] && (
              <Link
                to={`/novidades/${latestNews[0].slug}`}
                className="group lg:col-span-7 flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#111114] transition-colors duration-150 hover:border-white/25"
              >
                {latestNews[0].image_url && (
                  <div className="aspect-video w-full overflow-hidden bg-[#080808]">
                    <SafeImage
                      src={latestNews[0].image_url}
                      alt={latestNews[0].title}
                      fallbackTitle={latestNews[0].title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  </div>
                )}
                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#999999]">
                      <span className="font-medium text-[#FF263F]">{latestNews[0].category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatDatePT(latestNews[0].published_at)}</span>
                      {latestNews[0].is_pinned && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-white">Em destaque</span>
                        </>
                      )}
                    </div>
                    <h3 className="mt-2.5 font-display text-xl font-bold text-white group-hover:text-[#FF263F] transition-colors text-balance">
                      {latestNews[0].title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#999999] line-clamp-2">
                      {latestNews[0].summary}
                    </p>
                  </div>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                    Ler artigo completo
                    <ArrowRight className="h-3.5 w-3.5 text-[#E50920]" />
                  </span>
                </div>
              </Link>
            )}

            <div className="lg:col-span-5 flex flex-col gap-4">
              {latestNews.slice(1, 4).map((article) => (
                <Link
                  key={article.id}
                  to={`/novidades/${article.slug}`}
                  className="group flex gap-4 rounded-xl border border-white/10 bg-[#111114] p-4 transition-colors duration-150 hover:border-white/25"
                >
                  {article.image_url && (
                    <div className="h-24 w-32 shrink-0 overflow-hidden rounded-lg bg-[#080808]">
                      <SafeImage
                        src={article.image_url}
                        alt={article.title}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs text-[#999999]">
                      <span className="text-[#FF263F] font-medium">{article.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatDatePT(article.published_at)}</span>
                    </div>
                    <h3 className="mt-1.5 font-display text-base font-semibold text-white line-clamp-2 group-hover:text-[#FF263F] transition-colors">
                      {article.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#999999] line-clamp-1">{article.summary}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* CENTRAL DE ATUALIZAÇÕES — BALANCED 2-COLUMN SPLIT */}
      {currentUpdate && (
        <section className="border-y border-white/10 bg-[#111114]">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
              <div className={currentUpdate.banner_url ? 'lg:col-span-6 flex flex-col justify-center' : 'lg:col-span-12 flex flex-col justify-center'}>
                <div className="flex items-center gap-2 text-xs text-[#999999]">
                  <span className="font-semibold text-[#00C875]">Versão Atual Disponível</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-white">v{currentUpdate.version}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{formatDatePT(currentUpdate.release_date)}</span>
                </div>

                <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-white text-balance">
                  {currentUpdate.title}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#999999]">
                  {currentUpdate.description}
                </p>

                {features.length > 0 && (
                  <ul className="mt-6 space-y-2.5 text-sm text-white/90">
                    {features.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#00C875]" aria-hidden="true" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <Link
                    to="/atualizacoes"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#E50920] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#FF263F] whitespace-nowrap shrink-0"
                  >
                    <ArrowDownToLine className="h-4 w-4" aria-hidden="true" />
                    <span>Baixar Agora</span>
                  </Link>
                  <Link
                    to="/atualizacoes"
                    className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-[#999999] hover:text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Ver notas de lançamento e versões anteriores</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>

              {currentUpdate.banner_url && (
                <div className="lg:col-span-6">
                  <div className="h-full min-h-[280px] overflow-hidden rounded-xl border border-white/10 bg-[#080808]">
                    <SafeImage
                      src={currentUpdate.banner_url}
                      alt={currentUpdate.title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* SORTEIOS DE TOKENS + VENCEDORES RECENTES */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Active Giveaways */}
          <div className="lg:col-span-7">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">Sorteios Oficiais de Tokens</h2>
                <p className="mt-1 text-sm text-[#999999]">
                  Participação gratuita sem necessidade de criar conta.
                </p>
              </div>
              <Link
                to="/sorteios"
                className="text-sm font-semibold text-[#FF263F] hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Ver sorteios
              </Link>
            </div>

            <div className="mt-6 space-y-4">
              {activeGiveaways.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-[#111114] p-8 text-sm text-[#999999]">
                  Não há sorteios ativos neste momento. Acompanhe a página de Sorteios para novas campanhas.
                </div>
              ) : (
                activeGiveaways.map((g) => (
                  <div
                    key={g.id}
                    className="flex flex-col justify-between gap-5 rounded-xl border border-white/10 bg-[#111114] p-6 sm:flex-row sm:items-center"
                  >
                    {g.banner_url && (
                      <div className="h-20 w-full shrink-0 overflow-hidden rounded-lg bg-[#080808] sm:w-32">
                        <SafeImage
                          src={g.banner_url}
                          alt={g.title}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#999999]">
                        <span className="font-semibold text-[#00C875]">Inscrições Abertas</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{g.winner_count} vencedores</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">Encerra a {formatDatePT(g.end_date)}</span>
                      </div>
                      <h3 className="mt-2 font-display text-lg font-bold text-white">{g.title}</h3>
                      <p className="mt-1 text-sm text-[#999999]">Prémio: {g.prize_name}</p>
                    </div>
                    <Link
                      to={`/sorteios?destaque=${g.id}`}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#E50920] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#FF263F] whitespace-nowrap shrink-0"
                    >
                      <Gift className="h-4 w-4" aria-hidden="true" />
                      <span>Participar</span>
                    </Link>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recent Winners */}
          <div className="lg:col-span-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">Últimos Vencedores</h2>
                <p className="mt-1 text-sm text-[#999999]">Resultados auditados e publicados.</p>
              </div>
              <Link
                to="/vencedores"
                className="text-sm font-semibold text-[#FF263F] hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Histórico
              </Link>
            </div>

            <div className="mt-6 overflow-hidden rounded-xl border border-white/10 bg-[#111114]">
              {recentWinners.length === 0 ? (
                <div className="p-8 text-sm text-[#999999]">Nenhum resultado publicado até ao momento.</div>
              ) : (
                <ul className="divide-y divide-white/10">
                  {recentWinners.slice(0, 5).map((w) => (
                    <li key={w.id} className="flex items-center justify-between gap-4 px-5 py-4">
                      <div className="min-w-0">
                        <p className="flex items-center gap-2 text-sm font-semibold text-white truncate">
                          <Trophy className="h-3.5 w-3.5 shrink-0 text-[#E50920]" aria-hidden="true" />
                          <span className="truncate">{w.display_name}</span>
                        </p>
                        <p className="mt-0.5 text-xs text-[#999999] truncate">{w.prize_name}</p>
                      </div>
                      <span
                        className={`text-xs font-medium whitespace-nowrap shrink-0 ${
                          w.delivery_status === 'delivered'
                            ? 'text-[#00C875]'
                            : w.delivery_status === 'assigned'
                              ? 'text-white'
                              : 'text-[#999999]'
                        }`}
                      >
                        {w.delivery_status === 'delivered'
                          ? 'Entregue'
                          : w.delivery_status === 'assigned'
                            ? 'Token atribuído'
                            : 'Em processamento'}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* COMPATIBILITY & OFFICIAL ANNOUNCEMENTS */}
      <section className="border-t border-white/10 bg-[#111114]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            <div className="rounded-xl border border-white/10 bg-[#080808] p-6">
              <Smartphone className="h-6 w-6 text-[#E50920]" aria-hidden="true" />
              <h3 className="mt-4 font-display text-lg font-bold text-white">Telemóveis & Tablets</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#999999]">
                Interface leve desenhada para Android e ecrãs táteis, com reprodução rápida mesmo em dados móveis.
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#080808] p-6">
              <Tv className="h-6 w-6 text-[#E50920]" aria-hidden="true" />
              <h3 className="mt-4 font-display text-lg font-bold text-white">Smart TV & TV Box</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#999999]">
                Controlo direcional fluido por comando remoto, grelha legível à distância e suporte a alta definição.
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#080808] p-6">
              <ShieldCheck className="h-6 w-6 text-[#00C875]" aria-hidden="true" />
              <h3 className="mt-4 font-display text-lg font-bold text-white">Comunicados Recentes</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#999999]">
                {announcements[0]
                  ? `${announcements[0].title} — ${announcements[0].message}`
                  : 'Sem comunicados pendentes no momento.'}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
