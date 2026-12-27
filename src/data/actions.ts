import { rules } from '@/config/rules';
import { closeWeek, resolvePending } from './game';
import type { Game, GoalInput, Member } from './types';

// Every change to a squad happens through one of these functions. The server
// runs them inside a transaction; the on-device preview runs the same code.
// Each one checks who is acting and throws a plain-language error if the
// move isn't allowed.

export const newId = () => Math.random().toString(36).slice(2, 12);

// Six characters, no look-alikes (0/O, 1/I).
export function newInviteCode() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 6 }, () => abc[Math.floor(Math.random() * abc.length)]).join('');
}

const clean = (v: unknown, min: number, max: number, what: string) => {
  const t = String(v ?? '').trim();
  if (t.length < min || t.length > max) throw new Error(`${what} must be ${min} to ${max} characters`);
  return t;
};

const makeMember = (uid: string, name: unknown, emoji: unknown): Member => ({
  id: uid,
  name: clean(name, 1, 16, 'Your name'),
  emoji: clean(emoji, 1, 8, 'Emoji'),
  lives: rules.startingLives,
  status: 'alive',
  points: 0,
});

function need(game: Game, uid: string) {
  const m = game.members.find((x) => x.id === uid);
  if (!m) throw new Error('You are not in this squad');
  return m;
}

export function newGame(
  uid: string,
  p: { squadName: unknown; forfeit: unknown; name: unknown; emoji: unknown },
  squadId: string,
  inviteCode: string,
): Game {
  return {
    squad: {
      id: squadId,
      name: clean(p.squadName, 2, 28, 'Squad name'),
      forfeit: clean(p.forfeit, 4, 80, 'The forfeit'),
      inviteCode,
      captainId: uid,
      week: 1,
      finished: false,
      paid: false,
    },
    members: [makeMember(uid, p.name, p.emoji)],
    goals: [],
    checkins: [],
    votes: [],
    history: [],
  };
}

export function join(game: Game, uid: string, p: { name: unknown; emoji: unknown }) {
  if (game.members.some((m) => m.id === uid)) return;
  if (game.squad.finished) throw new Error('That season is over');
  const cap = game.squad.paid ? rules.paidSquadSize : rules.freeSquadSize;
  if (game.members.length >= cap) throw new Error('This squad is full');
  game.members.push(makeMember(uid, p.name, p.emoji));
}

export function publishGoal(game: Game, uid: string, p: GoalInput) {
  need(game, uid);
  if (game.goals.filter((g) => g.memberId === uid).length >= rules.maxGoals) {
    throw new Error(`You can make up to ${rules.maxGoals} promises`);
  }
  const times = String(p.times ?? '').trim();
  if (!/^[1-9]\d?$/.test(times)) throw new Error('Times a week must be a number');
  const witnessId = p.witnessId ?? null;
  if (witnessId && (witnessId === uid || !game.members.some((m) => m.id === witnessId))) {
    throw new Error('Pick a witness from your squad');
  }
  const goal = {
    id: newId(),
    memberId: uid,
    what: clean(p.what, 3, 90, 'Your promise'),
    times,
    why: clean(p.why, 3, 90, 'Your reason'),
    ifThen: String(p.ifThen ?? '').trim().slice(0, 90),
    witnessId,
    publishedAt: new Date().toISOString(),
    watchers: [] as string[],
  };
  game.goals.push(goal);
  return goal;
}

export function watchGoal(game: Game, uid: string, goalId: string) {
  need(game, uid);
  const g = game.goals.find((x) => x.id === goalId);
  if (g && g.memberId !== uid && !g.watchers.includes(uid)) g.watchers.push(uid);
}

export function postCheckin(game: Game, uid: string, p: { goalId: string; photoUri: string | null; note: unknown }) {
  need(game, uid);
  if (game.squad.finished) throw new Error('The season is over');
  const week = game.squad.week;
  if (!game.goals.some((g) => g.id === p.goalId && g.memberId === uid)) throw new Error('That is not your promise');
  const old = game.checkins.find((c) => c.goalId === p.goalId && c.week === week);
  if (old && old.result !== 'pending') throw new Error("This week's proof has already been judged");
  if (old) {
    game.votes = game.votes.filter((v) => v.checkinId !== old.id);
    game.checkins = game.checkins.filter((c) => c.id !== old.id);
  }
  const checkin = {
    id: newId(),
    goalId: p.goalId,
    memberId: uid,
    week,
    photoUri: p.photoUri ?? null,
    note: String(p.note ?? '').trim().slice(0, 120),
    result: 'pending' as const,
  };
  game.checkins.push(checkin);
  return checkin;
}

export function castVote(game: Game, uid: string, checkinId: string, value: unknown) {
  need(game, uid);
  if (value !== 'legit' && value !== 'nope') throw new Error('Vote legit or nope');
  const c = game.checkins.find((x) => x.id === checkinId);
  if (!c) throw new Error('No such proof in your squad');
  if (c.memberId === uid) throw new Error("You can't vote on your own proof");
  if (c.result !== 'pending') return;
  game.votes = game.votes.filter((v) => !(v.checkinId === checkinId && v.memberId === uid));
  game.votes.push({ checkinId, memberId: uid, value });
  resolvePending(game, false);
}

// Preview only: the weekly timer closes weeks in the released app.
export function endWeek(game: Game, uid: string) {
  need(game, uid);
  if (game.squad.captainId !== uid) throw new Error('Only the captain can end the week');
  if (game.squad.finished) throw new Error('The season is over');
  closeWeek(game);
}
