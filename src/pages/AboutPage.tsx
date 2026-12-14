import { Link } from 'react-router-dom';
import { ArrowDownToLine, Layers, Lock, Smartphone, Tv } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import type { SiteSettings } from '../types';

interface AboutPageProps {
  settings: SiteSettings | null;
}

export function AboutPage({ settings }: AboutPageProps) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
        <div className={`${settings?.hero_banner_url ? 'lg:col-span-6' : 'lg:col-span-12 max-w-3xl'} flex flex-col justify-center`}>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#FF263F]">
            Sobre a Plataforma
          </p>
          <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl text-balance">
            {settings?.about_headline || 'efRon TV+ — Sua diversão, em um só lugar.'}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#CCCCCC]">
            {settings?.about_body ||
              'Portal oficial da aplicação efRon TV+. Consulte novidades, atualizações oficiais, sorteios e suporte num único lugar.'}
          </p>

          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              to="/atualizacoes"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#E50920] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#FF263F]"
            >
              <ArrowDownToLine className="h-4 w-4" />
              <span>Ir para Downloads</span>
            </Link>
            <Link
              to="/ajuda"
              className="inline-flex min-h-[44px] items-center rounded-lg border border-white/15 bg-[#111114] px-5 py-2.5 text-sm font-semibold text-white hover:border-white/35"
            >
              Centro de Ajuda
            </Link>
          </div>
        </div>

        {settings?.hero_banner_url && (
          <div className="lg:col-span-6">
            <div className="h-full min-h-[300px] overflow-hidden rounded-xl border border-white/10 bg-[#111114]">
              <SafeImage
                src={settings.hero_banner_url}
                alt="efRon TV+"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        )}
      </div>

      {/* Pillars */}
      <div className="mt-16 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-white/10 bg-[#111114] p-6">
          <Smartphone className="h-6 w-6 text-[#E50920]" />
          <h2 className="mt-4 font-display text-lg font-bold text-white">Mobile Otimizado</h2>
          <p className="mt-2 text-sm leading-relaxed text-[#999999]">
            Arranque rápido, consumo reduzido de bateria e reprodução estável em ligações móveis.
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#111114] p-6">
          <Tv className="h-6 w-6 text-[#E50920]" />
          <h2 className="mt-4 font-display text-lg font-bold text-white">Pronto para Sala</h2>
          <p className="mt-2 text-sm leading-relaxed text-[#999999]">
            Modo dedicado para Android TV, Google TV e TV Box com navegação por comando remoto.
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#111114] p-6">
          <Layers className="h-6 w-6 text-[#E50920]" />
          <h2 className="mt-4 font-display text-lg font-bold text-white">Evolução Contínua</h2>
          <p className="mt-2 text-sm leading-relaxed text-[#999999]">
            Notas de versão transparentes com detalhe das melhorias e correções em cada lançamento.
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#111114] p-6">
          <Lock className="h-6 w-6 text-[#00C875]" />
          <h2 className="mt-4 font-display text-lg font-bold text-white">Distribuição Segura</h2>
          <p className="mt-2 text-sm leading-relaxed text-[#999999]">
            Downloads oficiais publicados exclusivamente neste portal, sem intermediários desconhecidos.
          </p>
        </div>
      </div>
    </div>
  );
}
