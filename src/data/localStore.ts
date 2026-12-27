import AsyncStorage from '@react-native-async-storage/async-storage';
import { copy } from '@/config/copy';
import { flags } from '@/config/flags';
import { rules } from '@/config/rules';
import * as act from './actions';
import { closeWeek, resolvePending } from './game';
import type { Db, Store } from './types';

// On-device store for the preview build. It runs the same game code as the
// server. With demoFriends on, three made-up squad mates post and vote so
// the whole game can be played on one phone.
const KEY = 'kept:v2';

const DEMO = [
  { name: 'Maya', emoji: '🦊', what: 'Run 5 km', times: '2', why: 'I signed up for a race in March', odds: 0.9 },
  { name: 'Dev', emoji: '🐻', what: 'Cook dinner at home', times: '4', why: 'takeout is eating my savings', odds: 0.7 },
  { name: 'Sam', emoji: '🦉', what: 'Read for 30 minutes', times: '5', why: 'I want my evenings back from my phone', odds: 0.5 },
];
const isDemo = (id: string) => id.startsWith('demo-');

async function save(db: Db): Promise<Db> {
  await AsyncStorage.setItem(KEY, JSON.stringify(db));
  return JSON.parse(JSON.stringify(db));
}
async function need(): Promise<Db> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) throw new Error('No squad yet');
  return JSON.parse(raw);
}

// Demo friends post their proof at the start of each week, with one vote
// already cast, so the player's vote decides.
function demoWeek(db: Db) {
  const demos = db.members.filter((m) => isDemo(m.id));
  for (const m of demos) {
    const odds = DEMO.find((d) => d.name === m.name)?.odds ?? 0.7;
    for (const g of db.goals.filter((x) => x.memberId === m.id)) {
      if (Math.random() > odds) continue;
      const c = act.postCheckin(db, m.id, { goalId: g.id, photoUri: null, note: 'Done for this week.' });
      const voter = demos.find((d) => d.id !== m.id);
      if (voter) db.votes.push({ checkinId: c.id, memberId: voter.id, value: 'legit' });
    }
  }
}

export const localStore: Store = {
  async load() {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  },

  async createSquad(input) {
    const meId = 'me-' + act.newId();
    const db: Db = { meId, ...act.newGame(meId, input, act.newId(), act.newInviteCode()) };
    if (flags.demoFriends) {
      DEMO.slice(0, rules.freeSquadSize - 1).forEach((d, i) => {
        const id = `demo-${i}`;
        act.join(db, id, d);
        act.publishGoal(db, id, { what: d.what, times: d.times, why: d.why, ifThen: '', witnessId: null });
      });
      demoWeek(db);
    }
    return save(db);
  },

  async joinSquad() {
    throw new Error(copy.join.needsServer);
  },

  async publishGoal(input) {
    const db = await need();
    const goal = act.publishGoal(db, db.meId, input);
    // Demo friends answer the publish notification straight away.
    goal.watchers = db.members.filter((m) => isDemo(m.id)).map((m) => m.id);
    return save(db);
  },

  async watchGoal(goalId) {
    const db = await need();
    act.watchGoal(db, db.meId, goalId);
    return save(db);
  },

  async postCheckin(input) {
    const db = await need();
    const c = act.postCheckin(db, db.meId, input);
    for (const m of db.members.filter((x) => isDemo(x.id))) {
      db.votes.push({ checkinId: c.id, memberId: m.id, value: 'legit' });
    }
    resolvePending(db, false);
    return save(db);
  },

  async vote(checkinId, value) {
    const db = await need();
    act.castVote(db, db.meId, checkinId, value);
    return save(db);
  },

  async closeWeek() {
    const db = await need();
    closeWeek(db);
    if (!db.squad.finished && flags.demoFriends) demoWeek(db);
    return save(db);
  },

  async reset() {
    await AsyncStorage.removeItem(KEY);
  },
};
