import { useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, Mail, MessageSquare, Send } from 'lucide-react';
import { submitSupportMessage } from '../lib/firestoreApi';
import type { SiteSettings } from '../types';

interface HelpPageProps {
  settings: SiteSettings | null;
}

interface FaqItem {
  category: string;
  question: string;
  answer: string;
}

const FAQS: FaqItem[] = [
  {
    category: 'Instalação',
    question: 'Como instalar o aplicativo efRon TV+ no Android ou TV Box?',
    answer:
      'Aceda à página Atualizações deste site oficial, clique em BAIXAR AGORA para obter o ficheiro APK oficial e abra-o no gestor de ficheiros do seu equipamento. Caso o sistema peça autorização, ative "Instalar apps de fontes desconhecidas" apenas para o navegador ou gestor utilizado.',
  },
  {
    category: 'Instalação',
    question: 'O efRon TV+ exige registo ou conta neste site para fazer download?',
    answer:
      'Não. Todos os downloads oficiais, notícias, comunicados e participações nos sorteios do site são totalmente públicos e não exigem login nem criação de conta.',
  },
  {
    category: 'Atualização',
    question: 'Como saber se estou a usar a versão mais recente?',
    answer:
      'Compare o número de versão exibido nas definições do aplicativo com a versão indicada no topo da nossa Central de Atualizações. Sempre que houver uma atualização recomendada ou obrigatória, o pacote oficial estará listado lá.',
  },
  {
    category: 'Atualização',
    question: 'Preciso desinstalar a versão anterior antes de atualizar?',
    answer:
      'Na maioria dos casos basta instalar o novo APK oficial por cima da versão existente para manter as suas preferências. Só desinstale a versão anterior se o dispositivo apresentar conflito de assinatura.',
  },
  {
    category: 'Reprodução',
    question: 'O que fazer se um vídeo apresentar travamentos ou buffering?',
    answer:
      'Verifique primeiro a estabilidade da sua ligação Wi-Fi ou dados móveis. Dentro do aplicativo efRon TV+, reinicie o reprodutor e certifique-se de que está na versão mais recente disponível na Central de Atualizações.',
  },
  {
    category: 'Assinatura',
    question: 'Como funcionam os tokens de acesso VIP ganhos nos sorteios?',
    answer:
      'Os vencedores apurados nos sorteios oficiais recebem o token diretamente através do contacto fornecido na inscrição (email ou WhatsApp), enviado pela nossa equipa oficial. Nunca partilhe o seu token pessoal com terceiros.',
  },
];

const FAQ_CATEGORIES = ['Todas', 'Instalação', 'Atualização', 'Reprodução', 'Assinatura'];

export function HelpPage({ settings }: HelpPageProps) {
  const [selectedCat, setSelectedCat] = useState('Todas');
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [category, setCategory] = useState('Instalação');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const filteredFaqs = selectedCat === 'Todas' ? FAQS : FAQS.filter((f) => f.category === selectedCat);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await submitSupportMessage({ name, contact, category, subject, message });
      setSent(true);
      setName('');
      setContact('');
      setSubject('');
      setMessage('');
    } catch (err: any) {
      setError(err.message || 'Erro ao enviar mensagem.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Ajuda e Suporte Oficial
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#999999]">
          Respostas rápidas sobre instalação, atualizações, reprodução e tokens, além dos canais diretos da equipa efRon TV+.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Left: FAQs */}
        <div className="lg:col-span-7">
          <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-white/10 bg-[#111114] p-1">
            {FAQ_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCat(cat);
                  setOpenIndex(0);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  selectedCat === cat ? 'bg-[#E50920] text-white' : 'text-[#999999] hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="mt-6 space-y-3">
            {filteredFaqs.map((faq, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div key={faq.question} className="rounded-xl border border-white/10 bg-[#111114] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-white/[0.02]"
                  >
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#FF263F]">
                        {faq.category}
                      </span>
                      <p className="mt-0.5 text-sm font-semibold text-white">{faq.question}</p>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 shrink-0 text-[#999999]" />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0 text-[#999999]" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="border-t border-white/10 px-5 py-4 text-sm leading-relaxed text-[#CCCCCC]">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Official Channels + Support Form */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-xl border border-white/10 bg-[#111114] p-6">
            <h2 className="font-display text-lg font-bold text-white">Canais & Grupos Oficiais</h2>
            <p className="mt-1 text-xs text-[#999999]">
              Utilize apenas os endereços oficiais configurados pela administração.
            </p>

            <div className="mt-4 space-y-3 text-sm">
              {!settings?.official_email && !settings?.official_telegram && !settings?.official_whatsapp && (
                <p className="text-xs text-[#999999]">
                  Nenhum canal de contacto configurado ainda pelo administrador.
                </p>
              )}
              {settings?.official_email && (
                <a
                  href={`mailto:${settings.official_email}`}
                  className="flex items-center justify-between rounded-lg border border-white/10 bg-[#080808] px-4 py-3 text-white hover:border-white/25 transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    <Mail className="h-4 w-4 text-[#E50920]" />
                    <span>Email Oficial</span>
                  </span>
                  <span className="text-xs text-[#999999] truncate max-w-[180px]">{settings.official_email}</span>
                </a>
              )}
              {settings?.official_telegram && (
                <a
                  href={settings.official_telegram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-lg border border-white/10 bg-[#080808] px-4 py-3 text-white hover:border-white/25 transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    <Send className="h-4 w-4 text-[#00C875]" />
                    <span>Grupo Oficial Telegram</span>
                  </span>
                  <span className="text-xs text-[#999999]">Abrir</span>
                </a>
              )}
              {settings?.official_whatsapp && (
                <a
                  href={settings.official_whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-lg border border-white/10 bg-[#080808] px-4 py-3 text-white hover:border-white/25 transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    <MessageSquare className="h-4 w-4 text-[#00C875]" />
                    <span>Canal Oficial WhatsApp</span>
                  </span>
                  <span className="text-xs text-[#999999]">Abrir</span>
                </a>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#111114] p-6">
            <h2 className="font-display text-lg font-bold text-white">Enviar Mensagem de Suporte</h2>
            <p className="mt-1 text-xs text-[#999999]">
              A nossa equipa analisa os pedidos diretamente no centro administrativo.
            </p>

            {sent ? (
              <div className="mt-5 rounded-lg border border-[#00C875]/40 bg-[#00C875]/10 p-5 text-center">
                <CheckCircle2 className="mx-auto h-8 w-8 text-[#00C875]" />
                <p className="mt-2 text-sm font-semibold text-white">Mensagem enviada com sucesso</p>
                <p className="mt-1 text-xs text-[#CCCCCC]">Responderemos através do contacto indicado.</p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="mt-4 text-xs font-semibold text-[#FF263F] hover:text-white"
                >
                  Enviar outra mensagem
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    placeholder="Seu nome"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="h-10 rounded-lg border border-white/15 bg-[#080808] px-3 text-sm text-white placeholder-[#666666] focus:border-[#E50920] focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Email ou WhatsApp"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    className="h-10 rounded-lg border border-white/15 bg-[#080808] px-3 text-sm text-white placeholder-[#666666] focus:border-[#E50920] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="h-10 rounded-lg border border-white/15 bg-[#080808] px-3 text-sm text-white focus:border-[#E50920] focus:outline-none"
                  >
                    <option value="Instalação">Instalação</option>
                    <option value="Atualização">Atualização</option>
                    <option value="Reprodução">Reprodução</option>
                    <option value="Assinatura">Assinatura</option>
                    <option value="Geral">Outro assunto</option>
                  </select>
                  <input
                    type="text"
                    required
                    placeholder="Assunto"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="h-10 rounded-lg border border-white/15 bg-[#080808] px-3 text-sm text-white placeholder-[#666666] focus:border-[#E50920] focus:outline-none"
                  />
                </div>

                <textarea
                  rows={4}
                  required
                  minLength={10}
                  placeholder="Descreva a sua dúvida ou problema..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-[#080808] p-3 text-sm text-white placeholder-[#666666] focus:border-[#E50920] focus:outline-none"
                />

                {error && <p className="text-xs text-[#FF263F]">{error}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[44px] rounded-lg bg-[#E50920] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#FF263F] disabled:opacity-50"
                >
                  {submitting ? 'A enviar...' : 'Enviar Pedido de Suporte'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
