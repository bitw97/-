import React, { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../firebase/config';
import {
  registerUserAccount,
  loginWithNicknameOrEmail,
  loginAsGuest,
  createUserProfile,
  getUserProfile,
  searchUserByNickname,
} from '../services/onlineService';
import { UserProfile } from '../types/online';
import { X, LogIn, UserPlus, AlertCircle, Sparkles, User, Mail, Zap } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthenticated: (profile: UserProfile) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onAuthenticated,
}) => {
  const [authType, setAuthType] = useState<'no_email' | 'email'>('no_email');
  const [isRegister, setIsRegister] = useState(false);
  const [loginName, setLoginName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const saveAndComplete = (profile: UserProfile) => {
    try {
      localStorage.setItem('nardi_user_profile', JSON.stringify(profile));
    } catch {
      // Ignored
    }
    onAuthenticated(profile);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await auth.signOut().catch(() => {});
      if (authType === 'no_email') {
        // --- 1. LOGIN & PASSWORD (NO EMAIL REQUIRED) ---
        const cleanLogin = loginName.trim().replace(/^@/, '').replace(/\s+/g, '_');
        if (!cleanLogin) {
          throw new Error('Будь ласка, вкажіть ваш логін (нікнейм).');
        }

        if (isRegister) {
          if (password.length < 4) {
            throw new Error('Пароль має містити щонайменше 4 символи.');
          }
          const profile = await registerUserAccount(cleanLogin, '', password, loginName.trim());
          saveAndComplete(profile);
        } else {
          const profile = await loginWithNicknameOrEmail(cleanLogin, password);
          saveAndComplete(profile);
        }
      } else {
        // --- 2. EMAIL + PASSWORD FLOW ---
        const cleanEmail = email.trim().toLowerCase();
        if (!cleanEmail || !cleanEmail.includes('@')) {
          throw new Error('Вкажіть дійсну адресу електронної пошти.');
        }

        if (isRegister) {
          const cleanNick = nickname.trim().replace(/^@/, '').replace(/\s+/g, '_');
          if (!cleanNick) {
            throw new Error('Будь ласка, оберіть нікнейм у грі.');
          }
          if (password.length < 4) {
            throw new Error('Пароль має містити щонайменше 4 символи.');
          }
          const profile = await registerUserAccount(cleanNick, cleanEmail, password, nickname.trim());
          saveAndComplete(profile);
        } else {
          const profile = await loginWithNicknameOrEmail(cleanEmail, password);
          saveAndComplete(profile);
        }
      }
    } catch (err: unknown) {
      console.error('Auth error:', err);
      let msg = 'Сталася помилка при авторизації.';
      if (err instanceof Error) {
        msg = err.message;
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleGuestLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      await auth.signOut().catch(() => {});
      const profile = await loginAsGuest(loginName.trim() || undefined);
      saveAndComplete(profile);
    } catch (err: unknown) {
      console.error('Guest login error:', err);
      setError('Не вдалося увійти як гість. Спробуйте ще раз.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await signInWithPopup(auth, googleProvider);
      const user = res.user;
      let profile = await getUserProfile(user.uid);
      if (!profile) {
        const baseNick = (user.displayName?.replace(/\s+/g, '_') || user.email?.split('@')[0] || `user_${user.uid.slice(0, 5)}`).toLowerCase();
        const existing = await searchUserByNickname(baseNick);
        const finalNick = existing ? `${baseNick}_${Math.floor(10 + Math.random() * 90)}` : baseNick;

        profile = await createUserProfile(
          user.uid,
          user.email || '',
          finalNick,
          user.displayName || finalNick
        );
      }
      saveAndComplete(profile);
    } catch (err: unknown) {
      console.error('Google sign-in error:', err);
      if (err instanceof Error && !err.message.includes('popup-closed-by-user')) {
        setError('Не вдалося відкрити вікно Google. Рекомендуємо увійти через Логін та Пароль без пошти.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/75 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-sm rounded-2xl bg-gradient-to-b from-stone-900 via-stone-900 to-stone-950 border border-amber-600/30 p-5 shadow-2xl relative text-amber-100 flex flex-col max-h-[95vh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 p-1 rounded-lg text-stone-400 hover:text-amber-100 hover:bg-stone-800/80 transition-colors"
          title="Закрити"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-2 mb-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-600 to-amber-900 flex items-center justify-center border border-amber-500/40 shadow-inner">
            <Sparkles className="w-5 h-5 text-amber-200" />
          </div>
          <div>
            <h2 className="text-lg font-serif font-bold text-amber-100">
              {isRegister ? 'Реєстрація' : 'Вхід у гру'}
            </h2>
            <p className="text-xs text-stone-400">
              Зберігайте рейтинг, перемагайте та грайте з друзями
            </p>
          </div>
        </div>

        {/* Tab selection: Без пошти (Логін) VS Через Email */}
        <div className="grid grid-cols-2 gap-1.5 p-1 bg-stone-800/80 rounded-xl mb-3 border border-stone-700/60">
          <button
            type="button"
            onClick={() => {
              setAuthType('no_email');
              setError(null);
            }}
            className={`py-1.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
              authType === 'no_email'
                ? 'bg-amber-600 text-white shadow'
                : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Без пошти (Логін)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthType('email');
              setError(null);
            }}
            className={`py-1.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
              authType === 'email'
                ? 'bg-amber-600 text-white shadow'
                : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Через Email</span>
          </button>
        </div>

        {/* Error message */}
        {error && (
          <div className="mb-3 p-2.5 rounded-xl bg-red-950/70 border border-red-700/50 flex items-start gap-2 text-red-200 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-2.5">
          {authType === 'no_email' ? (
            /* Mode 1: No Email (Just login & password) */
            <>
              <div>
                <label className="block text-[11px] font-medium text-stone-400 mb-1">
                  {isRegister ? 'Придумайте Логін (Нікнейм)' : 'Ваш Логін або Нікнейм'}
                </label>
                <input
                  type="text"
                  required
                  value={loginName}
                  onChange={e => setLoginName(e.target.value)}
                  placeholder="наприклад: козак_7 або shprot"
                  className="w-full px-3 py-2 rounded-xl bg-stone-800/80 border border-stone-700 focus:border-amber-500 focus:outline-none text-stone-100 text-xs sm:text-sm placeholder:text-stone-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-stone-400 mb-1">
                  Пароль
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 rounded-xl bg-stone-800/80 border border-stone-700 focus:border-amber-500 focus:outline-none text-stone-100 text-xs sm:text-sm placeholder:text-stone-500"
                />
              </div>
            </>
          ) : (
            /* Mode 2: Standard Email & Password */
            <>
              {isRegister && (
                <div>
                  <label className="block text-[11px] font-medium text-stone-400 mb-1">
                    Нікнейм у грі
                  </label>
                  <input
                    type="text"
                    required
                    value={nickname}
                    onChange={e => setNickname(e.target.value)}
                    placeholder="наприклад: козак_1"
                    className="w-full px-3 py-2 rounded-xl bg-stone-800/80 border border-stone-700 focus:border-amber-500 focus:outline-none text-stone-100 text-xs sm:text-sm placeholder:text-stone-500"
                  />
                </div>
              )}

              <div>
                <label className="block text-[11px] font-medium text-stone-400 mb-1">
                  Електронна пошта
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full px-3 py-2 rounded-xl bg-stone-800/80 border border-stone-700 focus:border-amber-500 focus:outline-none text-stone-100 text-xs sm:text-sm placeholder:text-stone-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-stone-400 mb-1">
                  Пароль
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 rounded-xl bg-stone-800/80 border border-stone-700 focus:border-amber-500 focus:outline-none text-stone-100 text-xs sm:text-sm placeholder:text-stone-500"
                />
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-amber-50 font-semibold text-xs sm:text-sm shadow-md transition-all active:scale-[0.98] flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            {isRegister ? (
              <>
                <UserPlus className="w-4 h-4" />
                <span>Зареєструватися</span>
              </>
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                <span>Увійти</span>
              </>
            )}
          </button>
        </form>

        {/* Toggle Register / Login */}
        <div className="mt-3 pt-2.5 border-t border-stone-800/80 text-center">
          <button
            type="button"
            onClick={() => {
              setIsRegister(!isRegister);
              setError(null);
            }}
            className="text-xs font-medium text-amber-400 hover:text-amber-300 transition-colors"
          >
            {isRegister
              ? 'Вже маєте обліковий запис? Увійти'
              : 'Не маєте акаунту? Створити новий'}
          </button>
        </div>

        {/* Separator */}
        <div className="flex items-center gap-2 my-3 text-stone-500 text-[11px]">
          <div className="flex-1 h-px bg-stone-700/60" />
          <span>або швидкий вхід</span>
          <div className="flex-1 h-px bg-stone-700/60" />
        </div>

        {/* Quick Guest login & Google */}
        <div className="space-y-2">
          <button
            onClick={handleGuestLogin}
            disabled={loading}
            type="button"
            className="w-full py-2 px-3 rounded-xl bg-stone-800/90 hover:bg-stone-700 border border-amber-600/30 flex items-center justify-center gap-2 font-medium text-xs text-amber-200 shadow-sm transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer"
          >
            <Zap className="w-4 h-4 text-amber-400" />
            <span>Грати як Гість (без пароля)</span>
          </button>

          <button
            onClick={handleGoogleSignIn}
            disabled={loading}
            type="button"
            className="w-full py-2 px-3 rounded-xl bg-stone-800/70 hover:bg-stone-700/80 border border-stone-700/60 flex items-center justify-center gap-2 font-medium text-xs text-stone-300 shadow-sm transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer"
          >
            <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span>Увійти через Google</span>
          </button>
        </div>
      </div>
    </div>
  );
};
