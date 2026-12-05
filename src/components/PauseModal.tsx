import React, { useState } from 'react';
import { Play, Flag, Settings, BookOpen, Home, X, GraduationCap } from 'lucide-react';
import { soundManager } from '../utils/audio';

interface PauseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenSettings: () => void;
  onOpenRules: () => void;
  onStartTutorial: () => void;
  onResign: () => void;
  onGoToMenu: () => void;
  canResign: boolean;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  isOpen,
  onClose,
  onOpenSettings,
  onOpenRules,
  onStartTutorial,
  onResign,
  onGoToMenu,
  canResign,
}) => {
  const [confirmResign, setConfirmResign] = useState(false);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl bg-gradient-to-b from-stone-900 to-stone-950 border border-amber-600/40 p-5 shadow-2xl text-amber-100"
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-serif font-bold text-amber-200">Пауза</h2>
          <button
            onClick={() => {
              soundManager.playButtonClick();
              setConfirmResign(false);
              onClose();
            }}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-stone-300 hover:text-amber-100 hover:bg-stone-800 active:scale-95 transition-all cursor-pointer"
            aria-label="Закрити"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => {
              soundManager.playButtonClick();
              setConfirmResign(false);
              onClose();
            }}
            className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-stone-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg active:scale-95 transition-all cursor-pointer"
          >
            <Play className="w-4 h-4 fill-stone-950" />
            <span>Продовжити партію</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundManager.playButtonClick();
              onClose();
              onOpenSettings();
            }}
            className="w-full min-h-[44px] rounded-xl bg-stone-800 hover:bg-stone-700 border border-stone-700 text-stone-100 font-semibold text-sm flex items-center justify-center gap-2 active:scale-95 transition-all cursor-pointer"
          >
            <Settings className="w-4 h-4 text-amber-400" />
            <span>Звук, вібрація і підказки</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundManager.playButtonClick();
              onClose();
              onStartTutorial();
            }}
            className="w-full min-h-[44px] rounded-xl bg-stone-800 hover:bg-stone-700 border border-stone-700 text-stone-100 font-semibold text-sm flex items-center justify-center gap-2 active:scale-95 transition-all cursor-pointer"
          >
            <GraduationCap className="w-4 h-4 text-amber-400" />
            <span>Інтерактивне навчання</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundManager.playButtonClick();
              onClose();
              onOpenRules();
            }}
            className="w-full min-h-[44px] rounded-xl bg-stone-800 hover:bg-stone-700 border border-stone-700 text-stone-100 font-semibold text-sm flex items-center justify-center gap-2 active:scale-95 transition-all cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-amber-400" />
            <span>Правила гри</span>
          </button>

          {canResign && !confirmResign && (
            <button
              type="button"
              onClick={() => {
                soundManager.playButtonClick();
                setConfirmResign(true);
              }}
              className="w-full min-h-[44px] rounded-xl bg-red-950/60 hover:bg-red-900/70 border border-red-700/50 text-red-200 font-bold text-sm flex items-center justify-center gap-2 active:scale-95 transition-all cursor-pointer"
            >
              <Flag className="w-4 h-4 text-red-400" />
              <span>Здатися</span>
            </button>
          )}

          {canResign && confirmResign && (
            <div className="p-3 rounded-xl bg-red-950/70 border border-red-500/60 space-y-2">
              <p className="text-xs text-red-100 text-center font-semibold">
                Ви впевнені? Партію буде зараховано як поразку.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playButtonClick();
                    setConfirmResign(false);
                  }}
                  className="min-h-[44px] rounded-lg bg-stone-800 text-stone-200 text-xs font-bold active:scale-95 transition-all cursor-pointer"
                >
                  Скасувати
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmResign(false);
                    onClose();
                    onResign();
                  }}
                  className="min-h-[44px] rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-black active:scale-95 transition-all cursor-pointer"
                >
                  Так, здатися
                </button>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              soundManager.playButtonClick();
              setConfirmResign(false);
              onClose();
              onGoToMenu();
            }}
            className="w-full min-h-[44px] rounded-xl bg-stone-900 hover:bg-stone-800 border border-amber-900/40 text-amber-300 font-semibold text-sm flex items-center justify-center gap-2 active:scale-95 transition-all cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>Головне меню</span>
          </button>
        </div>
      </div>
    </div>
  );
};
