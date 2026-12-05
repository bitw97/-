import React from 'react';
import { Volume2, VolumeX, Music, SkipForward, RotateCcw, Pause, Menu } from 'lucide-react';
import { getCurrentTrackTitle, nextChansonTrack, soundManager } from '../utils/audio';

interface HeaderProps {
  soundEnabled: boolean;
  musicEnabled: boolean;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onNewGameSheet: () => void;
  onOpenStory: () => void;
  onOpenMainMenu: () => void;
  onOpenPause: () => void;
  activeOnlineRoomCode?: string | null;
}

export const Header: React.FC<HeaderProps> = ({
  soundEnabled,
  musicEnabled,
  onToggleSound,
  onToggleMusic,
  onNewGameSheet,
  onOpenStory,
  onOpenMainMenu,
  onOpenPause,
  activeOnlineRoomCode,
}) => {
  const currentSong = getCurrentTrackTitle();

  const handleNextTrack = (e: React.MouseEvent) => {
    e.stopPropagation();
    soundManager.playButtonClick();
    nextChansonTrack();
  };

  return (
    <header className="w-full max-w-4xl mx-auto flex items-center justify-between gap-1 px-1.5 py-1 sm:px-3 border-b border-amber-900/40 select-none">
      {/* Left: Menu + Brand Title */}
      <div className="flex items-center gap-1.5 min-w-0">
        <button
          onClick={() => {
            soundManager.playButtonClick();
            onOpenMainMenu();
          }}
          title="Головне меню"
          className="min-h-[44px] px-2.5 rounded-xl bg-amber-900/50 hover:bg-amber-800/70 text-amber-100 border border-amber-500/40 flex items-center gap-1.5 text-xs sm:text-sm font-bold active:scale-95 transition-all cursor-pointer shrink-0"
        >
          <Menu className="w-4 h-4 text-amber-300 shrink-0" />
          <span className="hidden xs:inline">Меню</span>
        </button>

        <div className="flex flex-col min-w-0 pl-0.5">
          <h1 className="text-xs sm:text-sm font-serif font-black tracking-wide text-amber-200 uppercase leading-tight truncate">
            КІСТЯНІ КОСТЯШКИ
          </h1>
          {activeOnlineRoomCode ? (
            <span className="text-[11px] text-emerald-300 font-mono leading-none">
              Кімната: {activeOnlineRoomCode}
            </span>
          ) : (
            <span className="text-[11px] text-amber-400/80 font-serif italic leading-none hidden sm:block">
              Зонські Довгі Нарди
            </span>
          )}
        </div>
      </div>

      {/* Right: Essential Compact Actions (>=44px touch targets, always fits 360px+) */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          onClick={() => {
            soundManager.playButtonClick();
            onOpenStory();
          }}
          title="Сюжетна кампанія"
          className="min-h-[44px] px-2.5 rounded-xl bg-gradient-to-r from-red-900/90 to-amber-800/90 hover:from-red-800 hover:to-amber-700 text-amber-100 text-xs font-bold border border-amber-500/40 flex items-center gap-1 active:scale-95 transition-all cursor-pointer"
        >
          <span>📖</span>
          <span className="hidden sm:inline">Сюжет</span>
        </button>

        <button
          onClick={() => {
            soundManager.playButtonClick();
            onNewGameSheet();
          }}
          title="Нова гра та налаштування режиму"
          className="min-h-[44px] min-w-[44px] px-2 rounded-xl bg-stone-800/80 hover:bg-stone-700/80 text-amber-200 border border-amber-900/50 flex items-center justify-center gap-1 text-xs font-bold active:scale-95 transition-all cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span className="hidden md:inline">Нова гра</span>
        </button>

        <button
          onClick={() => {
            soundManager.playButtonClick();
            onToggleMusic();
          }}
          title={musicEnabled ? `Грає: ${currentSong}` : 'Шансон на гітарі'}
          className={`min-h-[44px] min-w-[44px] px-2 rounded-xl flex items-center justify-center active:scale-95 transition-all cursor-pointer ${
            musicEnabled
              ? 'text-amber-300 bg-amber-900/50 border border-amber-500/50'
              : 'text-stone-400 bg-stone-900/60 border border-stone-800 hover:text-amber-200'
          }`}
        >
          <Music className="w-4 h-4" />
        </button>

        {musicEnabled && (
          <button
            onClick={handleNextTrack}
            title="Наступна мелодія"
            className="min-h-[44px] min-w-[44px] rounded-xl text-amber-300 bg-stone-900/60 border border-stone-800 hover:bg-amber-900/40 flex items-center justify-center active:scale-95 transition-all cursor-pointer hidden sm:flex"
          >
            <SkipForward className="w-4 h-4" />
          </button>
        )}

        <button
          onClick={() => {
            onToggleSound();
          }}
          title={soundEnabled ? 'Вимкнути звук' : 'Увімкнути звук'}
          className="min-h-[44px] min-w-[44px] rounded-xl text-amber-200/85 bg-stone-900/60 border border-stone-800 hover:bg-stone-800 flex items-center justify-center active:scale-95 transition-all cursor-pointer hidden sm:flex"
        >
          {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>

        <button
          onClick={() => {
            soundManager.playButtonClick();
            onOpenPause();
          }}
          title="Пауза та опції партії"
          className="min-h-[44px] min-w-[44px] rounded-xl text-amber-200 bg-stone-800/80 border border-amber-900/50 hover:bg-stone-700 flex items-center justify-center active:scale-95 transition-all cursor-pointer"
        >
          <Pause className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
