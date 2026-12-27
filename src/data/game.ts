import { copy } from '@/config/copy';
import { rules } from '@/config/rules';
import type { Checkin, Game, Vote, WeekResult } from './types';

const pick = <T,>(xs: T[]): T | undefined => xs[Math.floor(Math.random() * xs.length)];

// Majority of the squad (everyone but the author). A tie goes to the witness.
export function tally(c: Checkin, db: Game, final: boolean): Checkin['result'] {
  const votes = db.votes.filter((v) => v.checkinId === c.id);
  const voters = db.members.length - 1;
  const legit = votes.filter((v) => v.value === 'legit').length;
  const nope = votes.length - legit;
  if (legit > voters / 2) return 'legit';
  if (nope > voters / 2) return 'nope';
  if (!final && votes.length < voters) return 'pending';
  if (legit !== nope) return legit > nope ? 'legit' : 'nope';
  const goal = db.goals.find((g) => g.id === c.goalId);
  const witness = votes.find((v: Vote) => v.memberId === goal?.witnessId);
  return witness ? witness.value : 'legit';
}

export function resolvePending(db: Game, final: boolean) {
  for (const c of db.checkins) {
    if (c.result === 'pending' && c.week === db.squad.week) c.result = tally(c, db, final);
  }
}

// Closes the current week: settles votes, takes lives, applies comebacks.
// On the server this same function runs on a timer.
export function closeWeek(db: Game): WeekResult {
  const week = db.squad.week;
  resolvePending(db, true);
  const rows: WeekResult['rows'] = [];
  for (const m of db.members) {
    const goals = db.goals.filter((g) => g.memberId === m.id);
    const kept =
      goals.length > 0 &&
      goals.every((g) => db.checkins.some((c) => c.goalId === g.id && c.week === week && c.result === 'legit'));
    let lifeLost = false;
    let cameBack = false;
    if (m.status === 'alive') {
      if (kept) m.points += rules.pointsPerKeptGoal * goals.length;
      else {
        m.lives -= 1;
        lifeLost = true;
        if (m.lives <= 0) m.status = 'out';
      }
    } else if (kept) {
      m.status = 'alive';
      m.lives = rules.comebackLives;
      cameBack = true;
    }
    rows.push({ memberId: m.id, kept, lifeLost, cameBack });
  }
  const name = (id?: string) => db.members.find((m) => m.id === id)?.name ?? '';
  const missed = pick(rows.filter((r) => !r.kept));
  const hit = pick(rows.filter((r) => r.kept));
  const result: WeekResult = {
    week,
    rows,
    roast: missed ? pick(copy.roasts)!(name(missed.memberId)) : null,
    toast: hit ? pick(copy.toasts)!(name(hit.memberId)) : null,
  };
  db.history.push(result);
  if (week >= rules.seasonWeeks) db.squad.finished = true;
  else db.squad.week = week + 1;
  return result;
}

// Leaderboard order: alive first, then points, then lives.
export function ranked(db: Game) {
  return [...db.members].sort(
    (a, b) =>
      Number(b.status === 'alive') - Number(a.status === 'alive') || b.points - a.points || b.lives - a.lives,
  );
}
