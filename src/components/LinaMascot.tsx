import { useState } from 'react';
import { ShieldAlert, ShieldCheck, MessageSquareText } from 'lucide-react';

export type LinaPose = 'explaining' | 'alert' | 'celebrating';

interface LinaMascotProps {
  pose: LinaPose;
  headline: string;
  message: string;
  compact?: boolean;
}

const POSE_ASSETS: Record<LinaPose, { src: string; label: string; borderClass: string; toneClass: string }> = {
  explaining: {
    src: '/src/assets/images/lina_explaining_1796479621587.jpg',
    label: 'Lina · Explicando',
    borderClass: 'border-sky-400/30',
    toneClass: 'text-sky-300',
  },
  alert: {
    src: '/src/assets/images/lina_alert_1796479621186.jpg',
    label: 'Lina · Alerta de Risco',
    borderClass: 'border-rose-500/40',
    toneClass: 'text-rose-300',
  },
  celebrating: {
    src: '/src/assets/images/lina_celebrating_1796479620738.jpg',
    label: 'Lina · Comemorando',
    borderClass: 'border-emerald-500/40',
    toneClass: 'text-emerald-300',
  },
};

export function LinaMascot({ pose, headline, message, compact = false }: LinaMascotProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const meta = POSE_ASSETS[pose];

  const PoseIcon =
    pose === 'alert' ? ShieldAlert : pose === 'celebrating' ? ShieldCheck : MessageSquareText;

  return (
    <section
      aria-label="Assistente Lina"
      data-testid="lina-mascot"
      data-pose={pose}
      className={`rounded-xl bg-[#131C26] border ${meta.borderClass} ${compact ? 'p-4' : 'p-5'} transition-colors duration-200`}
    >
      <div className="flex items-start gap-4">
        <div
          className={`relative shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[#0B1117] ${
            compact ? 'w-20 h-20' : 'w-28 h-28'
          }`}
        >
          {!imgFailed ? (
            <img
              src={meta.src}
              alt={meta.label}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-emerald-950 to-slate-900 text-emerald-300 p-2 text-center">
              <PoseIcon className="w-7 h-7 mb-1" aria-hidden="true" />
              <span className="text-xs font-medium">Lina</span>
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-medium">
            <PoseIcon className={`w-4 h-4 shrink-0 ${meta.toneClass}`} aria-hidden="true" />
            <span className={meta.toneClass}>{meta.label}</span>
            <span className="text-slate-500" aria-hidden="true">·</span>
            <span className="text-slate-400">Decodificador Anti-Jargão</span>
          </div>
          <h3 className="text-base font-semibold text-white leading-snug">{headline}</h3>
          <p className="text-sm text-slate-300 leading-relaxed">{message}</p>
        </div>
      </div>
    </section>
  );
}
