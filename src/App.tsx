import { useCallback, useEffect, useState } from 'react';
import { TitleScreen } from './components/TitleScreen';
import { GameHud, type ActiveTab } from './components/GameHud';
import { VerifierModule } from './components/VerifierModule';
import { VaultLabModule } from './components/VaultLabModule';
import { SubmissionPageModule } from './components/SubmissionPageModule';
import { StatusModal } from './components/StatusModal';
import { GAME_CASES } from './game/verifierEngine';
import type { VulnerabilityId } from './game/vaultEngine';
import { soundFx } from './game/soundFx';

type GameState = 'title' | 'playing' | 'paused' | 'gameover';

const MAX_SHIELD_PIPS = 3;

export default function App() {
  const [gameState, setGameState] = useState<GameState>(() => {
    if (typeof window !== 'undefined' && window.location.search.includes('autostart=1')) {
      return 'playing';
    }
    return 'title';
  });

  const [activeTab, setActiveTab] = useState<ActiveTab>('verifier');
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [protectedBrl, setProtectedBrl] = useState(0);
  const [shieldPips, setShieldPips] = useState(MAX_SHIELD_PIPS);
  const [caseIndex, setCaseIndex] = useState(0);
  const [casesResolved, setCasesResolved] = useState(0);
  const [defendedScenarios, setDefendedScenarios] = useState<VulnerabilityId[]>([]);
  const [outcomeMode, setOutcomeMode] = useState<'victory' | 'gameover'>('victory');
  const [muted, setMuted] = useState(false);

  // Sync game state to document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = gameState;
  }, [gameState]);

  const resetRunState = useCallback((targetTab: ActiveTab = 'verifier') => {
    setScore(0);
    setStreak(0);
    setProtectedBrl(0);
    setShieldPips(MAX_SHIELD_PIPS);
    setCaseIndex(0);
    setCasesResolved(0);
    setDefendedScenarios([]);
    setActiveTab(targetTab);
    setGameState('playing');
  }, []);

  const handleStart = useCallback(
    (initialTab: ActiveTab = 'verifier') => {
      resetRunState(initialTab);
    },
    [resetRunState]
  );

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundFx.setMuted(next);
      return next;
    });
  }, []);

  // Global keyboard shortcuts while playing/paused
  useEffect(() => {
    if (gameState === 'title') return;

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA';

      if (e.key === 'Escape' || (!isTyping && e.key.toLowerCase() === 'p')) {
        e.preventDefault();
        setGameState((prev) => (prev === 'playing' ? 'paused' : prev === 'paused' ? 'playing' : prev));
        return;
      }

      if (isTyping) return;

      if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        handleToggleMute();
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        resetRunState(activeTab);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState, activeTab, handleToggleMute, resetRunState]);

  const handleCaseResolved = useCallback(
    (correct: boolean, stakeBrl: number, bonusPoints: number) => {
      setCasesResolved((prev) => prev + 1);
      if (correct) {
        setStreak((prevStreak) => {
          const nextStreak = prevStreak + 1;
          const totalGain = bonusPoints + nextStreak * 20;
          setScore((prevScore) => {
            const nextScore = prevScore + totalGain;
            setBestScore((b) => Math.max(b, nextScore));
            return nextScore;
          });
          return nextStreak;
        });
        setProtectedBrl((prev) => prev + stakeBrl);
      } else {
        setStreak(0);
        setShieldPips((prev) => {
          const next = Math.max(0, prev - 1);
          if (next === 0) {
            setTimeout(() => {
              setOutcomeMode('gameover');
              setGameState('gameover');
            }, 650);
          }
          return next;
        });
      }
    },
    []
  );

  const handleNextCase = useCallback(() => {
    if (caseIndex + 1 >= GAME_CASES.length) {
      soundFx.playVictory();
      setOutcomeMode('victory');
      setGameState('gameover');
      return;
    }
    setCaseIndex((prev) => prev + 1);
  }, [caseIndex]);

  const handleScenarioDefended = useCallback((id: VulnerabilityId) => {
    setDefendedScenarios((prev) => {
      if (prev.includes(id)) return prev;
      setScore((s) => {
        const next = s + 150;
        setBestScore((b) => Math.max(b, next));
        return next;
      });
      return [...prev, id];
    });
  }, []);

  if (gameState === 'title') {
    return <TitleScreen onStart={handleStart} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#0B1117] text-slate-100">
      <GameHud
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        score={score}
        streak={streak}
        protectedBrl={protectedBrl}
        shieldPips={shieldPips}
        maxShieldPips={MAX_SHIELD_PIPS}
        muted={muted}
        onToggleMute={handleToggleMute}
        onPause={() => setGameState((prev) => (prev === 'paused' ? 'playing' : 'paused'))}
        onRestart={() => resetRunState(activeTab)}
      />

      <main className="flex-1">
        {activeTab === 'verifier' && (
          <VerifierModule
            isPaused={gameState !== 'playing'}
            caseIndex={caseIndex}
            onCaseResolved={handleCaseResolved}
            onNextCase={handleNextCase}
          />
        )}

        {activeTab === 'vault' && (
          <VaultLabModule
            defendedScenarios={defendedScenarios}
            onScenarioDefended={handleScenarioDefended}
          />
        )}

        {activeTab === 'submission' && <SubmissionPageModule />}
      </main>

      {(gameState === 'paused' || gameState === 'gameover') && (
        <StatusModal
          mode={gameState === 'paused' ? 'paused' : outcomeMode}
          score={score}
          bestScore={bestScore}
          protectedBrl={protectedBrl}
          casesResolved={casesResolved}
          totalCases={GAME_CASES.length}
          vaultDefendedCount={defendedScenarios.length}
          onResume={gameState === 'paused' ? () => setGameState('playing') : undefined}
          onRestart={() => resetRunState('verifier')}
          onGoToVault={() => {
            setActiveTab('vault');
            setGameState('playing');
          }}
          onGoTitle={() => setGameState('title')}
        />
      )}
    </div>
  );
}
