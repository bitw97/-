import {
  doc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  arrayUnion,
  arrayRemove,
  serverTimestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase/config';
import { UserProfile, OnlineRoom, GameInvite, DirectChatMessage } from '../types/online';
import { getRankFromRating, calculateEloDelta } from '../utils/elo';
import { getInitialBoard } from '../utils/rules';
import { PlayerColor, WinType } from '../types/nardi';

const STALE_ROOM_MS = 25 * 60 * 1000;
const STALE_INVITE_MS = 15 * 60 * 1000;

export async function hashPassword(password: string): Promise<string> {
  const enc = new TextEncoder();
  const data = enc.encode(password + '_nardi_zon_salt_2026');
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

// 1. User Profiles
export async function createUserProfile(
  uid: string,
  email: string,
  nickname: string,
  displayName?: string,
  passwordHash?: string
): Promise<UserProfile> {
  const path = `users/${uid}`;
  const profile: UserProfile = {
    uid,
    email,
    displayName: displayName || nickname,
    nickname: nickname.trim().toLowerCase(),
    rating: 1200,
    rank: 'Новачок',
    wins: 0,
    losses: 0,
    marsWins: 0,
    friends: [],
    ...(passwordHash ? { passwordHash } : {}),
    isOnline: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  try {
    await setDoc(doc(db, 'users', uid), profile);
    return profile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function searchUserByNickname(nickname: string): Promise<UserProfile | null> {
  const cleanNick = nickname.trim().toLowerCase();
  try {
    const q = query(collection(db, 'users'), where('nickname', '==', cleanNick), limit(1));
    const snap = await getDocs(q);
    if (!snap.empty) {
      return snap.docs[0].data() as UserProfile;
    }
    return null;
  } catch (error) {
    console.warn('searchUserByNickname note:', error);
    return null;
  }
}

export async function searchUserByEmail(email: string): Promise<UserProfile | null> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) return null;
  try {
    const q = query(collection(db, 'users'), where('email', '==', cleanEmail), limit(1));
    const snap = await getDocs(q);
    if (!snap.empty) {
      return snap.docs[0].data() as UserProfile;
    }
    return null;
  } catch (error) {
    console.warn('searchUserByEmail note:', error);
    return null;
  }
}

export async function registerUserAccount(
  loginOrNick: string,
  email: string,
  password: string,
  displayName?: string
): Promise<UserProfile> {
  const cleanNick = loginOrNick.trim().replace(/^@/, '').replace(/\s+/g, '_').toLowerCase();
  const cleanEmail = email.trim().toLowerCase();

  if (!cleanNick || cleanNick.length < 2) {
    throw new Error('Логін (нікнейм) має містити щонайменше 2 символи');
  }
  if (cleanNick.length > 25) {
    throw new Error('Логін не може перевищувати 25 символів');
  }
  if (!/^[\p{L}\p{N}_-]+$/u.test(cleanNick)) {
    throw new Error('Логін може містити літери, цифри, дефіс та знак підкреслення _');
  }
  if (!password || password.length < 4) {
    throw new Error('Пароль має містити щонайменше 4 символи');
  }

  // Check unique nickname
  const existingNick = await searchUserByNickname(cleanNick);
  if (existingNick) {
    throw new Error('Цей нікнейм вже зайнятий іншим гравцем. Оберіть інший.');
  }

  // Check unique email if given
  if (cleanEmail) {
    const existingEmail = await searchUserByEmail(cleanEmail);
    if (existingEmail) {
      throw new Error('Ця електронна пошта вже зареєстрована. Спробуйте увійти.');
    }
  }

  const pwdHash = await hashPassword(password);
  const uid = 'usr_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);

  const profile = await createUserProfile(
    uid,
    cleanEmail,
    cleanNick,
    displayName || loginOrNick.trim(),
    pwdHash
  );

  return profile;
}

export async function loginWithNicknameOrEmail(
  identifier: string,
  password: string
): Promise<UserProfile> {
  const cleanId = identifier.trim().toLowerCase();
  if (!cleanId) {
    throw new Error('Введіть логін або електронну пошту');
  }
  if (!password) {
    throw new Error('Введіть пароль');
  }

  let user: UserProfile | null = null;
  if (cleanId.includes('@')) {
    user = await searchUserByEmail(cleanId);
  }
  if (!user) {
    user = await searchUserByNickname(cleanId.replace(/^@/, ''));
  }

  if (!user) {
    throw new Error('Користувача не знайдено. Якщо ви новачок, перейдіть до «Реєстрації».');
  }

  const pwdHash = await hashPassword(password);
  if (user.passwordHash && user.passwordHash !== pwdHash) {
    throw new Error('Невірний пароль. Спробуйте ще раз.');
  }

  // If user had no passwordHash (e.g. legacy user), update it now
  if (!user.passwordHash) {
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        passwordHash: pwdHash,
        updatedAt: new Date().toISOString(),
      });
      user.passwordHash = pwdHash;
    } catch {
      // Ignored
    }
  }

  return user;
}

export async function loginAsGuest(guestName?: string): Promise<UserProfile> {
  const randomNum = Math.floor(100 + Math.random() * 900);
  const cleanNick = guestName?.trim().toLowerCase() || `гість_${randomNum}`;
  const uid = 'guest_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);

  const profile = await createUserProfile(
    uid,
    '',
    cleanNick,
    guestName?.trim() || `Гість #${randomNum}`
  );

  return profile;
}

export async function addFriend(myUid: string, friendUid: string): Promise<void> {
  const myPath = `users/${myUid}`;
  const friendPath = `users/${friendUid}`;
  try {
    // Add to my friends
    await updateDoc(doc(db, 'users', myUid), {
      friends: arrayUnion(friendUid),
    });
    // Add to friend's friends (reciprocal)
    await updateDoc(doc(db, 'users', friendUid), {
      friends: arrayUnion(myUid),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, myPath);
  }
}

export async function removeFriend(myUid: string, friendUid: string): Promise<void> {
  const myPath = `users/${myUid}`;
  const friendPath = `users/${friendUid}`;
  try {
    // Remove from my friends
    await updateDoc(doc(db, 'users', myUid), {
      friends: arrayRemove(friendUid),
    });
    // Remove from friend's friends
    await updateDoc(doc(db, 'users', friendUid), {
      friends: arrayRemove(myUid),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, myPath);
  }
}

export async function getFriendsProfiles(friendUids: string[]): Promise<UserProfile[]> {
  if (friendUids.length === 0) return [];
  const profiles: UserProfile[] = [];

  for (const fUid of friendUids.slice(0, 20)) {
    try {
      const snap = await getDoc(doc(db, 'users', fUid));
      if (snap.exists()) {
        profiles.push(snap.data() as UserProfile);
      }
    } catch {
      // Ignored
    }
  }

  return profiles;
}

// 2. Game Rooms
export async function createGameRoom(
  user: UserProfile,
  isRanked: boolean = true
): Promise<OnlineRoom> {
  const path = 'games';
  const code = 'NRD-' + Math.floor(100 + Math.random() * 900); // e.g. NRD-732
  const roomRef = doc(collection(db, 'games'));

  const room: OnlineRoom = {
    id: roomRef.id,
    code,
    hostId: user.uid,
    guestId: null,
    hostName: user.displayName || user.nickname,
    guestName: null,
    hostRating: user.rating,
    guestRating: null,
    status: 'waiting',
    isRanked,
    board: getInitialBoard(),
    turn: 'white', // host is White
    dice: [],
    remainingDice: [],
    offCount: { white: 0, black: 0 },
    phase: 'rolling',
    winner: null,
    winType: null,
    eloDelta: null,
    headMovesCount: 0,
    whiteFirstTurn: true,
    blackFirstTurn: true,
    updatedAt: Date.now(),
  };

  try {
    await setDoc(roomRef, room);
    return room;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function joinGameRoomByCode(
  code: string,
  user: UserProfile
): Promise<OnlineRoom> {
  const path = 'games';
  const cleanCode = code.trim().toUpperCase();

  try {
    const q = query(
      collection(db, 'games'),
      where('code', '==', cleanCode),
      limit(5)
    );
    const snap = await getDocs(q);

    const activeDoc = snap.docs.find(d => {
      const r = d.data() as OnlineRoom;
      return (
        r.status === 'waiting' ||
        (r.status === 'playing' && (r.hostId === user.uid || r.guestId === user.uid))
      );
    });

    if (!activeDoc) {
      throw new Error('Кімнату не знайдено або гра вже завершена.');
    }

    const room = activeDoc.data() as OnlineRoom;

    if (room.hostId === user.uid || room.guestId === user.uid) {
      return room;
    }

    if (room.guestId || room.status !== 'waiting') {
      throw new Error('Кімната вже заповнена іншим гравцем.');
    }

    // Join room as guest (Black)
    await updateDoc(activeDoc.ref, {
      guestId: user.uid,
      guestName: user.displayName || user.nickname,
      guestRating: user.rating,
      status: 'playing',
      updatedAt: Date.now(),
    });

    return {
      ...room,
      guestId: user.uid,
      guestName: user.displayName || user.nickname,
      guestRating: user.rating,
      status: 'playing',
    };
  } catch (error) {
    if (error instanceof Error && (error.message.includes('Кімнату') || error.message.includes('Кімната'))) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function quickRandomMatch(
  user: UserProfile,
  isRanked: boolean = true
): Promise<OnlineRoom> {
  try {
    const q = query(
      collection(db, 'games'),
      where('status', '==', 'waiting'),
      limit(15)
    );
    const snap = await getDocs(q);
    const now = Date.now();

    for (const docSnap of snap.docs) {
      const room = docSnap.data() as OnlineRoom;
      const isFresh = now - (room.updatedAt || 0) < STALE_ROOM_MS;
      if (room.hostId !== user.uid && !room.guestId && isFresh) {
        await updateDoc(docSnap.ref, {
          guestId: user.uid,
          guestName: user.displayName || user.nickname,
          guestRating: user.rating,
          status: 'playing',
          updatedAt: now,
        });
        return {
          ...room,
          guestId: user.uid,
          guestName: user.displayName || user.nickname,
          guestRating: user.rating,
          status: 'playing',
        };
      }
    }

    return await createGameRoom(user, isRanked);
  } catch (error) {
    console.warn('quickRandomMatch error, fallback:', error);
    return await createGameRoom(user, isRanked);
  }
}

export async function leaveOrAbandonRoom(roomId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'games', roomId), {
      status: 'abandoned',
      updatedAt: Date.now(),
    });
  } catch {
    // Non-blocking cleanup
  }
}

export function listenToRoom(
  roomId: string,
  onUpdate: (room: OnlineRoom) => void
): () => void {
  const path = `games/${roomId}`;
  return onSnapshot(
    doc(db, 'games', roomId),
    snap => {
      if (snap.exists()) {
        onUpdate(snap.data() as OnlineRoom);
      }
    },
    err => {
      handleFirestoreError(err, OperationType.GET, path);
    }
  );
}

export async function updateRoomState(
  roomId: string,
  updates: Partial<OnlineRoom>
): Promise<void> {
  const path = `games/${roomId}`;
  try {
    await updateDoc(doc(db, 'games', roomId), {
      ...updates,
      updatedAt: Date.now(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateLiveDrag(
  roomId: string,
  drag: { player: PlayerColor; fromPoint: number | null } | null
): Promise<void> {
  const path = `games/${roomId}`;
  try {
    await updateDoc(doc(db, 'games', roomId), {
      liveDrag: drag,
      updatedAt: Date.now(),
    });
  } catch {
    // Non-blocking real-time transient update
  }
}

export async function finishOnlineGame(
  room: OnlineRoom,
  winner: PlayerColor,
  winType: WinType
): Promise<{ white: number; black: number }> {
  const path = `games/${room.id}`;

  // Guard against double-updating ELO if room is already marked finished
  try {
    const existingSnap = await getDoc(doc(db, 'games', room.id));
    if (existingSnap.exists()) {
      const existingData = existingSnap.data() as OnlineRoom;
      if (existingData.status === 'finished') {
        return existingData.eloDelta || { white: 0, black: 0 };
      }
    }
  } catch {
    // Continue if check fails
  }

  const isWhiteWinner = winner === 'white';
  const winnerRating = isWhiteWinner ? room.hostRating : (room.guestRating || 1200);
  const loserRating = isWhiteWinner ? (room.guestRating || 1200) : room.hostRating;

  let eloDelta = { white: 0, black: 0 };

  if (room.isRanked && room.guestId) {
    const calc = calculateEloDelta(winnerRating, loserRating, winType);
    if (isWhiteWinner) {
      eloDelta = { white: calc.winnerGain, black: -calc.loserLoss };
    } else {
      eloDelta = { white: -calc.loserLoss, black: calc.winnerGain };
    }

    // Update Host Profile in DB
    try {
      const hostSnap = await getDoc(doc(db, 'users', room.hostId));
      if (hostSnap.exists()) {
        const hData = hostSnap.data() as UserProfile;
        const newRating = Math.max(800, hData.rating + eloDelta.white);
        await updateDoc(doc(db, 'users', room.hostId), {
          rating: newRating,
          rank: getRankFromRating(newRating),
          wins: isWhiteWinner ? hData.wins + 1 : hData.wins,
          losses: !isWhiteWinner ? hData.losses + 1 : hData.losses,
          marsWins: isWhiteWinner && winType !== 'oin' ? hData.marsWins + 1 : hData.marsWins,
        });
      }
    } catch {
      // Ignored
    }

    // Update Guest Profile in DB
    try {
      const guestSnap = await getDoc(doc(db, 'users', room.guestId));
      if (guestSnap.exists()) {
        const gData = guestSnap.data() as UserProfile;
        const newRating = Math.max(800, gData.rating + eloDelta.black);
        await updateDoc(doc(db, 'users', room.guestId), {
          rating: newRating,
          rank: getRankFromRating(newRating),
          wins: !isWhiteWinner ? gData.wins + 1 : gData.wins,
          losses: isWhiteWinner ? gData.losses + 1 : gData.losses,
          marsWins: !isWhiteWinner && winType !== 'oin' ? gData.marsWins + 1 : gData.marsWins,
        });
      }
    } catch {
      // Ignored
    }
  }

  try {
    await updateDoc(doc(db, 'games', room.id), {
      status: 'finished',
      winner,
      winType,
      eloDelta,
      updatedAt: Date.now(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  return eloDelta;
}

// 3. Friend Match Invites
export async function sendGameInvite(
  fromUser: UserProfile,
  toUser: UserProfile,
  gameId: string,
  gameCode: string
): Promise<string> {
  const path = 'invites';
  const inviteRef = doc(collection(db, 'invites'));
  const invite: GameInvite = {
    id: inviteRef.id,
    fromUid: fromUser.uid,
    toUid: toUser.uid,
    fromName: fromUser.displayName || fromUser.nickname,
    toName: toUser.displayName || toUser.nickname,
    fromRating: fromUser.rating,
    gameId,
    gameCode,
    status: 'pending',
    createdAt: Date.now(),
  };

  try {
    await setDoc(inviteRef, invite);
    return inviteRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function listenToIncomingInvites(
  myUid: string,
  onInvite: (invite: GameInvite | null) => void
): () => void {
  const path = 'invites';
  const q = query(
    collection(db, 'invites'),
    where('toUid', '==', myUid),
    where('status', '==', 'pending'),
    limit(10)
  );

  return onSnapshot(
    q,
    snap => {
      const now = Date.now();
      const freshInvites = snap.docs
        .map(d => d.data() as GameInvite)
        .filter(inv => now - (inv.createdAt || 0) < STALE_INVITE_MS)
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

      onInvite(freshInvites.length > 0 ? freshInvites[0] : null);
    },
    err => {
      handleFirestoreError(err, OperationType.GET, path);
    }
  );
}

export async function respondToInvite(
  inviteId: string,
  accepted: boolean
): Promise<void> {
  const path = `invites/${inviteId}`;
  try {
    await updateDoc(doc(db, 'invites', inviteId), {
      status: accepted ? 'accepted' : 'declined',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// 4. Direct Chat Between Friends
export function getChatId(uid1: string, uid2: string): string {
  return [uid1, uid2].sort().join('_');
}

export async function sendChatMessage(
  chatId: string,
  senderId: string,
  senderName: string,
  text: string
): Promise<void> {
  const path = `chats/${chatId}/messages`;
  const msgRef = doc(collection(db, 'chats', chatId, 'messages'));
  const msg: DirectChatMessage = {
    id: msgRef.id,
    senderId,
    senderName,
    text: text.trim(),
    createdAt: Date.now(),
  };

  try {
    await setDoc(msgRef, msg);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function listenToChatMessages(
  chatId: string,
  onMessages: (msgs: DirectChatMessage[]) => void
): () => void {
  const path = `chats/${chatId}/messages`;
  const q = query(
    collection(db, 'chats', chatId, 'messages'),
    orderBy('createdAt', 'asc'),
    limit(50)
  );

  return onSnapshot(
    q,
    snap => {
      const msgs = snap.docs.map(d => d.data() as DirectChatMessage);
      onMessages(msgs);
    },
    err => {
      handleFirestoreError(err, OperationType.GET, path);
    }
  );
}

// 5. Global Leaderboard
export async function getLeaderboard(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const q = query(collection(db, 'users'), orderBy('rating', 'desc'), limit(15));
    const snap = await getDocs(q);
    return snap.docs.map(d => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}
