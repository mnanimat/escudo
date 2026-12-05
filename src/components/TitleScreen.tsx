import { useEffect, useState } from 'react';
import {
  ShieldCheck,
  FileText,
  FlaskConical,
  SearchCheck,
  FileCode2,
  LockKeyhole,
  CheckCircle2,
} from 'lucide-react';

interface TitleScreenProps {
  onStart: (initialTab?: 'verifier' | 'vault' | 'submission') => void;
}

export function TitleScreen({ onStart }: TitleScreenProps) {
  const [bgFailed, setBgFailed] = useState(false);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onStart('verifier');
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onStart]);

  return (
    <main className="min-h-screen w-full bg-[#0B1117] text-slate-100">
      {/* Hero Stage with Illustrated Key-Art Backdrop */}
      <section className="relative min-h-[78vh] w-full overflow-hidden flex flex-col justify-between border-b border-white/10">
        {!bgFailed ? (
          <img
            src="/src/assets/images/title_bg_1796479620077.jpg"
            alt="Cofre digital blindado do Sentinela Glina"
            referrerPolicy="no-referrer"
            onError={() => setBgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#0B1117] via-[#0F1E23] to-[#08241C]" />
        )}

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0B1117]/95 via-[#0B1117]/80 to-[#0B1117]/30"
        />

        <div className="relative z-10 flex-1 flex items-center px-6 sm:px-12 lg:px-20 py-12">
          <div className="max-w-2xl space-y-6 animate-settle">
            {/* Bespoke inline SVG Title Lockup */}
            <svg
              viewBox="0 0 460 92"
              className="w-full max-w-[420px] h-auto"
              role="img"
              aria-label="Sentinela Glina"
            >
              <g>
                <path
                  d="M36 10 L62 20 V44 C62 61 50 74 36 81 C22 74 10 61 10 44 V20 Z"
                  fill="#0F2922"
                  stroke="#10B981"
                  strokeWidth="3"
                />
                <path
                  d="M26 44 L33 51 L47 35"
                  fill="none"
                  stroke="#34D399"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <text
                  x="80"
                  y="45"
                  fill="#F8FAFC"
                  fontFamily="Outfit, sans-serif"
                  fontWeight="700"
                  fontSize="35"
                  letterSpacing="-0.5"
                >
                  SENTINELA GLINA
                </text>
                <text
                  x="82"
                  y="71"
                  fill="#94A3B8"
                  fontFamily="DM Sans, sans-serif"
                  fontWeight="500"
                  fontSize="14.5"
                  letterSpacing="0.3"
                >
                  Escudo do Investidor &amp; Cofre Blindado · Desafio D-10
                </text>
              </g>
            </svg>

            <h1 className="text-3xl sm:text-5xl font-semibold text-white tracking-tight text-balance leading-tight">
              Não caia no golpe nem deixe invadir.
            </h1>

            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
              Uma solução interativa dupla para o Desafio D-10 do Hacklab Glina: protege investidores em até 10 segundos
              com a mascote Lina e comprova no laboratório Raio-X a blindagem completa do backend.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <button
                type="button"
                data-start="true"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onStart('verifier');
                }}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-slate-950 font-semibold text-base transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
              >
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                Iniciar Missão (Verificador 10s)
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onStart('vault');
                }}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-[#131C26] hover:bg-[#1B2735] border border-white/15 text-slate-100 font-medium text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
              >
                <FlaskConical className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                Abrir Cofre Raio-X
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onStart('submission');
                }}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-[#131C26] hover:bg-[#1B2735] border border-white/15 text-slate-100 font-medium text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
              >
                <FileText className="w-4 h-4 text-slate-300" aria-hidden="true" />
                Respostas &amp; Roteiro Pitch
              </button>
            </div>
          </div>
        </div>

        <div className="relative z-10 px-6 sm:px-12 lg:px-20 pb-5">
          <p className="text-xs sm:text-sm text-slate-400 tracking-wide">
            Enter Iniciar · Sem login e sem baixar nada · Laboratório isolado com dados fictícios (Edital 4.4 e 4.5)
          </p>
        </div>
      </section>

      {/* Explanatory Overview Section (Criteria & Deliverables of Edital D-10) */}
      <section aria-label="Como funciona o Sentinela Glina" className="max-w-[1280px] mx-auto px-6 sm:px-12 py-12 space-y-12">
        <div className="max-w-3xl space-y-2">
          <h2 className="text-2xl sm:text-3xl font-semibold text-white">
            Como o Sentinela Glina resolve as duas frentes do Desafio D-10
          </h2>
          <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
            Projetado exatamente para os entregáveis do Anexo I e critérios do Anexo III do Edital nº 01/2026: clareza
            imediata para o investidor leigo e prova técnica executável para a banca.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <article className="rounded-2xl bg-[#131C26] border border-white/10 p-6 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-300">
              <SearchCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="text-lg font-semibold text-white">1. Verificador contra Registro Assinado</h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              Valida links, carteiras 0x, e-mails/telefones e hashes SHA-256 em menos de 10 segundos contra o registro
              assinado da Glina, com análise contextual por IA Gemini para mensagens inéditas.
            </p>
          </article>

          <article className="rounded-2xl bg-[#131C26] border border-white/10 p-6 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-300">
              <FileCode2 className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="text-lg font-semibold text-white">2. Decodificador de Transações e Anti-Jargão</h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              Traduz códigos técnicos de blockchain (como aprovações ilimitadas 0x095ea7b3, transfer e permit) e golpes
              de typosquatting para português simples com a mascote Lina.
            </p>
          </article>

          <article className="rounded-2xl bg-[#131C26] border border-white/10 p-6 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-300">
              <LockKeyhole className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="text-lg font-semibold text-white">3. Cofre Blindado (Laboratório Raio-X)</h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              Ambiente próprio isolado com dados fictícios onde você simula ataques reais (SQLi, IDOR, Webhook HMAC,
              Chaves e Limite de Requisições HTTP 429), vê os patches e roda testes automatizados.
            </p>
          </article>
        </div>

        {/* Edital Checklist Strip */}
        <div className="rounded-2xl bg-[#131C26] border border-white/10 p-6 grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          <div className="space-y-2">
            <h3 className="text-base font-semibold text-white">Conformidade Total com o Edital nº 01/2026</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Em conformidade com os itens 4.4, 4.5 e 9.2-A: nenhum sistema externo é testado; todos os ataques rodam
              em nosso laboratório isolado com dados fictícios, diretamente no navegador, sem cadastro e sem downloads.
            </p>
          </div>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-sm text-slate-200">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
              Registro assinado verificável
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
              Decodificador em português
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
              Rate limit real (HTTP 429)
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
              Relatório &amp; 5 testes automáticos
            </li>
          </ul>
        </div>
      </section>
    </main>
  );
}
