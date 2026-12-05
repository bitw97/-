import React, { useEffect, useRef } from 'react';
import { Trophy, Award, RotateCcw, X, Eye, Home, ShieldAlert, Clock } from 'lucide-react';
import { PlayerColor, WinType, MatchScore, GameMode } from '../types/nardi';
import { soundManager } from '../utils/audio';

export interface BossVictoryReward {
  bossName: string;
  tea: number;
  cigarettes: number;
  condensedMilk: number;
  reputation: number;
  trophyText?: string;
}

interface VictoryModalProps {
  isOpen: boolean;
  winner: PlayerColor;
  winType: WinType;
  points: number;
  matchScore: MatchScore;
  gameMode: GameMode;
  isPlayerWinner?: boolean;
  bossReward?: BossVictoryReward | null;
  durationSeconds?: number;
  onPlayAgain: () => void;
  onMainMenu: () => void;
  onClose: () => void;
}

const formatDuration = (sec?: number) => {
  if (!sec || sec <= 0) return '—';
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m} хв ${s} с` : `${s} с`;
};

export const VictoryModal: React.FC<VictoryModalProps> = ({
  isOpen,
  winner,
  winType,
  points,
  matchScore,
  gameMode,
  isPlayerWinner = true,
  bossReward = null,
  durationSeconds,
  onPlayAgain,
  onMainMenu,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!isOpen || !isPlayerWinner) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ['#f59e0b', '#fbbf24', '#fef08a', '#ffffff', '#b45309'];
    const particles = Array.from({ length: 55 }).map(() => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * 100,
      size: 4 + Math.random() * 6,
      color: colors[Math.floor(Math.random() * colors.length)],
      speedY: 2 + Math.random() * 3.5,
      speedX: (Math.random() - 0.5) * 2.5,
      rotation: Math.random() * 360,
      rotSpeed: (Math.random() - 0.5) * 8,
    }));

    let animationFrameId: number;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      particles.forEach(p => {
        p.y += p.speedY;
        p.x += p.speedX;
        p.rotation += p.rotSpeed;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        ctx.restore();

        if (p.y > canvas.height + 20) {
          p.y = -20;
          p.x = Math.random() * canvas.width;
        }
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [isOpen, isPlayerWinner]);

  if (!isOpen) return null;

  const isWhite = winner === 'white';
  const winnerName =
    gameMode === 'vs_ai'
      ? isPlayerWinner
        ? 'Ви перемогли!'
        : 'Бот переміг'
      : isWhite
      ? 'Перемогли Білі!'
      : 'Перемогли Чорні!';

  const winTypeNames: Record<WinType, { title: string; desc: string }> = {
    oin: {
      title: 'Перемога',
      desc: 'Звичайна перемога (1 очко). Суперник встиг вивести бодай одну шашку.',
    },
    mars: {
      title: 'Марс!',
      desc: 'Перемога з Марсом (2 очки)! Суперник не встиг вивести жодної шашки.',
    },
    home_mars: {
      title: 'Домашній Марс!',
      desc: 'Нищівна перемога (3 очки)! Суперник не встиг завести всі шашки у свій Дім.',
    },
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md select-none animate-fade-in">
      {isPlayerWinner && (
        <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none z-0" />
      )}

      <div
        className={`relative z-10 w-full max-w-sm bg-gradient-to-b from-stone-900 via-stone-950 to-black border-2 rounded-2xl shadow-2xl p-5 sm:p-6 text-center text-amber-50 animate-slide-up ${
          isPlayerWinner ? 'border-amber-500/75' : 'border-stone-600/75'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            soundManager.playButtonClick();
            onClose();
          }}
          aria-label="Закрити вікно підсумків"
          className="absolute top-3 right-3 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-stone-800/80 hover:bg-stone-700 text-stone-300 hover:text-white active:scale-95 transition-all cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Icon */}
        <div
          className={`w-16 h-16 mx-auto rounded-2xl p-0.5 shadow-xl mb-3 flex items-center justify-center ${
            isPlayerWinner
              ? 'bg-gradient-to-tr from-amber-600 to-yellow-400 shadow-amber-500/30'
              : 'bg-gradient-to-tr from-stone-700 to-stone-500 shadow-black/50'
          }`}
        >
          <div className="w-full h-full rounded-2xl bg-stone-950 flex items-center justify-center">
            {isPlayerWinner ? (
              <Trophy className="w-8 h-8 text-amber-400 animate-bounce" />
            ) : (
              <ShieldAlert className="w-8 h-8 text-stone-400" />
            )}
          </div>
        </div>

        <h2
          className={`text-2xl font-serif font-black tracking-tight ${
            isPlayerWinner ? 'text-amber-200' : 'text-stone-200'
          }`}
        >
          {winnerName}
        </h2>

        <div
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-bold mt-2 ${
            isPlayerWinner
              ? 'bg-amber-500/20 border-amber-400/40 text-amber-300'
              : 'bg-stone-800/70 border-stone-600/50 text-stone-300'
          }`}
        >
          <Award className="w-4 h-4" />
          <span>
            {winTypeNames[winType].title} (+{points} {points === 1 ? 'очко' : 'очки'})
          </span>
        </div>

        <p className="text-sm text-stone-300 mt-2 px-1 leading-snug">
          {winTypeNames[winType].desc}
        </p>

        {/* Story Boss Rewards */}
        {bossReward && isPlayerWinner && (
          <div className="mt-3 p-3 rounded-xl bg-amber-950/45 border border-amber-500/40 text-left space-y-1.5">
            <div className="text-xs font-bold text-amber-300 uppercase tracking-wider">
              Трофеї за перемогу над «{bossReward.bossName}»:
            </div>
            <div className="flex flex-wrap gap-2 text-xs font-mono text-amber-100">
              <span>+{bossReward.tea} ☕</span>
              <span>+{bossReward.cigarettes} 🚬</span>
              {bossReward.condensedMilk > 0 && <span>+{bossReward.condensedMilk} 🥛</span>}
              <span className="text-emerald-300 font-bold">+{bossReward.reputation} ⭐ Авт.</span>
            </div>
            {bossReward.trophyText && (
              <div className="text-xs text-emerald-300 font-medium leading-snug">
                {bossReward.trophyText}
              </div>
            )}
          </div>
        )}

        {/* Match Score & Duration */}
        <div className="my-4 p-3 rounded-xl bg-black/60 border border-amber-900/40 space-y-1.5">
          <div className="text-xs text-amber-200/70 uppercase tracking-wider font-semibold">
            Рахунок матчу (до {matchScore.targetPoints})
          </div>
          <div className="flex items-center justify-center gap-4 text-xl font-mono font-bold">
            <span className="text-stone-100">Білі: {matchScore.white}</span>
            <span className="text-amber-600">:</span>
            <span className="text-amber-200">Чорні: {matchScore.black}</span>
          </div>
          {durationSeconds !== undefined && durationSeconds > 0 && (
            <div className="text-xs text-stone-400 flex items-center justify-center gap-1 pt-0.5">
              <Clock className="w-3.5 h-3.5 text-amber-400/80" />
              <span>Тривалість партії: {formatDuration(durationSeconds)}</span>
            </div>
          )}
        </div>

        {/* Action Buttons (>= 44px) */}
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => {
              soundManager.playButtonClick();
              onPlayAgain();
            }}
            className="w-full min-h-[48px] text-sm font-black text-stone-950 bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 rounded-xl shadow-lg shadow-amber-500/25 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Реванш (наступна партія)</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                soundManager.playButtonClick();
                onClose();
                onMainMenu();
              }}
              className="min-h-[44px] text-xs font-bold text-amber-200 bg-stone-900 hover:bg-stone-800 border border-amber-700/40 rounded-xl active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Home className="w-4 h-4 text-amber-400" />
              <span>У меню</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundManager.playButtonClick();
                onClose();
              }}
              className="min-h-[44px] text-xs font-bold text-stone-200 bg-stone-900 hover:bg-stone-800 border border-stone-700 rounded-xl active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-4 h-4 text-stone-400" />
              <span>Оглянути дошку</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
