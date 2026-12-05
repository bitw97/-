import React from 'react';
import {
  X,
  Play,
  BookOpen,
  Award,
  Sparkles,
  LogIn,
  LogOut,
  User,
  Shield,
  Palette,
  Settings,
  GraduationCap,
  Gift,
  PlusCircle,
  Zap,
  UserCheck,
} from 'lucide-react';
import { UserProfile } from '../types/online';
import { soundManager } from '../utils/audio';

interface MainMenuModalProps {
  isOpen: boolean;
  onClose: () => void;
  hasSavedMatch: boolean;
  onContinueGame: () => void;
  onOpenNewGame: () => void;
  currentUser: UserProfile | null;
  onOpenAuth: () => void;
  onLogout: () => void;
  onOpenStory: () => void;
  onOpenWardrobe: () => void;
  onOpenFriends: () => void;
  onOpenStats: () => void;
  onOpenRules: () => void;
  onOpenSettings: () => void;
  onStartTutorial: () => void;
  onOpenMissions: () => void;
  dailyBonusAvailable: boolean;
  onQuickOnlineMatch: () => void;
}

export const MainMenuModal: React.FC<MainMenuModalProps> = ({
  isOpen,
  onClose,
  hasSavedMatch,
  onContinueGame,
  onOpenNewGame,
  currentUser,
  onOpenAuth,
  onLogout,
  onOpenStory,
  onOpenWardrobe,
  onOpenFriends,
  onOpenStats,
  onOpenRules,
  onOpenSettings,
  onStartTutorial,
  onOpenMissions,
  dailyBonusAvailable,
  onQuickOnlineMatch,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/85 backdrop-blur-md animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl bg-gradient-to-b from-stone-900 via-stone-900 to-stone-950 border border-amber-600/40 p-4 sm:p-5 shadow-2xl relative text-amber-100 flex flex-col max-h-[92dvh] overflow-y-auto animate-slide-up"
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={() => {
            soundManager.playButtonClick();
            onClose();
          }}
          className="absolute top-3 right-3 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-stone-300 hover:text-amber-100 hover:bg-stone-800 active:scale-95 transition-all cursor-pointer"
          aria-label="Повернутися до дошки"
        >
          <X className="w-6 h-6" />
        </button>

        {/* Title & Brand */}
        <div className="text-center mb-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-950/80 border border-amber-600/40 text-amber-300 text-xs font-semibold mb-1.5 shadow-inner">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Класичні Довгі Нарди</span>
          </div>
          <h1 className="text-2xl font-serif font-black tracking-wide bg-gradient-to-r from-amber-200 via-amber-400 to-amber-200 bg-clip-text text-transparent">
            КІСТЯНІ КОСТЯШКИ
          </h1>
        </div>

        {/* Continue Saved Match CTA (always prominent when an active match is saved) */}
        {hasSavedMatch && (
          <button
            type="button"
            onClick={() => {
              soundManager.playButtonClick();
              onContinueGame();
              onClose();
            }}
            className="w-full mb-3 min-h-[50px] px-4 rounded-xl bg-gradient-to-r from-emerald-500 via-emerald-400 to-emerald-500 hover:from-emerald-400 hover:to-emerald-300 text-stone-950 font-black text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 active:scale-[0.98] transition-all cursor-pointer"
          >
            <Play className="w-5 h-5 fill-stone-950" />
            <span>Продовжити партію</span>
          </button>
        )}

        {/* Primary Actions: New Game + Story */}
        <div className="grid grid-cols-2 gap-2.5 mb-3.5">
          <button
            type="button"
            onClick={() => {
              soundManager.playButtonClick();
              onClose();
              onOpenNewGame();
            }}
            className="min-h-[52px] px-3 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-stone-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg active:scale-95 transition-all cursor-pointer"
          >
            <PlusCircle className="w-5 h-5 shrink-0" />
            <span>Нова гра</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundManager.playButtonClick();
              onClose();
              onOpenStory();
            }}
            className="min-h-[52px] px-3 py-2.5 rounded-xl bg-gradient-to-r from-red-900/80 to-amber-800/80 hover:from-red-800 hover:to-amber-700 border border-amber-500/50 text-amber-100 font-bold text-sm flex items-center justify-center gap-2 shadow-lg active:scale-95 transition-all cursor-pointer"
          >
            <Shield className="w-5 h-5 text-amber-300 shrink-0" />
            <span>Сюжет (1–7)</span>
          </button>
        </div>

        {/* User Profile Card / Login Bar */}
        <div className="mb-3.5 p-3 rounded-xl bg-stone-800/80 border border-amber-900/40 flex items-center justify-between gap-2">
          {currentUser ? (
            <div className="flex items-center justify-between w-full gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-600 to-amber-900 border border-amber-500/50 flex items-center justify-center text-amber-100 font-bold font-serif shrink-0">
                  {currentUser.displayName.slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-semibold text-sm text-stone-100 truncate">
                      {currentUser.displayName}
                    </span>
                    <span className="text-[11px] px-1.5 py-0.5 rounded bg-amber-900/60 border border-amber-700/50 text-amber-300">
                      {currentUser.rank}
                    </span>
                  </div>
                  <div className="text-xs text-amber-400/90 font-mono">
                    {currentUser.rating} ELO • Перемог: {currentUser.wins}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-stone-400 hover:text-red-400 hover:bg-stone-700/50 active:scale-95 transition-all cursor-pointer shrink-0"
                title="Вийти з акаунту"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between w-full gap-2">
              <div className="flex items-center gap-2 text-stone-300 text-xs">
                <User className="w-4 h-4 text-amber-500 shrink-0" />
                <span>Увійдіть для рейтингу та онлайн-партій</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundManager.playButtonClick();
                  onOpenAuth();
                }}
                className="min-h-[44px] px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs flex items-center gap-1.5 shadow active:scale-95 transition-all cursor-pointer shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Вхід</span>
              </button>
            </div>
          )}
        </div>

        {/* Wardrobe + Missions Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-3.5">
          <button
            type="button"
            onClick={() => {
              soundManager.playButtonClick();
              onClose();
              onOpenWardrobe();
            }}
            className="min-h-[54px] p-3 rounded-xl bg-gradient-to-r from-amber-950/80 to-stone-800 border border-amber-500/50 hover:border-amber-400 flex items-center gap-2.5 text-left active:scale-95 transition-all cursor-pointer"
          >
            <Palette className="w-5 h-5 text-amber-300 shrink-0" />
            <div>
              <div className="text-sm font-bold text-amber-100 leading-tight">Магазин скінів</div>
              <div className="text-xs text-stone-400">Дошки та костяшки</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              soundManager.playButtonClick();
              onClose();
              onOpenMissions();
            }}
            className="relative min-h-[54px] p-3 rounded-xl bg-stone-800/80 hover:bg-stone-800 border border-amber-700/40 hover:border-amber-500 flex items-center gap-2.5 text-left active:scale-95 transition-all cursor-pointer"
          >
            <Gift className="w-5 h-5 text-emerald-400 shrink-0" />
            <div>
              <div className="text-sm font-bold text-amber-100 leading-tight">Бонуси та місії</div>
              <div className="text-xs text-stone-400">Чай і досягнення</div>
            </div>
            {dailyBonusAvailable && (
              <span className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
            )}
          </button>
        </div>

        {/* Online Shortcuts */}
        <div className="grid grid-cols-2 gap-2.5 mb-3.5">
          <button
            type="button"
            onClick={() => {
              soundManager.playButtonClick();
              onClose();
              onQuickOnlineMatch();
            }}
            className="min-h-[48px] px-3 rounded-xl bg-emerald-950/50 hover:bg-emerald-900/60 border border-emerald-600/40 text-emerald-200 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
          >
            <Zap className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Онлайн матч</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundManager.playButtonClick();
              onClose();
              onOpenFriends();
            }}
            className="min-h-[48px] px-3 rounded-xl bg-stone-800/80 hover:bg-stone-700 border border-amber-700/40 text-amber-200 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
          >
            <UserCheck className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Друзі</span>
          </button>
        </div>

        {/* Bottom Utility Grid (>=44px touch targets) */}
        <div className="grid grid-cols-2 gap-2 pt-3 border-t border-stone-800">
          <button
            type="button"
            onClick={() => {
              soundManager.playButtonClick();
              onClose();
              onStartTutorial();
            }}
            className="min-h-[44px] px-3 rounded-xl bg-stone-800/80 hover:bg-stone-700/80 border border-stone-700 flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold text-amber-200 active:scale-95 transition-all cursor-pointer"
          >
            <GraduationCap className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Навчання</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundManager.playButtonClick();
              onClose();
              onOpenSettings();
            }}
            className="min-h-[44px] px-3 rounded-xl bg-stone-800/80 hover:bg-stone-700/80 border border-stone-700 flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold text-amber-200 active:scale-95 transition-all cursor-pointer"
          >
            <Settings className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Налаштування</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundManager.playButtonClick();
              onClose();
              onOpenRules();
            }}
            className="min-h-[44px] px-3 rounded-xl bg-stone-800/80 hover:bg-stone-700/80 border border-stone-700 flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold text-stone-200 active:scale-95 transition-all cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Правила гри</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundManager.playButtonClick();
              onClose();
              onOpenStats();
            }}
            className="min-h-[44px] px-3 rounded-xl bg-stone-800/80 hover:bg-stone-700/80 border border-stone-700 flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold text-stone-200 active:scale-95 transition-all cursor-pointer"
          >
            <Award className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Статистика</span>
          </button>
        </div>
      </div>
    </div>
  );
};
