import React from 'react';
import { X, CheckCircle2, ShieldAlert, Award, Compass, Flag, GraduationCap } from 'lucide-react';
import { soundManager } from '../utils/audio';

interface RulesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartTutorial?: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ isOpen, onClose, onStartTutorial }) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm select-none animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="relative w-full max-w-2xl bg-gradient-to-b from-stone-900 via-stone-950 to-black border border-amber-800/60 rounded-2xl shadow-2xl max-h-[90dvh] flex flex-col overflow-hidden text-amber-50 animate-slide-up"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-amber-900/40 bg-stone-900/60">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-amber-700/60 flex items-center justify-center text-amber-200 text-sm font-serif font-bold">
              ?
            </div>
            <h2 className="text-lg font-serif font-bold tracking-tight text-amber-100">
              Класичні правила довгих нард
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              soundManager.playButtonClick();
              onClose();
            }}
            aria-label="Закрити правила"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-amber-200/70 hover:text-amber-100 hover:bg-amber-900/40 active:scale-95 transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-5 text-sm text-stone-200 leading-relaxed">
          {/* Interactive Tutorial Banner */}
          {onStartTutorial && (
            <div className="p-3.5 rounded-xl bg-gradient-to-r from-amber-950/70 to-stone-900 border border-amber-500/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-sm font-bold text-amber-200">Новачок у довгих нардах?</div>
                <div className="text-xs text-stone-300">
                  Пройдіть 6 швидких візуальних кроків прямо поверх дошки.
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundManager.playButtonClick();
                  onClose();
                  onStartTutorial();
                }}
                className="min-h-[44px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-black flex items-center justify-center gap-1.5 shrink-0 active:scale-95 transition-all cursor-pointer"
              >
                <GraduationCap className="w-4 h-4" />
                <span>Інтерактивне навчання</span>
              </button>
            </div>
          )}

          {/* Section 1: Мета гри */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-amber-300 font-bold text-base">
              <Compass className="w-4 h-4 shrink-0" />
              <h3>1. Напрямок руху та розстановка</h3>
            </div>
            <p>
              У кожного гравця по <strong>15 шашок</strong>. Обидва суперники рухаються в{' '}
              <strong>одному напрямку — проти годинникової стрілки</strong>.
            </p>
            {/* SVG Diagram: Counterclockwise Flow */}
            <svg viewBox="0 0 280 96" className="w-full max-w-md h-24 rounded-xl bg-stone-950 border border-amber-900/50">
              <rect x="6" y="6" width="268" height="84" rx="8" fill="#1a0f08" stroke="#78350f" strokeWidth="1.5" />
              <line x1="140" y1="6" x2="140" y2="90" stroke="#451a03" strokeWidth="4" />
              <defs>
                <marker id="rules-arrow" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto">
                  <path d="M0,0 L8,4 L0,8 Z" fill="#fbbf24" />
                </marker>
              </defs>
              <path
                d="M 245 24 L 36 24 L 36 72 L 240 72"
                fill="none"
                stroke="#fbbf24"
                strokeWidth="2.5"
                strokeDasharray="5 3"
                markerEnd="url(#rules-arrow)"
              />
              <circle cx="250" cy="24" r="9" fill="#faf5ee" stroke="#d97706" strokeWidth="1.5" />
              <text x="250" y="27" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#1c1917">1</text>
              <text x="220" y="18" textAnchor="middle" fontSize="8" fill="#fde68a">Голова Білих</text>
              <circle cx="30" cy="72" r="9" fill="#292524" stroke="#f59e0b" strokeWidth="1.5" />
              <text x="30" y="75" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#fde68a">13</text>
              <text x="68" y="84" textAnchor="middle" fontSize="8" fill="#d6d3d1">Голова Чорних</text>
              <rect x="174" y="56" width="84" height="24" rx="4" fill="rgba(16,185,129,0.18)" stroke="#34d399" strokeWidth="1" />
              <text x="216" y="71" textAnchor="middle" fontSize="8.5" fontWeight="bold" fill="#6ee7b7">Дім Білих (19–24)</text>
            </svg>
            <ul className="list-disc list-inside space-y-1.5 pl-1 text-stone-300">
              <li>
                <strong>Білі</strong>: голова у верхньому правому кутку (пункт 1). Рухаються 1→12→13→24. Дім — пункти 19–24 унизу справа.
              </li>
              <li>
                <strong>Чорні</strong>: голова у нижньому лівому кутку (пункт 13). Рухаються 13→24→1→12. Дім — пункти 7–12 угорі зліва.
              </li>
              <li>
                <strong>Кидок костяшок</strong>: натисніть «Кинути», потягніть костяшки на дошці або просто потрусіть телефон.
              </li>
            </ul>
          </div>

          {/* Section 2: Правило зняття з голови */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-amber-300 font-bold text-base">
              <Flag className="w-4 h-4 shrink-0" />
              <h3>2. Зняття з «голови»</h3>
            </div>
            <p>
              За один хід із початкового пункту («голови») дозволяється зняти лише{' '}
              <strong>1 шашку</strong>.
            </p>
            <div className="bg-amber-950/40 p-3 rounded-xl border border-amber-800/50 text-amber-200 text-xs sm:text-sm">
              <strong>Класичний виняток першого ходу:</strong> лише на самому першому ході партії, якщо випали дублі <strong>6-6</strong>, <strong>4-4</strong> або <strong>3-3</strong>, дозволяється зняти з голови <strong>до 2 шашок</strong> (оскільки голова суперника перекриває подальший шлях).
            </div>
          </div>

          {/* Section 3: Блокування та правило 6 пунктів */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-amber-300 font-bold text-base">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <h3>3. Без бою та правило 6 пунктів («Забір»)</h3>
            </div>
            <p>
              У довгих нардах <strong>шашки суперника не рубаються</strong>. Якщо на пункті є бодай одна шашка суперника — пункт закритий.
            </p>
            {/* SVG Diagram: 6-block */}
            <svg viewBox="0 0 280 78" className="w-full max-w-md h-20 rounded-xl bg-stone-950 border border-amber-900/50">
              {[0, 1, 2, 3, 4, 5].map(i => (
                <g key={i}>
                  <rect x={16 + i * 32} y="12" width="26" height="40" rx="4" fill="#451a03" stroke="#f59e0b" strokeWidth="1" />
                  <circle cx={29 + i * 32} cy="28" r="9" fill="#faf5ee" />
                </g>
              ))}
              <circle cx="234" cy="28" r="10" fill="#1c1917" stroke="#10b981" strokeWidth="2" />
              <text x="234" y="49" textAnchor="middle" fontSize="8" fontWeight="bold" fill="#6ee7b7">Є попереду</text>
              <text x="140" y="68" textAnchor="middle" fontSize="8.5" fill="#fde68a">
                6 пунктів підряд можна ставити лише якщо попереду є шашка суперника
              </text>
            </svg>
          </div>

          {/* Section 4: Ходи на суму та викидання */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-amber-300 font-bold text-base">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <h3>4. Ходи на суму та викидання в лоток</h3>
            </div>
            <p>
              Можна ходити різними шашками або <strong>однією шашкою відразу на суму костяшок</strong> (наприклад, при 3 і 5 — на 8, якщо проміжний пункт вільний).
            </p>
            <p>
              Коли всі <strong>15 шашок</strong> увійшли у ваш Дім, виводьте їх у <strong>нижній лоток</strong> (тапом або перетягуванням).
            </p>
          </div>

          {/* Section 5: Види перемог */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-amber-300 font-bold text-base">
              <Award className="w-4 h-4 shrink-0" />
              <h3>5. Види перемог і очки</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="bg-black/50 p-3 rounded-xl border border-amber-900/40">
                <div className="font-bold text-amber-300 text-sm mb-1">Оин (+1 очко)</div>
                <div className="text-stone-300">Суперник встиг вивести бодай одну свою шашку.</div>
              </div>
              <div className="bg-black/50 p-3 rounded-xl border border-amber-900/40">
                <div className="font-bold text-amber-400 text-sm mb-1">Марс (+2 очки)</div>
                <div className="text-stone-300">Суперник не встиг вивести жодної шашки.</div>
              </div>
              <div className="bg-black/50 p-3 rounded-xl border border-amber-900/40">
                <div className="font-bold text-amber-200 text-sm mb-1">Домашній Марс (+3)</div>
                <div className="text-stone-300">Суперник не встиг завести всі шашки у свій Дім.</div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3 border-t border-amber-900/40 bg-stone-900/60 flex justify-end">
          <button
            type="button"
            onClick={() => {
              soundManager.playButtonClick();
              onClose();
            }}
            className="min-h-[44px] px-6 text-sm font-black text-stone-950 bg-amber-400 hover:bg-amber-300 rounded-xl shadow-md active:scale-95 transition-all cursor-pointer"
          >
            Зрозуміло
          </button>
        </div>
      </div>
    </div>
  );
};
