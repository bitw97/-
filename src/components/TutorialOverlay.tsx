import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, X, Check } from 'lucide-react';
import { soundManager } from '../utils/audio';

interface TutorialOverlayProps {
  isOpen: boolean;
  onClose: () => void;
}

interface TutorialStep {
  title: string;
  body: string;
  highlightTip: string;
  renderDiagram: () => React.ReactNode;
}

const TUTORIAL_STEPS: TutorialStep[] = [
  {
    title: '1. Напрямок руху — проти стрілки',
    body: 'У кожного гравця по 15 шашок. Обидва гравці рухаються в одному напрямку — проти годинникової стрілки.',
    highlightTip: 'Білі стартують з пункту 1 (угорі справа) і йдуть до Дому (19–24 унизу справа).',
    renderDiagram: () => (
      <svg viewBox="0 0 220 96" className="w-full h-24 rounded-xl bg-stone-950/90 border border-amber-800/40">
        <rect x="6" y="6" width="208" height="84" rx="8" fill="#1c1108" stroke="#92400e" strokeWidth="1.5" />
        <line x1="110" y1="6" x2="110" y2="90" stroke="#78350f" strokeWidth="3" />
        {/* Counterclockwise path */}
        <path
          d="M 190 22 L 32 22 L 32 74 L 185 74"
          fill="none"
          stroke="#fbbf24"
          strokeWidth="2.5"
          strokeDasharray="5 3"
          markerEnd="url(#tut-arrow)"
        />
        <defs>
          <marker id="tut-arrow" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto">
            <path d="M0,0 L8,4 L0,8 Z" fill="#fbbf24" />
          </marker>
        </defs>
        <circle cx="195" cy="22" r="8" fill="#f5f5f4" stroke="#d97706" strokeWidth="1.5" />
        <text x="195" y="25" textAnchor="middle" fontSize="8" fontWeight="bold" fill="#1c1917">1</text>
        <circle cx="28" cy="74" r="8" fill="#292524" stroke="#f59e0b" strokeWidth="1.5" />
        <text x="28" y="77" textAnchor="middle" fontSize="8" fontWeight="bold" fill="#fde68a">13</text>
        <rect x="135" y="60" width="70" height="24" rx="4" fill="rgba(16,185,129,0.2)" stroke="#34d399" strokeWidth="1" />
        <text x="170" y="75" textAnchor="middle" fontSize="8" fontWeight="bold" fill="#6ee7b7">Дім (19–24)</text>
      </svg>
    ),
  },
  {
    title: '2. Кидок костяшок і ходи',
    body: 'Натисніть «Кинути» або потрусіть телефон. Костяшки з’являться у лотку біля статусу ходу.',
    highlightTip: 'Торкніться шашки — кружки-мішені покажуть доступні пункти. Можна ходити й на суму двох костяшок!',
    renderDiagram: () => (
      <svg viewBox="0 0 220 96" className="w-full h-24 rounded-xl bg-stone-950/90 border border-amber-800/40">
        <rect x="40" y="24" width="36" height="36" rx="7" fill="#faf5ee" stroke="#d6d3d1" strokeWidth="1.5" />
        <circle cx="50" cy="34" r="3" fill="#1c1917" />
        <circle cx="58" cy="42" r="3" fill="#1c1917" />
        <circle cx="66" cy="50" r="3" fill="#1c1917" />
        <rect x="90" y="24" width="36" height="36" rx="7" fill="#faf5ee" stroke="#d6d3d1" strokeWidth="1.5" />
        <circle cx="100" cy="34" r="3" fill="#1c1917" />
        <circle cx="116" cy="34" r="3" fill="#1c1917" />
        <circle cx="108" cy="42" r="3" fill="#dc2626" />
        <circle cx="100" cy="50" r="3" fill="#1c1917" />
        <circle cx="116" cy="50" r="3" fill="#1c1917" />
        <text x="168" y="40" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#fbbf24">3 + 5 = 8</text>
        <text x="168" y="56" textAnchor="middle" fontSize="9" fill="#d6d3d1">або дубль ×4</text>
        <text x="110" y="82" textAnchor="middle" fontSize="9" fill="#a8a29e">Тап по шашці → тап по мішені</text>
      </svg>
    ),
  },
  {
    title: '3. Класичне правило голови',
    body: 'За звичайний хід із початкового пункту («голови») можна зняти лише 1 шашку.',
    highlightTip: 'Виняток лише на 1-му ході партії: при кушах 6-6, 4-4 або 3-3 можна зняти з голови до 2 шашок!',
    renderDiagram: () => (
      <svg viewBox="0 0 220 96" className="w-full h-24 rounded-xl bg-stone-950/90 border border-amber-800/40">
        <rect x="14" y="14" width="58" height="68" rx="8" fill="#292524" stroke="#f59e0b" strokeWidth="1.5" />
        <circle cx="43" cy="36" r="10" fill="#f5f5f4" stroke="#b45309" strokeWidth="1.5" />
        <text x="43" y="40" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#1c1917">15</text>
        <text x="43" y="68" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#fde68a">Голова</text>
        <text x="145" y="32" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#fef3c7">Звичайний хід: 1 шашка</text>
        <text x="145" y="54" textAnchor="middle" fontSize="9.5" fontWeight="bold" fill="#93c5fd">1-й хід (6-6, 4-4, 3-3): 2</text>
        <text x="145" y="72" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#34d399">Обовʼязково грати всі костяшки!</text>
      </svg>
    ),
  },
  {
    title: '4. Без бою та блок із 6 шашок',
    body: 'У довгих нардах шашки суперника НЕ рубаються — зайнятий суперником пункт просто закритий.',
    highlightTip: 'Не можна будувати безперервний «забір» із 6 своїх шашок, якщо попереду нього немає жодної шашки суперника.',
    renderDiagram: () => (
      <svg viewBox="0 0 220 96" className="w-full h-24 rounded-xl bg-stone-950/90 border border-amber-800/40">
        {[0, 1, 2, 3, 4, 5].map(i => (
          <g key={i}>
            <rect x={16 + i * 26} y="18" width="22" height="44" rx="4" fill="#451a03" stroke="#f59e0b" strokeWidth="1" />
            <circle cx={27 + i * 26} cy="34" r="8" fill="#f5f5f4" />
          </g>
        ))}
        <circle cx="192" cy="34" r="9" fill="#1c1917" stroke="#f43f5e" strokeWidth="1.5" />
        <text x="192" y="58" textAnchor="middle" fontSize="8" fill="#fda4af">Попереду</text>
        <text x="110" y="82" textAnchor="middle" fontSize="9" fill="#fde68a">
          6 підряд дозволено, лише якщо суперник попереду!
        </text>
      </svg>
    ),
  },
  {
    title: '5. Виведення з Дому та Перемога',
    body: 'Коли всі 15 шашок зайдуть у ваш Дім (19–24), скидайте їх у нижній лоток.',
    highlightTip: 'Оин (+1): суперник встиг викинути бодай 1. Марс (+2): 0 викинутих. Домашній Марс (+3): навіть не дійшов до Дому.',
    renderDiagram: () => (
      <svg viewBox="0 0 220 96" className="w-full h-24 rounded-xl bg-stone-950/90 border border-amber-800/40">
        <rect x="14" y="14" width="60" height="68" rx="8" fill="#1c1917" stroke="#f59e0b" strokeWidth="1.2" />
        <text x="44" y="40" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#fde68a">Оин</text>
        <text x="44" y="60" textAnchor="middle" fontSize="10" fill="#d6d3d1">+1 очко</text>
        <rect x="80" y="14" width="60" height="68" rx="8" fill="#1c1917" stroke="#f59e0b" strokeWidth="1.5" />
        <text x="110" y="40" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#fbbf24">Марс</text>
        <text x="110" y="60" textAnchor="middle" fontSize="10" fill="#fde68a">+2 очки</text>
        <rect x="146" y="14" width="62" height="68" rx="8" fill="#451a03" stroke="#eab308" strokeWidth="1.8" />
        <text x="177" y="36" textAnchor="middle" fontSize="9.5" fontWeight="bold" fill="#fef08a">Дом. Марс</text>
        <text x="177" y="60" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#fde047">+3 очки</text>
      </svg>
    ),
  },
  {
    title: '6. Усе готово до партії!',
    body: 'Ви можете скасувати хід перед кидком суперника, перемикати скіни дошок та змагатися у сюжеті або онлайн.',
    highlightTip: 'Удачі в Катрані! Пам’ятайте: холодний розум б’є будь-який фарт.',
    renderDiagram: () => (
      <div className="w-full h-24 rounded-xl bg-gradient-to-r from-amber-950/70 via-stone-900 to-amber-950/70 border border-amber-500/40 flex flex-col items-center justify-center gap-1 px-4 text-center">
        <span className="text-2xl">🎲</span>
        <span className="text-sm font-serif font-bold text-amber-200">
          Натисніть «Кинути» під дошкою, щоб почати!
        </span>
      </div>
    ),
  },
];

export const TutorialOverlay: React.FC<TutorialOverlayProps> = ({ isOpen, onClose }) => {
  const [stepIndex, setStepIndex] = useState(0);

  if (!isOpen) return null;

  const step = TUTORIAL_STEPS[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TUTORIAL_STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-[65] flex items-end sm:items-center justify-center p-3 bg-black/65 backdrop-blur-[2px] animate-fade-in">
      <div className="w-full max-w-md rounded-2xl bg-gradient-to-b from-stone-900 to-stone-950 border-2 border-amber-500/70 p-4 sm:p-5 shadow-2xl text-amber-50">
        {/* Progress bar & Close */}
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-1.5 flex-1">
            {TUTORIAL_STEPS.map((_, idx) => (
              <div
                key={idx}
                className={`h-1.5 flex-1 rounded-full transition-colors duration-200 ${
                  idx <= stepIndex ? 'bg-amber-400' : 'bg-stone-800'
                }`}
              />
            ))}
          </div>
          <span className="text-xs font-mono font-bold text-amber-300 shrink-0">
            {stepIndex + 1}/{TUTORIAL_STEPS.length}
          </span>
          <button
            type="button"
            onClick={() => {
              soundManager.playButtonClick();
              setStepIndex(0);
              onClose();
            }}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-stone-300 hover:text-white hover:bg-stone-800 active:scale-95 transition-all cursor-pointer"
            aria-label="Закрити навчання"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <h3 className="text-base sm:text-lg font-serif font-bold text-amber-200 mb-2">
          {step.title}
        </h3>

        <div className="mb-3">{step.renderDiagram()}</div>

        <p className="text-sm text-stone-200 leading-relaxed mb-2">{step.body}</p>

        <div className="p-2.5 rounded-xl bg-amber-950/50 border border-amber-700/40 text-xs text-amber-200 mb-4 leading-snug">
          {step.highlightTip}
        </div>

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={isFirst}
            onClick={() => {
              soundManager.playButtonClick();
              setStepIndex(prev => Math.max(0, prev - 1));
            }}
            className="min-h-[44px] px-3 rounded-xl bg-stone-800 hover:bg-stone-700 disabled:opacity-35 text-stone-200 text-sm font-bold flex items-center gap-1 active:scale-95 transition-all cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Назад</span>
          </button>

          {!isLast ? (
            <button
              type="button"
              onClick={() => {
                soundManager.playButtonClick();
                setStepIndex(prev => Math.min(TUTORIAL_STEPS.length - 1, prev + 1));
              }}
              className="min-h-[44px] px-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 text-sm font-black flex items-center gap-1 active:scale-95 transition-all cursor-pointer"
            >
              <span>Далі</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                soundManager.playButtonClick();
                setStepIndex(0);
                onClose();
              }}
              className="min-h-[44px] px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 text-sm font-black flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Грати!</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
