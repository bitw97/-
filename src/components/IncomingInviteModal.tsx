import React from 'react';
import { GameInvite } from '../types/online';
import { Swords, Check, X, ShieldAlert } from 'lucide-react';

interface IncomingInviteModalProps {
  invite: GameInvite | null;
  onAccept: (invite: GameInvite) => void;
  onDecline: (invite: GameInvite) => void;
}

export const IncomingInviteModal: React.FC<IncomingInviteModalProps> = ({
  invite,
  onAccept,
  onDecline,
}) => {
  if (!invite) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-sm rounded-2xl bg-gradient-to-b from-stone-900 via-stone-900 to-stone-950 border-2 border-amber-500/70 p-5 shadow-2xl relative text-amber-100 flex flex-col items-center text-center">
        {/* Animated swords icon */}
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-600 to-amber-900 flex items-center justify-center border border-amber-400/50 shadow-inner mb-3">
          <Swords className="w-7 h-7 text-amber-200 animate-pulse" />
        </div>

        <h3 className="text-base sm:text-lg font-serif font-bold text-amber-100 mb-1">
          Виклик на поєдинок!
        </h3>

        <p className="text-xs sm:text-sm text-stone-300 mb-3">
          Гравець <strong className="text-amber-300">{invite.fromName}</strong> ({invite.fromRating} ELO)
          запрошує вас зіграти в Довгі Нарди.
        </p>

        <div className="text-[11px] text-stone-400 bg-stone-800/80 px-3 py-1.5 rounded-lg border border-stone-700/60 mb-4 font-mono">
          Кімната: {invite.gameCode}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5 w-full">
          <button
            onClick={() => onDecline(invite)}
            className="flex-1 py-2 px-3 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-300 hover:text-white font-medium text-xs transition-all active:scale-95 flex items-center justify-center gap-1.5"
          >
            <X className="w-4 h-4" />
            <span>Відхилити</span>
          </button>

          <button
            onClick={() => onAccept(invite)}
            className="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white font-bold text-xs shadow-md transition-all active:scale-95 flex items-center justify-center gap-1.5"
          >
            <Check className="w-4 h-4" />
            <span>Прийняти</span>
          </button>
        </div>
      </div>
    </div>
  );
};
