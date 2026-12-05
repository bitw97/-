import React, { useState, useEffect } from 'react';
import { UserProfile, OnlineRoom } from '../types/online';
import {
  createGameRoom,
  joinGameRoomByCode,
  getLeaderboard,
} from '../services/onlineService';
import { getRankBadgeLabel } from '../utils/elo';
import {
  X,
  Swords,
  Trophy,
  KeyRound,
  PlusCircle,
  Copy,
  Check,
  Loader2,
  AlertCircle,
  Flame,
  Award,
} from 'lucide-react';
import { soundManager } from '../utils/audio';

interface LobbyModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile;
  activeRoom?: OnlineRoom | null;
  onCancelWaitingRoom?: () => void;
  onJoinRoom: (room: OnlineRoom) => void;
}

export const LobbyModal: React.FC<LobbyModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  activeRoom,
  onCancelWaitingRoom,
  onJoinRoom,
}) => {
  const [activeTab, setActiveTab] = useState<'play' | 'leaderboard'>('play');

  const [createdRoom, setCreatedRoom] = useState<OnlineRoom | null>(null);
  const [creating, setCreating] = useState(false);
  const [copied, setCopied] = useState(false);

  const [joinCode, setJoinCode] = useState('');
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

  const [leaderboard, setLeaderboard] = useState<UserProfile[]>([]);
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(false);

  useEffect(() => {
    if (isOpen && activeTab === 'leaderboard') {
      setLoadingLeaderboard(true);
      getLeaderboard()
        .then(res => setLeaderboard(res))
        .catch(err => console.error(err))
        .finally(() => setLoadingLeaderboard(false));
    }
  }, [isOpen, activeTab]);

  useEffect(() => {
    if (!isOpen) {
      setJoinError(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const waitingRoom =
    activeRoom && activeRoom.status === 'waiting'
      ? activeRoom
      : createdRoom && createdRoom.status === 'waiting'
      ? createdRoom
      : null;

  const handleCreateRoom = async (isRanked: boolean) => {
    setCreating(true);
    setJoinError(null);
    try {
      const room = await createGameRoom(currentUser, isRanked);
      setCreatedRoom(room);
      onJoinRoom(room);
    } catch (err) {
      console.error(err);
      setJoinError('Не вдалося створити кімнату. Спробуйте пізніше.');
    } finally {
      setCreating(false);
    }
  };

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = joinCode.trim().toUpperCase();
    if (!code) return;

    setJoining(true);
    setJoinError(null);
    try {
      const room = await joinGameRoomByCode(code, currentUser);
      onJoinRoom(room);
      onClose();
    } catch (err: unknown) {
      console.error(err);
      if (err instanceof Error) {
        setJoinError(err.message);
      } else {
        setJoinError('Кімнату не знайдено або термін її дії вичерпано.');
      }
    } finally {
      setJoining(false);
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/80 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-gradient-to-b from-stone-900 via-stone-900 to-stone-950 border border-amber-600/35 p-4 sm:p-5 shadow-2xl relative text-amber-100 flex flex-col max-h-[92dvh] overflow-hidden animate-slide-up"
      >
        <button
          type="button"
          onClick={() => {
            soundManager.playButtonClick();
            onClose();
          }}
          aria-label="Закрити"
          className="absolute top-3 right-3 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-stone-300 hover:text-amber-100 hover:bg-stone-800 active:scale-95 transition-all cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center justify-between pr-10 mb-3">
          <div>
            <h2 className="text-base sm:text-lg font-serif font-bold text-amber-100">
              Мережева гра
            </h2>
            <div className="text-xs text-stone-400 flex items-center gap-1.5 mt-0.5">
              <span>{currentUser.displayName || currentUser.nickname}</span>
              <span>•</span>
              <span className="text-amber-300 font-semibold">{currentUser.rating} ELO</span>
              <span>•</span>
              <span className="text-amber-400">{getRankBadgeLabel(currentUser.rank)}</span>
            </div>
          </div>
        </div>

        <div className="flex rounded-xl bg-stone-800/80 p-1 mb-3.5 border border-stone-700/60 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('play')}
            className={`flex-1 min-h-[40px] px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'play'
                ? 'bg-amber-500 text-stone-950 shadow-sm'
                : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            <Swords className="w-3.5 h-3.5" />
            <span>Грати</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('leaderboard')}
            className={`flex-1 min-h-[40px] px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'leaderboard'
                ? 'bg-amber-500 text-stone-950 shadow-sm'
                : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Таблиця лідерів</span>
          </button>
        </div>

        {activeTab === 'play' && (
          <div className="flex-1 overflow-y-auto space-y-3 pr-0.5">
            {joinError && (
              <div className="p-2.5 rounded-xl bg-red-950/70 border border-red-700/50 flex items-center gap-2 text-red-200 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                <span>{joinError}</span>
              </div>
            )}

            {waitingRoom ? (
              <div className="p-4 rounded-xl bg-amber-950/40 border border-amber-600/50 text-center space-y-3">
                <div className="inline-flex p-2.5 rounded-full bg-amber-500/20 text-amber-300">
                  <Loader2 className="w-6 h-6 animate-spin" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-amber-200">
                    Очікування суперника...
                  </h3>
                  <p className="text-xs text-stone-300 mt-1">
                    Запрошення надіслано або поділіться кодом із другом:
                  </p>
                </div>

                <div className="flex items-center justify-center gap-2">
                  <span className="font-mono text-xl font-black text-amber-100 bg-stone-900 px-4 py-2 rounded-xl border border-amber-500/40 tracking-wider">
                    {waitingRoom.code}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyCode(waitingRoom.code)}
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-stone-800 hover:bg-stone-700 text-amber-300 border border-amber-500/30 transition-all active:scale-95 cursor-pointer"
                    title="Скопіювати код"
                  >
                    {copied ? (
                      <Check className="w-5 h-5 text-emerald-400" />
                    ) : (
                      <Copy className="w-5 h-5" />
                    )}
                  </button>
                </div>

                <p className="text-xs text-stone-400">
                  Партія розпочнеться автоматично, щойно друг прийме виклик або введе код!
                </p>

                {onCancelWaitingRoom && (
                  <button
                    type="button"
                    onClick={() => {
                      soundManager.playButtonClick();
                      setCreatedRoom(null);
                      onCancelWaitingRoom();
                    }}
                    className="w-full min-h-[44px] rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-bold border border-stone-700 transition-all active:scale-95 cursor-pointer"
                  >
                    Скасувати очікування
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="p-3.5 rounded-xl bg-stone-800/60 border border-stone-700/70 hover:border-amber-600/50 transition-all">
                  <div className="mb-2.5">
                    <div className="text-xs sm:text-sm font-bold text-amber-100 flex items-center gap-1.5">
                      <Flame className="w-4 h-4 text-amber-400" />
                      <span>Створити кімнату за кодом</span>
                    </div>
                    <p className="text-xs text-stone-400 mt-0.5">
                      Створіть приватну рейтингову кімнату і надішліть код другу
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={creating}
                    onClick={() => handleCreateRoom(true)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-stone-950 font-black text-xs sm:text-sm shadow-sm flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all disabled:opacity-50 cursor-pointer"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>{creating ? 'Створення...' : 'Створити кімнату'}</span>
                  </button>
                </div>

                <div className="p-3.5 rounded-xl bg-stone-800/60 border border-stone-700/70 hover:border-amber-600/50 transition-all">
                  <div className="text-xs sm:text-sm font-bold text-amber-100 flex items-center gap-1.5 mb-1">
                    <KeyRound className="w-4 h-4 text-amber-400" />
                    <span>Приєднатися за кодом</span>
                  </div>
                  <p className="text-xs text-stone-400 mb-2.5">
                    Введіть код кімнати друга (наприклад: NRD-732)
                  </p>

                  <form onSubmit={handleJoinByCode} className="flex gap-2">
                    <input
                      type="text"
                      value={joinCode}
                      onChange={e => setJoinCode(e.target.value.toUpperCase())}
                      placeholder="NRD-000"
                      maxLength={8}
                      className="flex-1 min-h-[44px] px-3 rounded-xl bg-stone-900 border border-stone-700 font-mono text-center tracking-wider text-sm uppercase text-amber-100 focus:border-amber-500 focus:outline-none placeholder:text-stone-600"
                    />
                    <button
                      type="submit"
                      disabled={joining || !joinCode.trim()}
                      className="min-h-[44px] px-5 rounded-xl bg-amber-600 hover:bg-amber-500 text-stone-950 font-black text-xs sm:text-sm shadow-sm disabled:opacity-50 active:scale-95 transition-all cursor-pointer"
                    >
                      {joining ? 'Вхід...' : 'Увійти'}
                    </button>
                  </form>
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'leaderboard' && (
          <div className="flex-1 overflow-y-auto space-y-1.5 pr-0.5">
            {loadingLeaderboard ? (
              <div className="py-10 text-center text-xs text-stone-400 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                <span>Завантаження рейтингу...</span>
              </div>
            ) : leaderboard.length === 0 ? (
              <div className="py-10 text-center text-xs text-stone-400">
                Таблиця лідерів поки що формується. Зіграйте першу рейтингову гру!
              </div>
            ) : (
              leaderboard.map((user, idx) => {
                const isMe = user.uid === currentUser.uid;
                const pos = idx + 1;
                return (
                  <div
                    key={user.uid}
                    className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 transition-all ${
                      isMe
                        ? 'bg-amber-950/40 border-amber-500/60'
                        : 'bg-stone-800/60 border-stone-700/60'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                          pos === 1
                            ? 'bg-amber-400 text-stone-950 shadow-sm'
                            : pos === 2
                            ? 'bg-stone-300 text-stone-950 shadow-sm'
                            : pos === 3
                            ? 'bg-amber-700 text-amber-100 shadow-sm'
                            : 'bg-stone-800 text-stone-400'
                        }`}
                      >
                        {pos}
                      </div>

                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-stone-100 truncate flex items-center gap-1">
                          <span>{user.displayName || user.nickname}</span>
                          {isMe && <span className="text-[11px] text-amber-400">(Ви)</span>}
                        </div>
                        <div className="text-xs text-stone-400">
                          {getRankBadgeLabel(user.rank)} • Перемог: {user.wins}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-xs sm:text-sm font-black text-amber-300 flex items-center justify-end gap-1">
                        <Award className="w-3.5 h-3.5 text-amber-400" />
                        <span>{user.rating}</span>
                      </div>
                      <div className="text-[10px] text-stone-400">ELO</div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
};
