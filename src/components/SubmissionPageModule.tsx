import { useEffect, useRef, useState } from 'react';
import {
  Copy,
  Check,
  RotateCcw,
  Bold,
  Italic,
  Heading2,
  List,
  Link2,
  Image as ImageIcon,
  Youtube,
  Eye,
  Edit3,
  Video,
} from 'lucide-react';

interface SubmissionData {
  summary: string;
  pitchUrl: string;
  repoUrl: string;
  solutionUrl: string;
  details: string;
  aiUsage: string;
}

const STORAGE_KEY = 'sentinela_glina_submission_v2';

const PITCH_SCRIPT = `[0:00 - 0:25] ABERTURA E PROBLEMA (Impacto)
"Todo investidor corre dois riscos invisíveis: cair em um golpe de link ou transação falsa que ele não consegue entender, ou ter suas cotas adulteradas por uma falha na API por trás da plataforma. Foi para resolver exatamente as duas frentes do Desafio D-10 que criamos o Sentinela Glina."

[0:25 - 1:15] FRENTE 1: VERIFICADOR EM 10s + DECODIFICADOR DE TRANSAÇÕES (Criatividade e UX)
[Mostrar na tela a página inicial explicativa e clicar em Iniciar Missão]
"Na Frente do Investidor, o usuário conta com a mascote Lina em um desafio interativo de 10 segundos e no verificador livre 'Isto é oficial?'. Se alguém recebe um link imitando a Glina — como gl1na-saque-pix.xyz — ou uma carteira 0x não listada, o sistema confere contra nosso registro assinado criptograficamente e aciona o Decodificador Anti-Jargão em português simples."
[Colar o calldata 0x095ea7b3... na tela]
"E mais: se o investidor colar uma transação técnica de blockchain, o nosso Decodificador de Transações traduz na hora: 'PERIGO: você está dando permissão ilimitada para um endereço desconhecido sacar suas cotas'. Para mensagens inéditas, o backend aciona a IA Gemini mantendo qualquer chave fora do navegador."

[1:15 - 2:20] FRENTE 2: COFRE BLINDADO - LABORATÓRIO RAIO-X (Validação e Relevância)
[Clicar na aba 2. Cofre Blindado (Raio-X)]
"Conforme o item 4.5 do Edital, montamos nosso próprio laboratório isolado com dados fictícios para reproduzir e corrigir cinco falhas críticas: SQL Injection, IDOR, Webhook sem assinatura HMAC, Exposição de Segredos e ausência de Limite de Requisições."
[Clicar em 'Simular Ataque no Sistema Antigo' -> mostrar tabela vermelha]
"Veja ao vivo: no sistema antigo, o invasor multiplica cotas para 99.999 ou envia uma rajada de 12 requisições sem bloqueio."
[Clicar em 'Testar no Sistema Blindado' -> clicar em 'Executar Testes (5/5)']
"No sistema blindado, cada ataque é barrado com HTTP 400, 401, 403 ou 429 Too Many Requests, com código Antes vs. Depois, relatório de falhas exportável e 5 testes automatizados passando em verde."

[2:20 - 2:55] FECHAMENTO E CHECKLIST DO EDITAL
"O Sentinela Glina roda direto no navegador, sem login e sem baixar nada, com código em repositório público e documentação completa das licenças permissivas e dados fictícios. Em 10 segundos, protegemos o investidor; em tempo real, blindamos o cofre. Muito obrigado!"`;

function getDefaultSubmission(): SubmissionData {
  const originUrl =
    typeof window !== 'undefined' && window.location.origin.startsWith('http')
      ? window.location.origin
      : 'https://sentinela-glina.app';

  return {
    summary:
      'Sentinela Glina resolve as duas frentes do Desafio D-10 em uma experiência interativa navegável (sem login e sem baixar nada): (1) Frente do Investidor — Verificador "Isto é oficial?" em até 10 segundos contra registro assinado, com a mascote Lina (Explicando, Alerta e Comemorando), Decodificador Anti-Jargão e Decodificador de Transações em português (traduzindo aprovações ilimitadas 0x095ea7b3 e transferências); (2) Frente da Infraestrutura — Cofre Blindado (Laboratório Raio-X isolado próprio com dados fictícios), onde jurados simulam ataques reais (SQL Injection, IDOR, Webhook sem HMAC, Exposição de Segredos e Rajada sem Rate Limit), comprovam o bloqueio (HTTP 400/401/403/429), executam 5 testes automatizados e exportam o relatório de falhas.',
    pitchUrl: 'https://',
    repoUrl: 'https://',
    solutionUrl: originUrl,
    details: `## 1. O Problema e a Proposta do Sentinela Glina
O Desafio D-10 exige defesa em duas camadas complementares: impedir que o investidor caia em golpes de engenharia social/blockchain e impedir invasões na infraestrutura convencional ao redor dos ativos. O **Sentinela Glina** entrega ambas as frentes em um único aplicativo web público.

## 2. O que a Solução Faz
- **Página Inicial Explicativa:** Apresenta o fluxo, os critérios do Edital e permite iniciar o teste em 1 clique, sem login e sem downloads.
- **Verificador "Isto é oficial?" em 10s:** Valida links (detectando typosquatting e TLDs descartáveis), carteiras \`0x...\`, e-mails/telefones de assessores e hashes SHA-256 contra um registro assinado, exibindo a assinatura verificada.
- **Decodificador de Transações em Português:** Interpreta payloads técnicos (\`approve\` ilimitado \`0x095ea7b3...\`, \`transfer\`, \`permit\`) e traduz em português claro o risco antes da assinatura.
- **Cofre Blindado (Laboratório Raio-X):** Cópia isolada própria que permite clicar em **"Simular Ataque no Sistema Antigo"** e **"Testar no Sistema Blindado"** para SQL Injection, IDOR, Webhook HMAC, Exposição de Chaves e Limite de Requisições (HTTP 429).

## 3. Como Testar no Navegador
1. Na tela inicial, clique em **Iniciar Missão** para jogar os 8 casos cronometrados (10s por caso) ou use o verificador livre colando qualquer link, carteira ou calldata (há 5 botões de teste rápido).
2. Clique na aba **2. Cofre Blindado (Raio-X)**, alterne entre as 5 vulnerabilidades, simule o ataque antigo, teste o sistema blindado, clique em **Executar Testes (5/5)** e em **Exportar Relatório de Falhas**.

## 4. Tecnologias, Testes e Defesas de Base
- **Stack:** React 19, TypeScript, Tailwind CSS v4, Express, Node.js (\`node:crypto\` e \`node:test\`) e Google Gemini SDK (\`@google/genai\`).
- **Defesas de Base (D-10):** Limite de requisições real (\`X-RateLimit-*\` e \`HTTP 429\`), validação estrita de entrada (tipo inteiro, tamanho máximo 64kb) e isolamento de segredos exclusivamente em variáveis de servidor (\`process.env\`).
- **Testes Automatizados:** 10 testes unitários (\`src/game/*.test.ts\`) + suíte de 5 asserções executáveis ao vivo na rota \`POST /api/tests/run\`.

## 5. Declarações Obrigatórias (Itens 4.4, 4.5 e 9.5 do Edital)
- **Dados Fictícios e Laboratório Isolado:** Todo o sistema de cotas, investidores (#101, #102, #103), carteiras de treino, chaves de demonstração e registros assinados são 100% fictícios e rodam exclusivamente no laboratório isolado montado pela equipe. Nenhum sistema externo ou da GLINA foi testado.
- **Limitações:** O registro assinado e os dados de custódia são simulados para demonstração funcional; a análise contextual por IA exige a variável \`GEMINI_API_KEY\` configurada no servidor (enquanto a verificação por registro assinado e decodificador de transações funciona instantaneamente mesmo offline).
- **Componentes de Terceiros e Licenças Permissivas:** React (MIT), React DOM (MIT), Vite (MIT), Express (MIT), Tailwind CSS (MIT), Lucide React (ISC), Motion (MIT), Dotenv (BSD-2-Clause), @google/genai (Apache-2.0). Nenhum componente copyleft foi utilizado.`,
    aiUsage:
      'A Inteligência Artificial foi usada de forma transparente em duas camadas: (1) No produto final em produção, o backend Express (/api/verify) utiliza o modelo Gemini via SDK oficial @google/genai (com thinkingLevel baixo e responseSchema JSON estruturado) para analisar mensagens inéditas e links externos fora do registro assinado determinístico, alimentando o Decodificador Anti-Jargão da Lina em português claro em menos de 10 segundos — com a chave GEMINI_API_KEY isolada exclusivamente no servidor; (2) No desenvolvimento, ferramentas de IA apoiaram a criação das ilustrações originais da mascote Lina e do cofre digital, a estruturação dos testes automatizados (node:test) e a revisão de segurança das rotas e patches.',
  };
}

export function SubmissionPageModule() {
  const [form, setForm] = useState<SubmissionData>(() => {
    if (typeof window === 'undefined') return getDefaultSubmission();
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return { ...getDefaultSubmission(), ...JSON.parse(saved) };
      }
    } catch {
      // Ignore storage errors
    }
    return getDefaultSubmission();
  });

  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [previewDetails, setPreviewDetails] = useState(false);
  const detailsRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(form));
    } catch {
      // Ignore storage errors
    }
  }, [form]);

  const copyField = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(key);
      setTimeout(() => setCopiedField(null), 1800);
    } catch {
      // Ignore clipboard unavailability
    }
  };

  const insertFormatting = (prefix: string, suffix = '', placeholder = 'texto') => {
    const el = detailsRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const current = form.details;
    const selected = current.slice(start, end) || placeholder;
    const next = current.slice(0, start) + prefix + selected + suffix + current.slice(end);
    setForm((prev) => ({ ...prev, details: next.slice(0, 15000) }));
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    }, 0);
  };

  const countClass = (len: number, max: number) =>
    len > max ? 'text-rose-400 font-semibold' : 'text-slate-400';

  return (
    <div className="max-w-[980px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <h1 className="text-xl sm:text-2xl font-semibold text-white">
            Respostas Oficiais (Edital D-10) &amp; Roteiro do Pitch
          </h1>
          <p className="text-sm text-slate-400">
            Textos prontos aderentes ao Edital nº 01/2026 com contadores exatos e roteiro completo de 3 minutos para
            gravação.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setForm(getDefaultSubmission())}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#131C26] hover:bg-[#1B2735] border border-white/15 text-xs font-medium text-slate-200 cursor-pointer transition-colors whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          Restaurar Modelo
        </button>
      </div>

      {/* Built-in 3-Minute Pitch Script Card */}
      <section className="rounded-2xl bg-[#131C26] border border-emerald-500/35 p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Video className="w-4 h-4 text-emerald-400" aria-hidden="true" />
            <h2 className="text-sm sm:text-base font-semibold text-white">
              Roteiro Pronto para o Vídeo Pitch (2 min 55 s)
            </h2>
          </div>
          <button
            type="button"
            onClick={() => copyField('pitchScript', PITCH_SCRIPT)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B1117] hover:bg-[#1B2735] border border-white/10 text-xs text-slate-200 cursor-pointer whitespace-nowrap"
          >
            {copiedField === 'pitchScript' ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            {copiedField === 'pitchScript' ? 'Roteiro Copiado' : 'Copiar Roteiro'}
          </button>
        </div>
        <pre className="rounded-xl bg-[#0B1117] border border-white/10 p-4 text-xs sm:text-sm text-slate-200 whitespace-pre-wrap font-sans leading-relaxed max-h-64 overflow-y-auto">
          {PITCH_SCRIPT}
        </pre>
      </section>

      <div className="space-y-5">
        {/* 1. Resumo do projeto (0 / 1.500) */}
        <section className="rounded-2xl bg-[#131C26] border border-white/10 p-5 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="field-summary" className="text-sm font-semibold text-white">
              Resumo do projeto
            </label>
            <div className="flex items-center gap-3 shrink-0">
              <span className={`text-xs font-mono tabular-nums whitespace-nowrap ${countClass(form.summary.length, 1500)}`}>
                {form.summary.length} / 1.500
              </span>
              <button
                type="button"
                onClick={() => copyField('summary', form.summary)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0B1117] hover:bg-[#1B2735] border border-white/10 text-xs text-slate-200 cursor-pointer whitespace-nowrap"
              >
                {copiedField === 'summary' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedField === 'summary' ? 'Copiado' : 'Copiar'}
              </button>
            </div>
          </div>
          <textarea
            id="field-summary"
            rows={4}
            maxLength={1500}
            value={form.summary}
            onChange={(e) => setForm((p) => ({ ...p, summary: e.target.value }))}
            className="w-full rounded-xl bg-[#0B1117] border border-white/15 focus:border-emerald-400 focus:outline-none p-3.5 text-sm text-slate-100 leading-relaxed"
          />
          <p className="text-xs text-slate-400">Até 1.500 caracteres, incluindo espaços.</p>
        </section>

        {/* 2, 3, 4: Links (0 / 500) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
          <section className="rounded-2xl bg-[#131C26] border border-white/10 p-5 flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="field-pitch" className="text-sm font-semibold text-white">
                Link para o vídeo pitch
              </label>
              <span className={`text-xs font-mono tabular-nums whitespace-nowrap shrink-0 ${countClass(form.pitchUrl.length, 500)}`}>
                {form.pitchUrl.length} / 500
              </span>
            </div>
            <div className="space-y-2">
              <input
                id="field-pitch"
                type="url"
                maxLength={500}
                value={form.pitchUrl}
                onChange={(e) => setForm((p) => ({ ...p, pitchUrl: e.target.value }))}
                placeholder="https://"
                className="w-full rounded-xl bg-[#0B1117] border border-white/15 focus:border-emerald-400 focus:outline-none px-3.5 py-2.5 text-sm text-slate-100 font-mono"
              />
              <p className="text-xs text-slate-400">
                Vídeo de até 3 minutos, com acesso público (YouTube, Vimeo, Google Drive aberto).
              </p>
            </div>
          </section>

          <section className="rounded-2xl bg-[#131C26] border border-white/10 p-5 flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="field-repo" className="text-sm font-semibold text-white">
                Link do repositório público
              </label>
              <span className={`text-xs font-mono tabular-nums whitespace-nowrap shrink-0 ${countClass(form.repoUrl.length, 500)}`}>
                {form.repoUrl.length} / 500
              </span>
            </div>
            <div className="space-y-2">
              <input
                id="field-repo"
                type="url"
                maxLength={500}
                value={form.repoUrl}
                onChange={(e) => setForm((p) => ({ ...p, repoUrl: e.target.value }))}
                placeholder="https://"
                className="w-full rounded-xl bg-[#0B1117] border border-white/15 focus:border-emerald-400 focus:outline-none px-3.5 py-2.5 text-sm text-slate-100 font-mono"
              />
              <p className="text-xs text-slate-400">Por exemplo, GitHub. O repositório precisa estar público.</p>
            </div>
          </section>

          <section className="rounded-2xl bg-[#131C26] border border-white/10 p-5 flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="field-solution" className="text-sm font-semibold text-white">
                Link da solução
              </label>
              <div className="flex items-center gap-2 shrink-0">
                <span className={`text-xs font-mono tabular-nums whitespace-nowrap ${countClass(form.solutionUrl.length, 500)}`}>
                  {form.solutionUrl.length} / 500
                </span>
                <button
                  type="button"
                  onClick={() => copyField('solution', form.solutionUrl)}
                  aria-label="Copiar link da solução"
                  className="p-1 rounded bg-[#0B1117] border border-white/10 text-slate-300 hover:text-white cursor-pointer"
                >
                  {copiedField === 'solution' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
            <div className="space-y-2">
              <input
                id="field-solution"
                type="url"
                maxLength={500}
                value={form.solutionUrl}
                onChange={(e) => setForm((p) => ({ ...p, solutionUrl: e.target.value }))}
                placeholder="https://"
                className="w-full rounded-xl bg-[#0B1117] border border-white/15 focus:border-emerald-400 focus:outline-none px-3.5 py-2.5 text-sm text-slate-100 font-mono"
              />
              <p className="text-xs text-slate-400">
                Link público da solução funcionando no navegador, sem login e sem baixar nada.
              </p>
            </div>
          </section>
        </div>

        {/* 5. Detalhes do projeto (0 / 15.000) */}
        <section className="rounded-2xl bg-[#131C26] border border-white/10 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label htmlFor="field-details" className="text-sm font-semibold text-white">
              Detalhes do projeto
            </label>
            <div className="flex items-center gap-3">
              <span className={`text-xs font-mono tabular-nums ${countClass(form.details.length, 15000)}`}>
                {form.details.length.toLocaleString('pt-BR')} / 15.000
              </span>
              <button
                type="button"
                onClick={() => setPreviewDetails((v) => !v)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0B1117] hover:bg-[#1B2735] border border-white/10 text-xs text-slate-200 cursor-pointer"
              >
                {previewDetails ? <Edit3 className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {previewDetails ? 'Editar' : 'Pré-visualizar'}
              </button>
              <button
                type="button"
                onClick={() => copyField('details', form.details)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0B1117] hover:bg-[#1B2735] border border-white/10 text-xs text-slate-200 cursor-pointer"
              >
                {copiedField === 'details' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedField === 'details' ? 'Copiado' : 'Copiar'}
              </button>
            </div>
          </div>

          {!previewDetails && (
            <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-[#0B1117] border border-white/10">
              <button
                type="button"
                title="Negrito"
                onClick={() => insertFormatting('**', '**', 'negrito')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                <Bold className="w-3.5 h-3.5" /> B
              </button>
              <button
                type="button"
                title="Itálico"
                onClick={() => insertFormatting('*', '*', 'itálico')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-xs italic text-slate-200 cursor-pointer"
              >
                <Italic className="w-3.5 h-3.5" /> I
              </button>
              <button
                type="button"
                onClick={() => insertFormatting('\n## ', '\n', 'Título da Seção')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-xs text-slate-200 cursor-pointer"
              >
                <Heading2 className="w-3.5 h-3.5" /> Título
              </button>
              <button
                type="button"
                onClick={() => insertFormatting('\n- ', '', 'Item da lista')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-xs text-slate-200 cursor-pointer"
              >
                <List className="w-3.5 h-3.5" /> Lista
              </button>
              <button
                type="button"
                onClick={() => insertFormatting('[', '](https://)', 'Texto do link')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-xs text-slate-200 cursor-pointer"
              >
                <Link2 className="w-3.5 h-3.5" /> Link
              </button>
              <button
                type="button"
                onClick={() => insertFormatting('![', '](https://)', 'Descrição da imagem')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-xs text-slate-200 cursor-pointer"
              >
                <ImageIcon className="w-3.5 h-3.5" /> Imagem
              </button>
              <button
                type="button"
                onClick={() => insertFormatting('\n[Vídeo do YouTube](https://youtube.com/watch?v=', ')\n', 'ID_DO_VIDEO')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-xs text-slate-200 cursor-pointer"
              >
                <Youtube className="w-3.5 h-3.5 text-rose-400" /> Vídeo do YouTube
              </button>
            </div>
          )}

          {!previewDetails ? (
            <textarea
              ref={detailsRef}
              id="field-details"
              rows={12}
              maxLength={15000}
              value={form.details}
              onChange={(e) => setForm((p) => ({ ...p, details: e.target.value }))}
              className="w-full rounded-xl bg-[#0B1117] border border-white/15 focus:border-emerald-400 focus:outline-none p-3.5 text-sm text-slate-100 leading-relaxed font-mono"
            />
          ) : (
            <div className="rounded-xl bg-[#0B1117] border border-white/15 p-5 space-y-3 text-sm text-slate-200 leading-relaxed whitespace-pre-wrap">
              {form.details}
            </div>
          )}
          <p className="text-xs text-slate-400">No máximo 15.000 caracteres, incluindo espaços.</p>
        </section>

        {/* 6. Uso de IA (0 / 3.000) */}
        <section className="rounded-2xl bg-[#131C26] border border-white/10 p-5 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="field-ai" className="text-sm font-semibold text-white">
              Uso de IA
            </label>
            <div className="flex items-center gap-3">
              <span className={`text-xs font-mono tabular-nums ${countClass(form.aiUsage.length, 3000)}`}>
                {form.aiUsage.length.toLocaleString('pt-BR')} / 3.000
              </span>
              <button
                type="button"
                onClick={() => copyField('aiUsage', form.aiUsage)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0B1117] hover:bg-[#1B2735] border border-white/10 text-xs text-slate-200 cursor-pointer"
              >
                {copiedField === 'aiUsage' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedField === 'aiUsage' ? 'Copiado' : 'Copiar'}
              </button>
            </div>
          </div>
          <textarea
            id="field-ai"
            rows={5}
            maxLength={3000}
            value={form.aiUsage}
            onChange={(e) => setForm((p) => ({ ...p, aiUsage: e.target.value }))}
            className="w-full rounded-xl bg-[#0B1117] border border-white/15 focus:border-emerald-400 focus:outline-none p-3.5 text-sm text-slate-100 leading-relaxed"
          />
          <p className="text-xs text-slate-400">
            Conte como a Inteligência Artificial foi usada na construção do projeto. Até 3.000 caracteres.
          </p>
        </section>
      </div>
    </div>
  );
}
