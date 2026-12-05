import React, { useState, useEffect } from 'react';
import { UserProfile } from '../types/online';
import {
  searchUserByNickname,
  addFriend,
  removeFriend,
  getFriendsProfiles,
} from '../services/onlineService';
import { getRankBadgeLabel } from '../utils/elo';
import {
  X,
  UserPlus,
  Users,
  MessageSquare,
  Swords,
  Search,
  Check,
  AlertCircle,
  Trophy,
  Trash2,
} from 'lucide-react';
import { soundManager } from '../utils/audio';

interface FriendsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile;
  onUserUpdated?: (updated: UserProfile) => void;
  onInviteFriend: (friend: UserProfile) => Promise<void> | void;
  onOpenChat: (friend: UserProfile) => void;
}

export const FriendsModal: React.FC<FriendsModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onUserUpdated,
  onInviteFriend,
  onOpenChat,
}) => {
  const [searchNick, setSearchNick] = useState('');
  const [searchResult, setSearchResult] = useState<UserProfile | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [addSuccess, setAddSuccess] = useState<string | null>(null);

  const [friendsList, setFriendsList] = useState<UserProfile[]>([]);
  const [friendsLoading, setFriendsLoading] = useState(false);
  const [confirmDeleteUid, setConfirmDeleteUid] = useState<string | null>(null);
  const [invitingUid, setInvitingUid] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !currentUser) return;
    setConfirmDeleteUid(null);
    setFriendsLoading(true);
    getFriendsProfiles(currentUser.friends || [])
      .then(profiles => {
        setFriendsList(profiles);
      })
      .catch(err => {
        console.error('Failed to load friends:', err);
      })
      .finally(() => {
        setFriendsLoading(false);
      });
  }, [isOpen, currentUser]);

  if (!isOpen) return null;

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSearchError(null);
    setAddSuccess(null);
    setSearchResult(null);

    const clean = searchNick.trim().replace(/^@/, '').replace(/\s+/g, '_').toLowerCase();
    if (!clean) return;

    if (clean === currentUser.nickname) {
      setSearchError('Ви не можете додати самого себе в друзі');
      return;
    }

    setSearchLoading(true);
    try {
      const found = await searchUserByNickname(clean);
      if (!found) {
        setSearchError('Користувача з таким нікнеймом не знайдено');
      } else {
        setSearchResult(found);
      }
    } catch {
      setSearchError('Помилка при пошуку користувача');
    } finally {
      setSearchLoading(false);
    }
  };

  const handleAddFriend = async (friend: UserProfile) => {
    try {
      await addFriend(currentUser.uid, friend.uid);
      const nextFriends = currentUser.friends.includes(friend.uid)
        ? currentUser.friends
        : [...currentUser.friends, friend.uid];
      onUserUpdated?.({ ...currentUser, friends: nextFriends });

      setAddSuccess(`Користувача ${friend.displayName || friend.nickname} додано до друзів!`);
      if (!friendsList.some(f => f.uid === friend.uid)) {
        setFriendsList(prev => [...prev, friend]);
      }
      setSearchResult(null);
      setSearchNick('');
    } catch (err) {
      console.error(err);
      setSearchError('Не вдалося додати друга. Спробуйте пізніше.');
    }
  };

  const handleRemoveFriend = async (friend: UserProfile) => {
    try {
      await removeFriend(currentUser.uid, friend.uid);
      const nextFriends = currentUser.friends.filter(id => id !== friend.uid);
      onUserUpdated?.({ ...currentUser, friends: nextFriends });

      setFriendsList(prev => prev.filter(f => f.uid !== friend.uid));
      setConfirmDeleteUid(null);
      setAddSuccess(`Користувача ${friend.displayName || friend.nickname} видалено з друзів.`);
      setTimeout(() => setAddSuccess(null), 3000);
    } catch (err) {
      console.error(err);
      setSearchError('Не вдалося видалити друга.');
    }
  };

  const handleInviteClick = async (friend: UserProfile) => {
    if (invitingUid) return;
    soundManager.playButtonClick();
    setInvitingUid(friend.uid);
    try {
      await onInviteFriend(friend);
    } finally {
      setInvitingUid(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/80 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-gradient-to-b from-stone-900 via-stone-900 to-stone-950 border border-amber-600/35 p-4 sm:p-5 shadow-2xl relative text-amber-100 flex flex-col max-h-[90dvh] overflow-hidden animate-slide-up"
      >
        <button
          type="button"
          onClick={() => {
            soundManager.playButtonClick();
            onClose();
          }}
          aria-label="Закрити друзів"
          className="absolute top-3 right-3 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-stone-300 hover:text-amber-100 hover:bg-stone-800 active:scale-95 transition-all cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-2.5 mb-3 pr-10">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-600 to-amber-900 flex items-center justify-center border border-amber-500/40 shadow-inner shrink-0">
            <Users className="w-4 h-4 text-amber-200" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-serif font-bold text-amber-100">
              Друзі та суперники
            </h2>
            <p className="text-xs text-stone-400">
              Ваш нік: <strong className="text-amber-300">@{currentUser.nickname}</strong>
            </p>
          </div>
        </div>

        {/* Search / Add Friend Form */}
        <form onSubmit={handleSearch} className="mb-3">
          <div className="flex items-center gap-1.5">
            <div className="relative flex-1">
              <input
                type="text"
                value={searchNick}
                onChange={e => setSearchNick(e.target.value)}
                placeholder="Нікнейм друга..."
                className="w-full min-h-[44px] pl-9 pr-3 rounded-xl bg-stone-800/90 border border-stone-700 focus:border-amber-500 focus:outline-none text-stone-100 text-xs sm:text-sm placeholder:text-stone-500"
              />
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            </div>
            <button
              type="submit"
              disabled={searchLoading || !searchNick.trim()}
              className="min-h-[44px] px-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-stone-950 font-black text-xs sm:text-sm shadow-sm transition-all active:scale-95 disabled:opacity-50 flex items-center gap-1 shrink-0 cursor-pointer"
            >
              {searchLoading ? 'Пошук...' : 'Знайти'}
            </button>
          </div>
        </form>

        {/* Search Feedback */}
        {searchError && (
          <div className="mb-2.5 p-2.5 rounded-xl bg-red-950/70 border border-red-700/50 flex items-center gap-2 text-red-200 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
            <span>{searchError}</span>
          </div>
        )}

        {addSuccess && (
          <div className="mb-2.5 p-2.5 rounded-xl bg-emerald-950/70 border border-emerald-700/50 flex items-center gap-2 text-emerald-200 text-xs">
            <Check className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{addSuccess}</span>
          </div>
        )}

        {/* Search Result Card */}
        {searchResult && (
          <div className="mb-3 p-3 rounded-xl bg-stone-800/90 border border-amber-500/50 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-bold text-amber-200 truncate">
                {searchResult.displayName || searchResult.nickname}
                <span className="text-xs text-stone-400 ml-1.5">(@{searchResult.nickname})</span>
              </div>
              <div className="text-xs text-stone-300 flex items-center gap-1">
                <span>{searchResult.rating} ELO</span>
                <span className="text-amber-400">({getRankBadgeLabel(searchResult.rank)})</span>
              </div>
            </div>
            {currentUser.friends.includes(searchResult.uid) ? (
              <span className="text-xs text-emerald-300 font-semibold shrink-0">У друзях</span>
            ) : (
              <button
                type="button"
                onClick={() => handleAddFriend(searchResult)}
                className="min-h-[44px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer shrink-0"
              >
                <UserPlus className="w-4 h-4" />
                <span>Додати</span>
              </button>
            )}
          </div>
        )}

        {/* Friends List */}
        <div className="flex-1 overflow-y-auto space-y-2 pr-0.5">
          <div className="text-xs font-bold text-stone-400 uppercase tracking-wider mb-1">
            Список друзів ({friendsList.length})
          </div>

          {friendsLoading ? (
            <div className="py-6 text-center text-xs text-stone-400">Завантаження друзів...</div>
          ) : friendsList.length === 0 ? (
            <div className="py-8 text-center text-stone-400 flex flex-col items-center justify-center gap-2">
              <Users className="w-8 h-8 text-stone-600" />
              <p className="text-xs">У вас ще немає доданих друзів.</p>
              <p className="text-xs text-stone-500">
                Знайдіть друга за його нікнеймом вище і надішліть виклик!
              </p>
            </div>
          ) : (
            friendsList.map(friend => {
              const isConfirming = confirmDeleteUid === friend.uid;
              return (
                <div
                  key={friend.uid}
                  className="p-2.5 rounded-xl bg-stone-800/65 border border-stone-700/60 hover:border-amber-600/40 transition-all flex items-center justify-between gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                      <span className="text-xs sm:text-sm font-bold text-amber-100 truncate">
                        {friend.displayName || friend.nickname}
                      </span>
                    </div>
                    <div className="text-xs text-stone-400 flex items-center gap-1.5 mt-0.5">
                      <span className="flex items-center gap-0.5 text-amber-300">
                        <Trophy className="w-3 h-3 text-amber-400" />
                        {friend.rating}
                      </span>
                      <span>•</span>
                      <span className="text-stone-300">{getRankBadgeLabel(friend.rank)}</span>
                    </div>
                  </div>

                  {isConfirming ? (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleRemoveFriend(friend)}
                        className="min-h-[40px] px-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold active:scale-95 transition-all cursor-pointer"
                      >
                        Видалити
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteUid(null)}
                        className="min-h-[40px] px-2.5 rounded-lg bg-stone-700 hover:bg-stone-600 text-stone-200 text-xs font-medium active:scale-95 transition-all cursor-pointer"
                      >
                        Ні
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          soundManager.playButtonClick();
                          onOpenChat(friend);
                        }}
                        title="Написати повідомлення"
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg bg-stone-700/70 hover:bg-stone-600 text-stone-200 hover:text-white transition-colors active:scale-95 cursor-pointer"
                      >
                        <MessageSquare className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        disabled={invitingUid === friend.uid}
                        onClick={() => handleInviteClick(friend)}
                        title="Запросити в партію"
                        className="min-h-[40px] px-3 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-stone-950 font-black text-xs shadow-sm flex items-center gap-1.5 active:scale-95 transition-all disabled:opacity-50 cursor-pointer"
                      >
                        <Swords className="w-3.5 h-3.5" />
                        <span>{invitingUid === friend.uid ? '...' : 'У гру'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setConfirmDeleteUid(friend.uid)}
                        title="Видалити з друзів"
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg bg-red-950/60 hover:bg-red-800 text-red-300 hover:text-white border border-red-800/40 transition-colors active:scale-95 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
