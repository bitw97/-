import React, { useState } from 'react';
import { soundManager } from '../utils/audio';
import carvedNardiWood from '../assets/images/carved_nardi_wood_1793715846130.jpg';

interface Board3DUnfoldProps {
  children: React.ReactNode;
  isOpen: boolean;
  onToggleOpen: () => void;
}

export const Board3DUnfold: React.FC<Board3DUnfoldProps> = ({
  children,
  isOpen,
  onToggleOpen,
}) => {
  const [isAnimating, setIsAnimating] = useState(false);

  const handleOpenClick = () => {
    soundManager.playMetalCellDoor();
    soundManager.triggerHaptic('medium');
    setIsAnimating(true);
    onToggleOpen();
    setTimeout(() => {
      soundManager.playTableKnock();
      setIsAnimating(false);
    }, 1100);
  };

  if (!isOpen) {
    return (
      <div className="w-full max-w-4xl mx-auto flex flex-col items-center justify-center p-4 sm:p-8 select-none">
        {/* 3D Closed Box Perspective Container */}
        <div
          className="relative w-full max-w-lg aspect-[1.4/1] rounded-2xl shadow-2xl cursor-pointer group transition-transform duration-500 hover:scale-[1.02]"
          style={{
            perspective: '1200px',
            transformStyle: 'preserve-3d',
          }}
          onClick={handleOpenClick}
        >
          {/* Closed Wooden Case Exterior */}
          <div
            className="w-full h-full rounded-2xl border-4 border-amber-950/90 shadow-[0_30px_60px_rgba(0,0,0,0.9),inset_0_2px_4px_rgba(255,200,120,0.3)] relative overflow-hidden flex flex-col justify-between p-6"
            style={{
              background: `linear-gradient(135deg, rgba(80,30,10,0.85) 0%, rgba(30,12,4,0.95) 100%), url(${carvedNardiWood}) center/cover no-repeat`,
            }}
          >
            {/* Mirror Lacquer Sheen on Case Exterior */}
            <div
              className="absolute inset-0 pointer-events-none opacity-40 group-hover:opacity-60 transition-opacity"
              style={{
                background:
                  'linear-gradient(115deg, rgba(255,255,255,0.25) 0%, rgba(255,255,255,0.02) 35%, transparent 50%, rgba(255,255,255,0.1) 80%, transparent 100%)',
              }}
            />

            {/* Antique Brass Corner Plates */}
            <div className="absolute top-2 left-2 w-10 h-10 border-t-2 border-l-2 border-amber-400/80 rounded-tl-lg pointer-events-none" />
            <div className="absolute top-2 right-2 w-10 h-10 border-t-2 border-r-2 border-amber-400/80 rounded-tr-lg pointer-events-none" />
            <div className="absolute bottom-2 left-2 w-10 h-10 border-b-2 border-l-2 border-amber-400/80 rounded-bl-lg pointer-events-none" />
            <div className="absolute bottom-2 right-2 w-10 h-10 border-b-2 border-r-2 border-amber-400/80 rounded-br-lg pointer-events-none" />

            {/* Central Vertical Wooden Seam with Brass Hinges & Lock Clasp */}
            <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-8 bg-gradient-to-r from-amber-950 via-stone-900 to-amber-950 border-x border-amber-900/60 shadow-inner flex flex-col items-center justify-between py-4">
              {/* Top Hinge */}
              <div className="w-4 h-8 rounded-sm bg-gradient-to-b from-amber-600 via-amber-400 to-amber-700 border border-amber-900 shadow flex flex-col items-center justify-around py-1">
                <div className="w-1.5 h-1.5 rounded-full bg-amber-950" />
                <div className="w-1.5 h-1.5 rounded-full bg-amber-950" />
              </div>

              {/* Ornate Brass Clasp with Keyhole */}
              <div className="w-6 h-12 rounded bg-gradient-to-b from-amber-600 via-yellow-400 to-amber-700 border-2 border-amber-950 shadow-xl flex flex-col items-center justify-center gap-1 group-hover:scale-110 transition-transform">
                <div className="w-2 h-2 rounded-full bg-stone-950 shadow-inner" />
                <div className="w-1 h-4 rounded-sm bg-stone-950 shadow-inner" />
              </div>

              {/* Bottom Hinge */}
              <div className="w-4 h-8 rounded-sm bg-gradient-to-b from-amber-600 via-amber-400 to-amber-700 border border-amber-900 shadow flex flex-col items-center justify-around py-1">
                <div className="w-1.5 h-1.5 rounded-full bg-amber-950" />
                <div className="w-1.5 h-1.5 rounded-full bg-amber-950" />
              </div>
            </div>

            {/* Master Artisanal Inscription on Box Lid */}
            <div className="relative z-10 flex flex-col items-center justify-center h-full text-center">
              <div className="w-16 h-16 rounded-full bg-amber-950/80 border-2 border-amber-500/60 flex items-center justify-center shadow-lg mb-3">
                <span className="text-3xl filter drop-shadow">🎲</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-serif font-black tracking-widest text-amber-200 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                КІСТЯНІ КОСТЯШКИ
              </h2>
              <p className="text-xs sm:text-sm font-serif italic text-amber-400/90 tracking-wide mt-1 drop-shadow">
                Автентичні зонські довгі нарди
              </p>
            </div>

            {/* Action Bar */}
            <div className="relative z-10 flex justify-center">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenClick();
                }}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-600 via-yellow-500 to-amber-600 hover:from-amber-500 hover:to-amber-500 text-stone-950 font-black text-sm uppercase tracking-wider shadow-2xl border border-yellow-200/60 flex items-center gap-2 transform active:scale-95 transition-all"
              >
                <span>🔓</span>
                <span>ВІДКРИТИ ДОШКУ (3D)</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`w-full transition-all duration-1000 ${
        isAnimating
          ? 'animate-in fade-in zoom-in-95 duration-1000'
          : ''
      }`}
      style={{
        perspective: '1200px',
      }}
    >
      {children}
    </div>
  );
};
