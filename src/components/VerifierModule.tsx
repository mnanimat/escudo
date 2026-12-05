import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Search,
  ShieldCheck,
  ShieldAlert,
  Clock,
  ScanLine,
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  FileCode2,
  KeyRound,
} from 'lucide-react';
import {
  analyzeArtifact,
  GAME_CASES,
  OFFICIAL_DOMAINS,
  OFFICIAL_WALLETS,
  OFFICIAL_ADVISOR_EMAILS,
  type VerificationResult,
} from '../game/verifierEngine';
import { soundFx } from '../game/soundFx';
import { LinaMascot, type LinaPose } from './LinaMascot';

interface VerifierModuleProps {
  isPaused: boolean;
  caseIndex: number;
  onCaseResolved: (correct: boolean, stakeBrl: number, bonusPoints: number) => void;
  onNextCase: () => void;
}

const ROUND_TIME_SEC = 10;

const QUICK_SAMPLES = [
  { label: 'Link falso', value: 'https://gl1na-saque-pix.xyz/resgate' },
  { label: 'Carteira oficial', value: '0x7a9f4b2c8e1d0a3f5c6b7e8d9a0c1b2e3f4a5d6c' },
  {
    label: 'Transação perigosa',
    value:
      '0x095ea7b300000000000000000000000099887766554433221100aabbccddeeff00112233ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff',
  },
  { label: 'E-mail suspeito', value: 'suporte.vip.glina@gmail.com' },
  {
    label: 'Comunicado golpe',
    value: 'URGENTE: Sua conta será bloqueada hoje. Envie sua seed phrase de 12 palavras para liberar o saque.',
  },
];

const CATEGORY_LABEL: Record<string, string> = {
  link: 'Link / Domínio',
  wallet: 'Carteira 0x',
  transaction: 'Transação / Calldata',
  contact: 'Assessor / Contato',
  communique: 'Comunicado / Hash',
};

const formatBrl = (val: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(val);

export function VerifierModule({
  isPaused,
  caseIndex,
  onCaseResolved,
  onNextCase,
}: VerifierModuleProps) {
  const currentCase = GAME_CASES[Math.min(caseIndex, GAME_CASES.length - 1)];

  const [timeLeft, setTimeLeft] = useState(ROUND_TIME_SEC);
  const [scanned, setScanned] = useState(false);
  const [roundOutcome, setRoundOutcome] = useState<{
    chosen: 'OFICIAL' | 'GOLPE' | 'TIMEOUT';
    correct: boolean;
    analysis: VerificationResult;
  } | null>(null);

  const [customInput, setCustomInput] = useState('');
  const [customLoading, setCustomLoading] = useState(false);
  const [customError, setCustomError] = useState<string | null>(null);
  const [customResult, setCustomResult] = useState<VerificationResult | null>(null);

  const [linaState, setLinaState] = useState<{
    pose: LinaPose;
    headline: string;
    message: string;
  }>({
    pose: 'explaining',
    headline: 'Você tem 10 segundos por caso!',
    message:
      'Analise o remetente, link, carteira ou transação antes de clicar. Se ficar em dúvida, use o Scanner para consultar o registro assinado.',
  });

  const timerBarRef = useRef<HTMLDivElement | null>(null);
  const timeLeftRef = useRef(ROUND_TIME_SEC);
  const outcomeRef = useRef(roundOutcome);
  outcomeRef.current = roundOutcome;

  useEffect(() => {
    timeLeftRef.current = ROUND_TIME_SEC;
    setTimeLeft(ROUND_TIME_SEC);
    setScanned(false);
    setRoundOutcome(null);
    if (timerBarRef.current) {
      timerBarRef.current.style.transform = 'scaleX(1)';
    }
    setLinaState({
      pose: 'explaining',
      headline: `Caso ${currentCase.round} de ${GAME_CASES.length} · Em análise`,
      message: currentCase.hint,
    });
  }, [caseIndex, currentCase.hint, currentCase.round]);

  const handleDecision = useCallback(
    (choice: 'OFICIAL' | 'GOLPE' | 'TIMEOUT') => {
      if (outcomeRef.current) return;
      const analysis = analyzeArtifact(currentCase.artifact);
      const isCorrect = choice === currentCase.expectedVerdict;
      const remaining = Math.max(0, timeLeftRef.current);
      const bonus = isCorrect ? Math.round(100 + remaining * 15 + (scanned ? 0 : 30)) : 0;

      setRoundOutcome({ chosen: choice, correct: isCorrect, analysis });
      onCaseResolved(isCorrect, currentCase.stakeBrl, bonus);

      if (isCorrect) {
        soundFx.playSuccess();
        setLinaState({
          pose: 'celebrating',
          headline:
            currentCase.expectedVerdict === 'GOLPE'
              ? `Golpe barrado! ${formatBrl(currentCase.stakeBrl)} protegidos.`
              : 'Registro assinado confirmado com precisão!',
          message: analysis.antiJargonExplanation,
        });
      } else {
        soundFx.playAlert();
        setLinaState({
          pose: 'alert',
          headline:
            choice === 'TIMEOUT'
              ? 'Tempo esgotado! O golpista aproveitou a demora.'
              : 'Atenção! Classificação incorreta.',
          message: analysis.antiJargonExplanation,
        });
      }
    },
    [currentCase, onCaseResolved, scanned]
  );

  useEffect(() => {
    if (isPaused || roundOutcome) return;

    let rafId = 0;
    let lastTs = performance.now();
    let lastDisplayStep = Math.ceil(timeLeftRef.current * 10);

    const tick = (now: number) => {
      const rawDt = (now - lastTs) / 1000;
      lastTs = now;
      const dt = Math.min(rawDt, 0.05);

      timeLeftRef.current = Math.max(0, timeLeftRef.current - dt);
      if (timerBarRef.current) {
        const ratio = timeLeftRef.current / ROUND_TIME_SEC;
        timerBarRef.current.style.transform = `scaleX(${ratio})`;
      }

      const tenth = Math.ceil(timeLeftRef.current * 10);
      if (tenth !== lastDisplayStep) {
        lastDisplayStep = tenth;
        setTimeLeft(timeLeftRef.current);
      }

      if (timeLeftRef.current <= 0) {
        handleDecision('TIMEOUT');
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPaused, roundOutcome, handleDecision]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (isPaused) return;

      if (!roundOutcome) {
        if (e.key === '1') {
          e.preventDefault();
          handleDecision('OFICIAL');
        } else if (e.key === '2') {
          e.preventDefault();
          handleDecision('GOLPE');
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        onNextCase();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isPaused, roundOutcome, handleDecision, onNextCase]);

  const handleScan = () => {
    soundFx.playScan();
    setScanned(true);
    const preview = analyzeArtifact(currentCase.artifact);
    setLinaState({
      pose: preview.verdict === 'GOLPE' ? 'alert' : 'explaining',
      headline: preview.transactionDetails
        ? `Transação decodificada: ${preview.transactionDetails.operationName}`
        : 'Leitura no Registro Assinado concluída',
      message: preview.transactionDetails
        ? preview.transactionDetails.humanSummary
        : preview.checklist.map((c) => `${c.passed ? '✓' : '✕'} ${c.label}: ${c.detail}`).join(' · '),
    });
  };

  const runFreeVerification = async (inputOverride?: string) => {
    const textToVerify = (inputOverride ?? customInput).trim();
    if (!textToVerify) {
      setCustomError('Cole um link, carteira 0x, transação (calldata), e-mail ou comunicado para verificar.');
      return;
    }

    setCustomError(null);
    setCustomLoading(true);
    soundFx.playScan();

    try {
      const response = await fetch('/api/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: textToVerify }),
      });

      const data = await response.json();
      if (!response.ok) {
        if (data?.fallbackRules) {
          setCustomResult(data.fallbackRules);
        }
        setCustomError(data?.error || 'Não foi possível completar a análise contextual por IA.');
        return;
      }

      const result = data as VerificationResult;
      setCustomResult(result);

      if (result.verdict === 'OFICIAL') {
        soundFx.playSuccess();
        setLinaState({
          pose: 'celebrating',
          headline: result.antiJargonTitle,
          message: result.antiJargonExplanation,
        });
      } else {
        soundFx.playAlert();
        setLinaState({
          pose: 'alert',
          headline: result.antiJargonTitle,
          message: result.antiJargonExplanation,
        });
      }
    } catch {
      const localFallback = analyzeArtifact(textToVerify);
      setCustomResult(localFallback);
      setCustomError('Servidor indisponível no momento; resultado exibido pelas regras locais.');
    } finally {
      setCustomLoading(false);
    }
  };

  const scanPreview = scanned ? analyzeArtifact(currentCase.artifact) : null;

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left 7 columns: Timed Game Challenge + Live Verifier & Transaction Decoder */}
      <div className="lg:col-span-7 space-y-6">
        {/* 1. Timed 10-Second Challenge Card */}
        <section
          aria-label="Desafio em 10 Segundos"
          className="rounded-2xl bg-[#131C26] border border-white/10 p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span className="font-semibold text-emerald-400">
                Caso {currentCase.round} de {GAME_CASES.length}
              </span>
              <span aria-hidden="true">·</span>
              <span>{CATEGORY_LABEL[currentCase.category]}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums text-slate-200">Em risco: {formatBrl(currentCase.stakeBrl)}</span>
            </div>

            <div className="flex items-center gap-2 text-sm font-mono tabular-nums">
              <Clock
                className={`w-4 h-4 ${timeLeft <= 3.5 ? 'text-rose-400' : 'text-emerald-400'}`}
                aria-hidden="true"
              />
              <span className={timeLeft <= 3.5 ? 'text-rose-300 font-semibold' : 'text-white'}>
                {timeLeft.toFixed(1)}s
              </span>
            </div>
          </div>

          <div className="h-2 w-full rounded-full bg-[#0B1117] overflow-hidden border border-white/10">
            <div
              ref={timerBarRef}
              className={`h-full origin-left transition-colors ${timeLeft <= 3.5 ? 'bg-rose-500' : 'bg-emerald-500'}`}
              style={{ transform: 'scaleX(1)' }}
            />
          </div>

          <div className="space-y-3">
            <p className="text-sm text-slate-300">{currentCase.senderContext}</p>
            <div className="rounded-xl bg-[#0B1117] border border-white/10 p-4 font-mono text-sm text-slate-100 break-all leading-relaxed">
              {currentCase.artifact}
            </div>
          </div>

          {/* Optional Scanner Clue */}
          {scanPreview && !roundOutcome && (
            <div className="rounded-xl bg-[#0B1117] border border-sky-400/25 p-4 space-y-2.5 animate-settle">
              <div className="text-xs font-medium text-sky-300">
                {scanPreview.transactionDetails
                  ? 'Decodificador de Transações em Português'
                  : 'Conferência no Registro Assinado Glina'}
              </div>
              {scanPreview.transactionDetails && (
                <p className="text-sm text-slate-200 leading-relaxed">
                  {scanPreview.transactionDetails.humanSummary}
                </p>
              )}
              <ul className="space-y-1.5 text-xs sm:text-sm">
                {scanPreview.checklist.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-slate-200">
                    {item.passed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
                    )}
                    <span className="break-all">
                      {item.label} <span className="text-slate-400">— {item.detail}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Decision Buttons or Anti-Jargon Result */}
          {!roundOutcome ? (
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => handleDecision('OFICIAL')}
                className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm cursor-pointer transition-colors"
              >
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                É Oficial [1]
              </button>

              <button
                type="button"
                onClick={() => handleDecision('GOLPE')}
                className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-semibold text-sm cursor-pointer transition-colors"
              >
                <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                É Golpe [2]
              </button>

              <button
                type="button"
                disabled={scanned}
                onClick={handleScan}
                className="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl bg-[#0B1117] hover:bg-[#192431] disabled:opacity-50 border border-white/15 text-slate-200 text-sm font-medium cursor-pointer disabled:cursor-default transition-colors"
              >
                <ScanLine className="w-4 h-4 text-sky-400" aria-hidden="true" />
                {scanned ? 'Escaneado' : 'Scanner'}
              </button>
            </div>
          ) : (
            <div
              data-testid="round-outcome"
              className={`rounded-xl border p-4 sm:p-5 space-y-3 animate-settle ${
                roundOutcome.correct
                  ? 'bg-emerald-950/30 border-emerald-500/40'
                  : 'bg-rose-950/30 border-rose-500/40'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-semibold text-sm sm:text-base text-white">
                  {roundOutcome.correct ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-rose-400" aria-hidden="true" />
                  )}
                  <span>
                    {roundOutcome.correct ? 'Acertou!' : 'Atenção:'} Veredito real: {roundOutcome.analysis.verdict}
                  </span>
                </div>
                <span className="text-xs text-slate-400 font-mono">{roundOutcome.analysis.technicalSignal}</span>
              </div>

              <div className="space-y-1.5">
                <div className="text-sm font-medium text-white">
                  Decodificador Anti-Jargão: {roundOutcome.analysis.antiJargonTitle}
                </div>
                <p className="text-sm text-slate-200 leading-relaxed">{roundOutcome.analysis.antiJargonExplanation}</p>
                {roundOutcome.analysis.signedRegistryProof && (
                  <div className="text-xs font-mono text-slate-300 bg-[#0B1117] rounded-lg px-3 py-2 border border-white/10">
                    Registro Assinado ({roundOutcome.analysis.signedRegistryProof.registryId}):{' '}
                    {roundOutcome.analysis.signedRegistryProof.signatureHex}
                  </div>
                )}
                <p className="text-xs text-slate-300 pt-1">O que fazer: {roundOutcome.analysis.recommendedAction}</p>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={onNextCase}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-slate-950 hover:bg-slate-200 font-semibold text-sm cursor-pointer transition-colors"
                >
                  {caseIndex + 1 >= GAME_CASES.length ? 'Ver Resultado Final' : 'Próximo Caso'}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </section>

        {/* 2. Live Free-Input Verifier + Transaction Decoder ("Isto é oficial?") */}
        <section
          aria-label="Verificador Livre Isto é Oficial e Decodificador de Transações"
          className="rounded-2xl bg-[#131C26] border border-white/10 p-5 sm:p-6 space-y-4"
        >
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-white">
              “Isto é oficial?” + Decodificador de Transações em Português
            </h2>
            <p className="text-sm text-slate-400">
              Cole um link, carteira 0x, transação hexadecimal (calldata 0x095ea7b3...), e-mail ou comunicado.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {QUICK_SAMPLES.map((sample) => (
              <button
                key={sample.label}
                type="button"
                onClick={() => {
                  setCustomInput(sample.value);
                  void runFreeVerification(sample.value);
                }}
                className="px-3 py-1.5 rounded-lg bg-[#0B1117] hover:bg-[#192431] border border-white/10 text-xs text-slate-300 hover:text-white cursor-pointer transition-colors"
              >
                Testar: {sample.label}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runFreeVerification();
            }}
            className="space-y-3"
          >
            <label htmlFor="free-verifier-input" className="sr-only">
              Cole um link, carteira 0x, transação, e-mail, telefone ou comunicado suspeito
            </label>
            <textarea
              id="free-verifier-input"
              rows={2}
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              placeholder="Cole aqui um link, carteira 0x..., calldata de transação (0x095ea7b3...) ou texto de comunicado..."
              className="w-full rounded-xl bg-[#0B1117] border border-white/15 focus:border-emerald-400 focus:outline-none px-4 py-3 text-sm text-white placeholder:text-slate-500 font-mono"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-slate-400">
                Registro assinado (&lt;10ms) + Decodificador de transações + IA Gemini
              </span>
              <button
                type="submit"
                disabled={customLoading}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-semibold text-sm cursor-pointer transition-colors whitespace-nowrap"
              >
                <Search className="w-4 h-4" aria-hidden="true" />
                {customLoading ? 'Analisando...' : 'Verificar Agora'}
              </button>
            </div>
          </form>

          {customError && (
            <div role="alert" className="rounded-xl bg-amber-950/40 border border-amber-500/40 p-3.5 text-sm text-amber-200">
              {customError}
            </div>
          )}

          {customResult && (
            <div
              data-testid="custom-verify-result"
              className={`rounded-xl border p-4 space-y-3 animate-settle ${
                customResult.verdict === 'OFICIAL'
                  ? 'bg-emerald-950/30 border-emerald-500/40'
                  : customResult.verdict === 'GOLPE'
                    ? 'bg-rose-950/30 border-rose-500/40'
                    : 'bg-amber-950/30 border-amber-500/40'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="font-semibold text-white">
                  Veredito: {customResult.verdict} · {customResult.antiJargonTitle}
                </span>
                <span className="text-xs text-slate-300 font-mono tabular-nums">
                  {customResult.source === 'gemini' ? 'IA Gemini' : 'Registro Assinado'} · {customResult.latencyMs}ms
                </span>
              </div>
              <p className="text-sm text-slate-200 leading-relaxed">{customResult.antiJargonExplanation}</p>

              {customResult.transactionDetails && (
                <div className="rounded-lg bg-[#0B1117] border border-white/10 p-3 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-300">
                    <FileCode2 className="w-4 h-4" aria-hidden="true" />
                    <span>Tradução da Transação em Português</span>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5 text-xs">
                    {customResult.transactionDetails.fields.map((f) => (
                      <div key={f.label} className="flex flex-wrap gap-2">
                        <span className="text-slate-400">{f.label}:</span>
                        <span className="font-mono text-slate-200 break-all">{f.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {customResult.signedRegistryProof && (
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-300 bg-[#0B1117] rounded-lg px-3 py-2 border border-white/10">
                  <KeyRound className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                  <span>{customResult.signedRegistryProof.registryId}:</span>
                  <span className="break-all">{customResult.signedRegistryProof.signatureHex}</span>
                </div>
              )}

              <div className="text-xs text-slate-300 flex flex-wrap gap-x-3 gap-y-1">
                <span>Sinal: {customResult.technicalSignal}</span>
                <span aria-hidden="true">·</span>
                <span>Ação: {customResult.recommendedAction}</span>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Right 5 columns: Lina Mascot + Signed Registry Reference */}
      <aside className="lg:col-span-5 space-y-6">
        <LinaMascot pose={linaState.pose} headline={linaState.headline} message={linaState.message} />

        <section
          aria-label="Registro Assinado Oficial da Glina"
          className="rounded-2xl bg-[#131C26] border border-white/10 p-5 space-y-4"
        >
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-white">Registro Assinado Oficial da Glina</h3>
            <p className="text-xs text-slate-400">
              Base criptográfica fictícia de referência para conferência em menos de 10 segundos (Edital item 4.4).
            </p>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <div className="text-slate-400 mb-1">Domínios Assinados</div>
              <div className="font-mono text-emerald-300 space-y-0.5">
                {OFFICIAL_DOMAINS.slice(0, 3).map((d) => (
                  <div key={d}>{d}</div>
                ))}
              </div>
            </div>

            <div className="border-t border-white/10 pt-3">
              <div className="text-slate-400 mb-1">Carteiras de Custódia Assinadas</div>
              <div className="font-mono text-slate-200 space-y-1.5">
                {Object.entries(OFFICIAL_WALLETS).map(([addr, desc]) => (
                  <div key={addr} className="break-all">
                    <span className="text-emerald-300">{addr}</span>
                    <div className="font-sans text-slate-400">{desc}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-white/10 pt-3">
              <div className="text-slate-400 mb-1">E-mails Institucionais</div>
              <div className="font-mono text-slate-200 space-y-0.5">
                {OFFICIAL_ADVISOR_EMAILS.slice(0, 3).map((email) => (
                  <div key={email}>{email}</div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </aside>
    </div>
  );
}
