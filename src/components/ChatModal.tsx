import React, { useState, useEffect, useRef } from 'react';
import { UserProfile, DirectChatMessage } from '../types/online';
import {
  getChatId,
  sendChatMessage,
  listenToChatMessages,
} from '../services/onlineService';
import { getRankBadgeLabel } from '../utils/elo';
import { X, Send, MessageSquare } from 'lucide-react';

interface ChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile;
  friend: UserProfile;
}

export const ChatModal: React.FC<ChatModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  friend,
}) => {
  const [messages, setMessages] = useState<DirectChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const chatId = getChatId(currentUser.uid, friend.uid);

  useEffect(() => {
    if (!isOpen) return;

    const unsubscribe = listenToChatMessages(chatId, newMsgs => {
      setMessages(newMsgs);
    });

    return () => {
      unsubscribe();
    };
  }, [isOpen, chatId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (!isOpen) return null;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = inputText.trim();
    if (!text || sending) return;

    setSending(true);
    setInputText('');
    try {
      await sendChatMessage(
        chatId,
        currentUser.uid,
        currentUser.displayName || currentUser.nickname,
        text
      );
    } catch (err) {
      console.error('Failed to send message:', err);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/75 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-md h-[500px] max-h-[90vh] rounded-2xl bg-gradient-to-b from-stone-900 via-stone-900 to-stone-950 border border-amber-600/30 shadow-2xl relative text-amber-100 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 bg-stone-900/90 border-b border-amber-900/40 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-600 to-amber-900 flex items-center justify-center text-amber-100 font-bold text-xs border border-amber-500/40">
              {friend.displayName?.[0]?.toUpperCase() || friend.nickname[0]?.toUpperCase()}
            </div>
            <div>
              <div className="text-xs sm:text-sm font-bold text-amber-100">
                {friend.displayName || friend.nickname}
              </div>
              <div className="text-[10px] text-stone-400 flex items-center gap-1">
                <span>{friend.rating} ELO</span>
                <span>•</span>
                <span className="text-amber-400">{getRankBadgeLabel(friend.rank)}</span>
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-400 hover:text-amber-100 hover:bg-stone-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Message Area */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-stone-500 text-xs">
              <MessageSquare className="w-8 h-8 mb-1.5 text-stone-600" />
              <span>Поки що немає повідомлень.</span>
              <span className="text-[11px] text-stone-600">Напишіть щось приємне другу!</span>
            </div>
          ) : (
            messages.map(msg => {
              const isMe = msg.senderId === currentUser.uid;
              const timeStr = new Date(msg.createdAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              });

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[78%] px-3 py-2 rounded-2xl text-xs ${
                      isMe
                        ? 'bg-amber-700 text-amber-50 rounded-br-xs'
                        : 'bg-stone-800 border border-stone-700/60 text-stone-100 rounded-bl-xs'
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                    <div
                      className={`text-[9px] mt-1 text-right ${
                        isMe ? 'text-amber-200/70' : 'text-stone-400'
                      }`}
                    >
                      {timeStr}
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <form
          onSubmit={handleSend}
          className="p-2.5 bg-stone-900 border-t border-stone-800 flex items-center gap-2 shrink-0"
        >
          <input
            type="text"
            value={inputText}
            onChange={e => setInputText(e.target.value)}
            placeholder="Введіть повідомлення..."
            className="flex-1 px-3 py-2 rounded-xl bg-stone-800 border border-stone-700 focus:border-amber-500 focus:outline-none text-xs text-stone-100 placeholder:text-stone-500"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || sending}
            className="p-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white disabled:opacity-50 transition-all active:scale-95 shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
