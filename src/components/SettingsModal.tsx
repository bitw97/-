import React from 'react';
import { X, Volume2, Smartphone, Eye, Music, SkipForward, Radio } from 'lucide-react';
import { getCurrentTrackTitle, nextChansonTrack, soundManager } from '../utils/audio';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  ambientEnabled: boolean;
  onToggleAmbient: () => void;
  volume: number; // 0..100
  onChangeVolume: (val: number) => void;
  hapticsEnabled: boolean;
  onToggleHaptics: () => void;
  showMoveHints: boolean;
  onToggleMoveHints: () => void;
  musicEnabled: boolean;
  onToggleMusic: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  soundEnabled,
  onToggleSound,
  ambientEnabled,
  onToggleAmbient,
  volume,
  onChangeVolume,
  hapticsEnabled,
  onToggleHaptics,
  showMoveHints,
  onToggleMoveHints,
  musicEnabled,
  onToggleMusic,
}) => {
  const [trackTitle, setTrackTitle] = React.useState(getCurrentTrackTitle());

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl bg-gradient-to-b from-stone-900 to-stone-950 border-t sm:border border-amber-600/40 p-5 shadow-2xl text-amber-100 max-h-[90dvh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-serif font-bold text-amber-200">Налаштування</h2>
          <button
            onClick={() => {
              soundManager.playButtonClick();
              onClose();
            }}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-stone-300 hover:text-amber-100 hover:bg-stone-800 active:scale-95 transition-all cursor-pointer"
            aria-label="Закрити"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3">
          {/* Sound Toggle */}
          <div className="p-3.5 rounded-xl bg-stone-900/80 border border-stone-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Volume2 className="w-5 h-5 text-amber-400 shrink-0" />
              <div>
                <div className="text-sm font-bold text-stone-100">Звукові ефекти</div>
                <div className="text-xs text-stone-400">Дерево шашок, кістяні костяшки, події</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onToggleSound();
                soundManager.playButtonClick();
              }}
              className={`min-h-[44px] min-w-[76px] px-3 rounded-xl text-xs font-bold transition-all active:scale-95 cursor-pointer ${
                soundEnabled
                  ? 'bg-amber-500 text-stone-950'
                  : 'bg-stone-800 text-stone-300 border border-stone-700'
              }`}
            >
              {soundEnabled ? 'Увімк.' : 'Вимк.'}
            </button>
          </div>

          {/* Katran Room Ambience Toggle */}
          <div className="p-3.5 rounded-xl bg-stone-900/80 border border-stone-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Radio className="w-5 h-5 text-amber-400 shrink-0" />
              <div>
                <div className="text-sm font-bold text-stone-100">Атмосфера бараку</div>
                <div className="text-xs text-stone-400">Тихий нічний фон лампи та приміщення</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                soundManager.playButtonClick();
                onToggleAmbient();
              }}
              className={`min-h-[44px] min-w-[76px] px-3 rounded-xl text-xs font-bold transition-all active:scale-95 cursor-pointer ${
                ambientEnabled
                  ? 'bg-amber-500 text-stone-950'
                  : 'bg-stone-800 text-stone-300 border border-stone-700'
              }`}
            >
              {ambientEnabled ? 'Увімк.' : 'Вимк.'}
            </button>
          </div>

          {/* Master Volume Slider */}
          <div className="p-3.5 rounded-xl bg-stone-900/80 border border-stone-800 space-y-2">
            <div className="flex items-center justify-between text-sm font-bold">
              <span className="text-stone-100">Гучність звуку та музики</span>
              <span className="font-mono text-amber-300">{volume}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={volume}
              onChange={e => onChangeVolume(Number(e.target.value))}
              className="w-full h-3 accent-amber-500 cursor-pointer"
              aria-label="Гучність"
            />
          </div>

          {/* Music Toggle + Track Switcher */}
          <div className="p-3.5 rounded-xl bg-stone-900/80 border border-stone-800 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Music className="w-5 h-5 text-amber-400 shrink-0" />
                <div>
                  <div className="text-sm font-bold text-stone-100">Гітарний шансон та баян</div>
                  <div className="text-xs text-stone-400 truncate max-w-[190px]">{trackTitle}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundManager.playButtonClick();
                  onToggleMusic();
                }}
                className={`min-h-[44px] min-w-[76px] px-3 rounded-xl text-xs font-bold transition-all active:scale-95 cursor-pointer ${
                  musicEnabled
                    ? 'bg-amber-500 text-stone-950'
                    : 'bg-stone-800 text-stone-300 border border-stone-700'
                }`}
              >
                {musicEnabled ? 'Грає' : 'Вимк.'}
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                soundManager.playButtonClick();
                const nextTitle = nextChansonTrack();
                setTrackTitle(nextTitle);
              }}
              className="w-full min-h-[44px] rounded-xl bg-stone-800 hover:bg-stone-700 border border-stone-700 text-xs font-bold text-amber-200 flex items-center justify-center gap-2 active:scale-95 transition-all cursor-pointer"
            >
              <SkipForward className="w-4 h-4 text-amber-400" />
              <span>Змінити мелодію</span>
            </button>
          </div>

          {/* Haptics Toggle */}
          <div className="p-3.5 rounded-xl bg-stone-900/80 border border-stone-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Smartphone className="w-5 h-5 text-amber-400 shrink-0" />
              <div>
                <div className="text-sm font-bold text-stone-100">Вібрація</div>
                <div className="text-xs text-stone-400">Відгук при кидку, ходах і помилках</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                soundManager.playButtonClick();
                onToggleHaptics();
              }}
              className={`min-h-[44px] min-w-[76px] px-3 rounded-xl text-xs font-bold transition-all active:scale-95 cursor-pointer ${
                hapticsEnabled
                  ? 'bg-amber-500 text-stone-950'
                  : 'bg-stone-800 text-stone-300 border border-stone-700'
              }`}
            >
              {hapticsEnabled ? 'Увімк.' : 'Вимк.'}
            </button>
          </div>

          {/* Move Hints Toggle */}
          <div className="p-3.5 rounded-xl bg-stone-900/80 border border-stone-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Eye className="w-5 h-5 text-amber-400 shrink-0" />
              <div>
                <div className="text-sm font-bold text-stone-100">Підсвітка ходів</div>
                <div className="text-xs text-stone-400">Кружок-мішень на доступних пунктах</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                soundManager.playButtonClick();
                onToggleMoveHints();
              }}
              className={`min-h-[44px] min-w-[76px] px-3 rounded-xl text-xs font-bold transition-all active:scale-95 cursor-pointer ${
                showMoveHints
                  ? 'bg-amber-500 text-stone-950'
                  : 'bg-stone-800 text-stone-300 border border-stone-700'
              }`}
            >
              {showMoveHints ? 'Увімк.' : 'Вимк.'}
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            soundManager.playButtonClick();
            onClose();
          }}
          className="w-full mt-5 min-h-[48px] rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-sm active:scale-95 transition-all cursor-pointer"
        >
          Готово
        </button>
      </div>
    </div>
  );
};
