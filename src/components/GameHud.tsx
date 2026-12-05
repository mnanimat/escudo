import { Volume2, VolumeX, Pause, RotateCcw } from 'lucide-react';

export type ActiveTab = 'verifier' | 'vault' | 'submission';

interface GameHudProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  score: number;
  streak: number;
  protectedBrl: number;
  shieldPips: number;
  maxShieldPips: number;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onRestart: () => void;
}

const formatBrl = (val: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(val);

export function GameHud({
  activeTab,
  onSelectTab,
  score,
  streak,
  protectedBrl,
  shieldPips,
  maxShieldPips,
  muted,
  onToggleMute,
  onPause,
  onRestart,
}: GameHudProps) {
  return (
    <div className="w-full bg-[#101822] border-b border-white/10 px-4 sm:px-6 py-3">
      <div className="max-w-[1360px] mx-auto flex flex-wrap items-center justify-between gap-4">
        {/* Left: World-matched telemetry & vitality sockets */}
        <div className="flex items-center gap-5 sm:gap-6">
          <div className="flex items-center gap-2.5">
            <svg viewBox="0 0 24 24" className="w-6 h-6 shrink-0" aria-hidden="true">
              <path
                d="M12 2L4 5.5V11.5C4 16.5 7.4 20.9 12 22.5C16.6 20.9 20 16.5 20 11.5V5.5L12 2Z"
                fill="#064E3B"
                stroke="#10B981"
                strokeWidth="1.8"
              />
              <path
                d="M8.8 12.2L11 14.4L15.4 9.8"
                fill="none"
                stroke="#34D399"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="font-display font-semibold text-base text-white whitespace-nowrap">Sentinela Glina</span>
          </div>

          <div className="hidden sm:flex items-center gap-5 border-l border-white/10 pl-5">
            <div>
              <div className="text-[11px] uppercase tracking-wider text-slate-400">Pontos</div>
              <div className="text-lg font-semibold text-white tabular-nums leading-tight" data-testid="hud-score">
                {Math.round(score)}
              </div>
            </div>

            <div>
              <div className="text-[11px] uppercase tracking-wider text-slate-400">Sequência</div>
              <div className="text-lg font-semibold text-emerald-400 tabular-nums leading-tight">
                {streak}x
              </div>
            </div>

            <div>
              <div className="text-[11px] uppercase tracking-wider text-slate-400">Protegido</div>
              <div className="text-lg font-semibold text-slate-100 tabular-nums leading-tight">
                {formatBrl(protectedBrl)}
              </div>
            </div>

            <div>
              <div className="text-[11px] uppercase tracking-wider text-slate-400">
                Escudo ({shieldPips}/{maxShieldPips})
              </div>
              <div className="flex items-center gap-1.5 mt-1" aria-label={`Integridade do escudo: ${shieldPips} de ${maxShieldPips}`}>
                {Array.from({ length: maxShieldPips }).map((_, idx) => {
                  const full = idx < shieldPips;
                  return (
                    <span
                      key={idx}
                      className={`inline-block w-5 h-2.5 rounded-sm border transition-colors ${
                        full
                          ? 'bg-emerald-400 border-emerald-300'
                          : 'bg-rose-950/50 border-rose-500/40'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Center: Mode Switcher Tabs */}
        <nav
          aria-label="Módulos do jogo"
          className="flex items-center gap-1 p-1 rounded-xl bg-[#0B1117] border border-white/10 overflow-x-auto"
        >
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onSelectTab('verifier');
            }}
            className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'verifier'
                ? 'bg-emerald-500 text-slate-950 font-semibold'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            1. Verificador 10s
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onSelectTab('vault');
            }}
            className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'vault'
                ? 'bg-emerald-500 text-slate-950 font-semibold'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            2. Cofre Blindado (Raio-X)
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onSelectTab('submission');
            }}
            className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'submission'
                ? 'bg-emerald-500 text-slate-950 font-semibold'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            3. Respostas do Desafio
          </button>
        </nav>

        {/* Right: Utility Icon Buttons */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            tabIndex={-1}
            aria-label={muted ? 'Ativar som (M)' : 'Silenciar som (M)'}
            title={muted ? 'Ativar som (M)' : 'Silenciar som (M)'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="w-10 h-10 rounded-lg bg-[#131C26] hover:bg-[#1B2735] border border-white/10 flex items-center justify-center text-slate-200 cursor-pointer transition-colors"
          >
            {muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Pausar jogo (Esc ou P)"
            title="Pausar (P)"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className="w-10 h-10 rounded-lg bg-[#131C26] hover:bg-[#1B2735] border border-white/10 flex items-center justify-center text-slate-200 cursor-pointer transition-colors"
          >
            <Pause className="w-4 h-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Reiniciar missão (R)"
            title="Reiniciar (R)"
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            className="w-10 h-10 rounded-lg bg-[#131C26] hover:bg-[#1B2735] border border-white/10 flex items-center justify-center text-slate-200 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
