import { ShieldCheck, ShieldAlert, Pause, RotateCcw, Play, Home } from 'lucide-react';

interface StatusModalProps {
  mode: 'paused' | 'victory' | 'gameover';
  score: number;
  bestScore: number;
  protectedBrl: number;
  casesResolved: number;
  totalCases: number;
  vaultDefendedCount: number;
  onResume?: () => void;
  onRestart: () => void;
  onGoToVault?: () => void;
  onGoTitle: () => void;
}

const formatBrl = (val: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(val);

export function StatusModal({
  mode,
  score,
  bestScore,
  protectedBrl,
  casesResolved,
  totalCases,
  vaultDefendedCount,
  onResume,
  onRestart,
  onGoToVault,
  onGoTitle,
}: StatusModalProps) {
  const isPaused = mode === 'paused';
  const isVictory = mode === 'victory';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="status-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#131C26] border border-white/15 p-6 sm:p-7 space-y-6 animate-settle">
        <div className="flex items-center gap-3">
          {isPaused ? (
            <div className="w-11 h-11 rounded-xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-300">
              <Pause className="w-5 h-5" aria-hidden="true" />
            </div>
          ) : isVictory ? (
            <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-300">
              <ShieldCheck className="w-6 h-6" aria-hidden="true" />
            </div>
          ) : (
            <div className="w-11 h-11 rounded-xl bg-rose-500/15 border border-rose-400/30 flex items-center justify-center text-rose-300">
              <ShieldAlert className="w-6 h-6" aria-hidden="true" />
            </div>
          )}

          <div>
            <h2 id="status-modal-title" className="text-xl font-semibold text-white">
              {isPaused
                ? 'Missão Pausada'
                : isVictory
                  ? 'Carteira Protegida!'
                  : 'Escudo Comprometido'}
            </h2>
            <p className="text-sm text-slate-400">
              {isPaused
                ? 'O cronômetro de 10 segundos está pausado.'
                : isVictory
                  ? 'Você neutralizou todos os golpes em menos de 10 segundos.'
                  : 'Três golpes passaram pela defesa. Revise os sinais com a Lina e tente novamente.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-xl bg-[#0B1117] border border-white/10 p-3">
            <div className="text-xs text-slate-400">Pontuação</div>
            <div className="text-lg font-semibold text-white tabular-nums mt-0.5">{Math.round(score)}</div>
            <div className="text-[11px] text-slate-500 tabular-nums">Recorde: {Math.round(bestScore)}</div>
          </div>
          <div className="rounded-xl bg-[#0B1117] border border-white/10 p-3">
            <div className="text-xs text-slate-400">Casos</div>
            <div className="text-lg font-semibold text-emerald-400 tabular-nums mt-0.5">
              {casesResolved}/{totalCases}
            </div>
            <div className="text-[11px] text-slate-500 tabular-nums">Cofre: {vaultDefendedCount}/5</div>
          </div>
          <div className="rounded-xl bg-[#0B1117] border border-white/10 p-3">
            <div className="text-xs text-slate-400">Capital Salvo</div>
            <div className="text-base font-semibold text-white tabular-nums mt-0.5">{formatBrl(protectedBrl)}</div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          {isPaused && onResume ? (
            <button
              type="button"
              onClick={onResume}
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm cursor-pointer transition-colors"
            >
              <Play className="w-4 h-4" aria-hidden="true" />
              Retomar
            </button>
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={onRestart}
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm cursor-pointer transition-colors"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              {isVictory ? 'Jogar Novamente' : 'Tentar Novamente'}
            </button>
          )}

          {isVictory && onGoToVault ? (
            <button
              type="button"
              onClick={onGoToVault}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#1B2735] hover:bg-[#233244] border border-white/15 text-slate-100 font-medium text-sm cursor-pointer transition-colors"
            >
              Ir ao Cofre Raio-X
            </button>
          ) : (
            <button
              type="button"
              onClick={onRestart}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#1B2735] hover:bg-[#233244] border border-white/15 text-slate-100 font-medium text-sm cursor-pointer transition-colors"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Reiniciar
            </button>
          )}

          <button
            type="button"
            onClick={onGoTitle}
            className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-transparent hover:bg-white/5 border border-white/10 text-slate-300 font-medium text-sm cursor-pointer transition-colors"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            Início
          </button>
        </div>
      </div>
    </div>
  );
}
