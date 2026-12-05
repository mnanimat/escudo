import { useState } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  Terminal,
  Play,
  CheckCircle2,
  Lock,
  Unlock,
  Download,
} from 'lucide-react';
import {
  createInitialLedger,
  VULNERABILITY_SCENARIOS,
  type AutomatedTestResult,
  type LedgerSnapshot,
  type SandboxExecutionResult,
  type VulnerabilityId,
} from '../game/vaultEngine';
import { soundFx } from '../game/soundFx';
import { LinaMascot, type LinaPose } from './LinaMascot';

interface VaultLabModuleProps {
  defendedScenarios: VulnerabilityId[];
  onScenarioDefended: (id: VulnerabilityId) => void;
}

const formatBrl = (val: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(val);

export function VaultLabModule({ defendedScenarios, onScenarioDefended }: VaultLabModuleProps) {
  const [activeId, setActiveId] = useState<VulnerabilityId>('sqli');
  const [ledger, setLedger] = useState<LedgerSnapshot>(createInitialLedger);
  const [lastExecution, setLastExecution] = useState<SandboxExecutionResult | null>(null);
  const [loadingMode, setLoadingMode] = useState<'vulnerable' | 'shielded' | 'tests' | 'report' | null>(null);
  const [shakeLedger, setShakeLedger] = useState(false);
  const [testSuite, setTestSuite] = useState<{
    results: AutomatedTestResult[];
    allPassed: boolean;
  } | null>(null);
  const [reportNotice, setReportNotice] = useState<string | null>(null);

  const [linaState, setLinaState] = useState<{
    pose: LinaPose;
    headline: string;
    message: string;
  }>({
    pose: 'explaining',
    headline: 'Laboratório Isolado Próprio (Edital item 4.5)',
    message:
      'Escolha uma das 5 falhas abaixo, simule o ataque na cópia antiga com dados fictícios e depois valide o bloqueio no sistema blindado.',
  });

  const activeScenario =
    VULNERABILITY_SCENARIOS.find((s) => s.id === activeId) ?? VULNERABILITY_SCENARIOS[0];

  const runSandbox = async (mode: 'vulnerable' | 'shielded') => {
    setLoadingMode(mode);
    try {
      const res = await fetch(`/api/sandbox/${mode}/${activeId}`, { method: 'POST' });
      const data = (await res.json()) as SandboxExecutionResult;
      setLastExecution(data);
      setLedger(data.ledger);

      if (mode === 'vulnerable') {
        soundFx.playAlert();
        setShakeLedger(true);
        setTimeout(() => setShakeLedger(false), 320);
        setLinaState({
          pose: 'alert',
          headline: 'Invasão reproduzida no sistema antigo!',
          message: data.antiJargonSummary,
        });
      } else {
        soundFx.playShieldBlock();
        onScenarioDefended(activeId);
        setLinaState({
          pose: 'celebrating',
          headline: 'Ataque bloqueado pelo Sistema Blindado!',
          message: data.antiJargonSummary,
        });
      }
    } finally {
      setLoadingMode(null);
    }
  };

  const runAutomatedTests = async () => {
    setLoadingMode('tests');
    soundFx.playScan();
    try {
      const res = await fetch('/api/tests/run', { method: 'POST' });
      const data = (await res.json()) as {
        results: AutomatedTestResult[];
        allPassed: boolean;
      };
      setTestSuite(data);
      if (data.allPassed) {
        soundFx.playVictory();
        setLinaState({
          pose: 'celebrating',
          headline: `${data.results.length}/${data.results.length} testes automatizados passaram!`,
          message:
            'Todos os patches e defesas de base (SQLi, IDOR, Webhook HMAC, Segredos e Limite de Requisições HTTP 429) estão validados.',
        });
      }
    } finally {
      setLoadingMode(null);
    }
  };

  const downloadAuditReport = async () => {
    setLoadingMode('report');
    try {
      const res = await fetch('/api/audit-report');
      const report = await res.json();
      const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'relatorio-falhas-sentinela-glina.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setReportNotice('Relatório de falhas e testes exportado (relatorio-falhas-sentinela-glina.json).');
      setTimeout(() => setReportNotice(null), 4000);
    } finally {
      setLoadingMode(null);
    }
  };

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <h1 className="text-xl sm:text-2xl font-semibold text-white">
            Cofre Blindado · Laboratório Raio-X Isolado
          </h1>
          <p className="text-sm text-slate-400">
            Reprodução controlada com dados fictícios ({defendedScenarios.length}/5 defesas comprovadas). Defesas de
            base ativas: Limite de Requisições (HTTP 429) · Validação de Entrada · Segredos Fora do Código.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={downloadAuditReport}
            disabled={loadingMode !== null}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#131C26] hover:bg-[#1B2735] border border-white/15 text-slate-100 font-medium text-sm cursor-pointer transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4 text-sky-400" aria-hidden="true" />
            Exportar Relatório de Falhas
          </button>

          <button
            type="button"
            onClick={runAutomatedTests}
            disabled={loadingMode !== null}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-semibold text-sm cursor-pointer transition-colors whitespace-nowrap"
          >
            <Play className="w-4 h-4" aria-hidden="true" />
            {loadingMode === 'tests' ? 'Executando Suíte...' : 'Executar Testes (5/5)'}
          </button>
        </div>
      </div>

      {reportNotice && (
        <div role="status" className="rounded-xl bg-emerald-950/35 border border-emerald-500/40 px-4 py-2.5 text-sm text-emerald-200">
          {reportNotice}
        </div>
      )}

      {/* 5 Scenario Tabs */}
      <div
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3"
        role="tablist"
        aria-label="Cenários de vulnerabilidade"
      >
        {VULNERABILITY_SCENARIOS.map((sc) => {
          const isSelected = sc.id === activeId;
          const isDefended = defendedScenarios.includes(sc.id);
          return (
            <button
              key={sc.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => {
                setActiveId(sc.id);
                setLedger(createInitialLedger());
                setLastExecution(null);
                setLinaState({
                  pose: 'explaining',
                  headline: sc.title,
                  message: sc.businessImpact,
                });
              }}
              className={`text-left rounded-xl p-3.5 border transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-[#1A2634] border-emerald-400/60 text-white'
                  : 'bg-[#131C26] border-white/10 text-slate-300 hover:border-white/25'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs text-slate-400 mb-1">
                <span>{sc.severity}</span>
                {isDefended ? (
                  <span className="text-emerald-400 font-medium inline-flex items-center gap-1">
                    <Lock className="w-3 h-3" aria-hidden="true" /> Blindado
                  </span>
                ) : (
                  <span>Testar</span>
                )}
              </div>
              <div className="font-semibold text-sm text-white truncate">{sc.shortLabel}</div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 columns: Attack Controls, Execution Proof, and Code Diff */}
        <div className="lg:col-span-7 space-y-6">
          <section className="rounded-2xl bg-[#131C26] border border-white/10 p-5 sm:p-6 space-y-5">
            <div className="space-y-1.5">
              <div className="text-xs text-emerald-400 font-medium">Defesa de Base: {activeScenario.baseDefenseTag}</div>
              <h2 className="text-lg font-semibold text-white">{activeScenario.title}</h2>
              <p className="text-sm text-slate-300">{activeScenario.businessImpact}</p>
            </div>

            <div className="rounded-xl bg-[#0B1117] border border-white/10 p-3.5 space-y-1">
              <div className="text-xs text-slate-400">{activeScenario.attackPayloadLabel}</div>
              <code className="block font-mono text-xs sm:text-sm text-amber-300 break-all">
                {activeScenario.attackPayload}
              </code>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={loadingMode !== null}
                onClick={() => runSandbox('vulnerable')}
                className="flex-1 min-w-[220px] inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-rose-500 hover:bg-rose-400 disabled:opacity-60 text-white font-semibold text-sm cursor-pointer transition-colors"
              >
                <Unlock className="w-4 h-4" aria-hidden="true" />
                {loadingMode === 'vulnerable' ? 'Atacando...' : 'Simular Ataque no Sistema Antigo'}
              </button>

              <button
                type="button"
                disabled={loadingMode !== null}
                onClick={() => runSandbox('shielded')}
                className="flex-1 min-w-[220px] inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-semibold text-sm cursor-pointer transition-colors"
              >
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                {loadingMode === 'shielded' ? 'Validando...' : 'Testar no Sistema Blindado'}
              </button>
            </div>

            {lastExecution && (
              <div
                data-testid="sandbox-execution-result"
                className={`rounded-xl border p-4 space-y-2 animate-settle ${
                  lastExecution.mode === 'vulnerable'
                    ? 'bg-rose-950/35 border-rose-500/45'
                    : 'bg-emerald-950/35 border-emerald-500/45'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-sm text-white">
                  {lastExecution.mode === 'vulnerable' ? (
                    <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0" aria-hidden="true" />
                  ) : (
                    <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />
                  )}
                  <span>{lastExecution.headline}</span>
                </div>
                <p className="text-sm text-slate-200 leading-relaxed">{lastExecution.antiJargonSummary}</p>
                <div className="font-mono text-xs text-slate-300 bg-[#0B1117] rounded-lg px-3 py-2 border border-white/10">
                  {lastExecution.technicalTrace}
                </div>
              </div>
            )}
          </section>

          {/* Before vs After Code Patch */}
          <section
            aria-label="Comparação de Código Antes e Depois"
            className="rounded-2xl bg-[#131C26] border border-white/10 p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Terminal className="w-4 h-4 text-emerald-400" aria-hidden="true" />
              <span>Patch Aplicado (Antes vs. Depois)</span>
            </div>

            <div className="grid grid-cols-1 gap-4">
              <div className="rounded-xl bg-[#0B1117] border border-rose-500/30 p-3.5 space-y-2">
                <div className="text-xs font-medium text-rose-300">Antes · Sistema Antigo (Vulnerável)</div>
                <pre className="font-mono text-xs text-slate-200 overflow-x-auto whitespace-pre-wrap leading-relaxed">
                  {activeScenario.vulnerableSnippet}
                </pre>
              </div>

              <div className="rounded-xl bg-[#0B1117] border border-emerald-500/30 p-3.5 space-y-2">
                <div className="text-xs font-medium text-emerald-300">Depois · Sistema Blindado (Corrigido)</div>
                <pre className="font-mono text-xs text-slate-200 overflow-x-auto whitespace-pre-wrap leading-relaxed">
                  {activeScenario.shieldedSnippet}
                </pre>
              </div>
            </div>
          </section>
        </div>

        {/* Right 5 columns: Live Ledger State + Lina + Automated Tests */}
        <aside className="lg:col-span-5 space-y-6">
          <LinaMascot
            pose={linaState.pose}
            headline={linaState.headline}
            message={linaState.message}
            compact
          />

          <section
            aria-label="Estado em Tempo Real do Cofre de Cotas"
            className={`rounded-2xl bg-[#131C26] border border-white/10 p-5 space-y-4 ${
              shakeLedger ? 'animate-hit-shake' : ''
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">Banco Fictício de Cotas</h3>
              <span className="text-xs text-slate-400">Ambiente Isolado · #101</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-slate-400 text-xs">
                    <th className="pb-2 font-medium">Investidor</th>
                    <th className="pb-2 font-medium text-right">Cotas</th>
                    <th className="pb-2 font-medium text-right">Saldo</th>
                    <th className="pb-2 font-medium text-right">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 tabular-nums">
                  {ledger.investors.map((inv) => (
                    <tr key={inv.id}>
                      <td className="py-2.5 pr-2 text-slate-200">
                        <div className="font-medium">#{inv.id}</div>
                        <div className="text-xs text-slate-400">{inv.name}</div>
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono text-white">{inv.quotas}</td>
                      <td className="py-2.5 px-2 text-right font-mono text-slate-200">
                        {formatBrl(inv.balanceBrl)}
                      </td>
                      <td className="py-2.5 pl-2 text-right">
                        <span
                          className={`text-xs font-semibold ${
                            inv.status === 'PROTEGIDO' ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {inv.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {ledger.requestsAcceptedInBurst > 0 && (
              <div
                className={`rounded-lg border p-3 text-xs font-mono tabular-nums ${
                  ledger.requestsAcceptedInBurst > 5
                    ? 'bg-rose-950/50 border-rose-500/40 text-rose-200'
                    : 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                }`}
              >
                Requisições aceitas na rajada de 12 chamadas: {ledger.requestsAcceptedInBurst}/12 (limite seguro: 5)
              </div>
            )}

            {ledger.secretExposed && (
              <div className="rounded-lg bg-rose-950/50 border border-rose-500/40 p-3 text-xs text-rose-200 font-mono break-all">
                Chave fictícia vazada: {ledger.secretExposed}
              </div>
            )}

            {ledger.lastWebhookAccepted && (
              <div className="rounded-lg bg-rose-950/50 border border-rose-500/40 p-3 text-xs text-rose-200">
                Webhook aceito sem assinatura: {ledger.lastWebhookAccepted}
              </div>
            )}
          </section>

          {testSuite && (
            <section
              aria-label="Resultado dos Testes Automatizados"
              data-testid="automated-tests-panel"
              className="rounded-2xl bg-[#131C26] border border-emerald-500/35 p-5 space-y-3 animate-settle"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">Suíte de Segurança Automatizada</h3>
                <span className="text-xs font-semibold text-emerald-400 tabular-nums">
                  {testSuite.results.filter((t) => t.passed).length}/{testSuite.results.length} PASSANDO
                </span>
              </div>
              <ul className="space-y-2.5">
                {testSuite.results.map((t) => (
                  <li key={t.id} className="rounded-xl bg-[#0B1117] border border-white/10 p-3 space-y-1">
                    <div className="flex items-start gap-2 text-xs font-medium text-white">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                      <span className="flex-1">{t.name}</span>
                      <span className="font-mono text-slate-400 tabular-nums">{t.durationMs}ms</span>
                    </div>
                    <div className="font-mono text-[11px] text-emerald-300/90 pl-6">{t.assertion}</div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
