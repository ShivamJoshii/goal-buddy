// Plays a three-person season against the local Firebase emulators and checks
// the outcome. Run: npx firebase emulators:exec --project demo-kept "node scripts/emulator-test.mjs"
import assert from 'node:assert/strict';
import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, signInAnonymously } from 'firebase/auth';
import { connectFirestoreEmulator, doc, getDoc, getFirestore, setDoc } from 'firebase/firestore';
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions';

async function player(name) {
  const app = initializeApp({ projectId: 'demo-kept', apiKey: 'fake' }, name);
  const auth = getAuth(app); connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  const fs = getFirestore(app); connectFirestoreEmulator(fs, '127.0.0.1', 8080);
  const fn = getFunctions(app); connectFunctionsEmulator(fn, '127.0.0.1', 5001);
  const uid = (await signInAnonymously(auth)).user.uid;
  const act = async (action, p = {}) => (await httpsCallable(fn, 'act')({ action, ...p })).data;
  return { name, uid, fs, act };
}
const refused = async (label, fn) => {
  try { await fn(); } catch (e) { console.log(`  refused (${label}): ${e.message}`); return; }
  assert.fail(`${label} should have been refused`);
};
const by = (g, uid) => g.members.find((m) => m.id === uid);

const [a, b, c, d, e, f] = await Promise.all(['A', 'B', 'C', 'D', 'E', 'F'].map(player));

let g = await a.act('create', { squadName: 'Gym Rats', forfeit: 'Buy everyone dinner', name: 'Shiv', emoji: '🦁' });
const code = g.squad.inviteCode, squadId = g.squad.id;
g = await b.act('join', { code, name: 'Maya', emoji: '🦊' });
g = await c.act('join', { code: code.toLowerCase(), name: 'Dev', emoji: '🐻' });
assert.equal(g.members.length, 3);
console.log('squad of 3 formed, code', code);

g = await a.act('publishGoal', { what: 'Go to the gym', times: '3', why: 'keep up with my kids', ifThen: 'Saturday', witnessId: b.uid });
const ga = g.goals.at(-1).id;
g = await b.act('publishGoal', { what: 'Run 5 km', times: '2', why: 'race in March', ifThen: '', witnessId: null });
const gb = g.goals.at(-1).id;
g = await c.act('publishGoal', { what: 'Cook dinner', times: '4', why: 'save money', ifThen: '', witnessId: null });
const gc = g.goals.at(-1).id;
g = await b.act('watchGoal', { goalId: ga });
assert.deepEqual(g.goals.find((x) => x.id === ga).watchers, [b.uid]);

// Week 1: A posts; one vote isn't a majority of two voters, two is.
g = await a.act('postCheckin', { goalId: ga, photoUri: null, note: 'did it' });
const ca = g.checkins.at(-1).id;
g = await b.act('vote', { checkinId: ca, value: 'legit' });
assert.equal(g.checkins.find((x) => x.id === ca).result, 'pending');
g = await c.act('vote', { checkinId: ca, value: 'legit' });
assert.equal(g.checkins.find((x) => x.id === ca).result, 'legit');
// B posts; one legit and one nope is a tie with no witness, which passes.
g = await b.act('postCheckin', { goalId: gb, photoUri: null, note: 'ran' });
const cb = g.checkins.at(-1).id;
await a.act('vote', { checkinId: cb, value: 'legit' });
g = await c.act('vote', { checkinId: cb, value: 'nope' });
assert.equal(g.checkins.find((x) => x.id === cb).result, 'legit');
console.log('voting works');

// Things that must be refused.
await refused('voting on your own proof', () => b.act('vote', { checkinId: cb, value: 'legit' }));
await refused('non-captain ending the week', () => b.act('endWeek'));
await refused('posting proof for someone else', () => b.act('postCheckin', { goalId: ga, photoUri: null, note: 'x' }));
await refused('outsider reading the squad', () => getDoc(doc(d.fs, 'squads', squadId)));
await refused('member writing the squad directly', () => setDoc(doc(a.fs, 'squads', squadId), { hacked: true }, { merge: true }));
await refused('acting with no squad', () => d.act('publishGoal', { what: 'abc', times: '1', why: 'abc' }));
await refused('a bad invite code', () => d.act('join', { code: 'NOPE00', name: 'D', emoji: 'x' }));
assert.equal((await getDoc(doc(a.fs, 'squads', squadId))).data().squad.name, 'Gym Rats');
console.log('member can read own squad; safety checks hold');

// Close week 1: A and B kept (+10), C missed (one life gone).
g = await a.act('endWeek');
assert.deepEqual([a, b, c].map((p) => by(g, p.uid).lives), [2, 2, 1]);
assert.deepEqual([a, b, c].map((p) => by(g, p.uid).points), [10, 10, 0]);
assert.equal(g.squad.week, 2);
// Week 2: only C posts.
await c.act('postCheckin', { goalId: gc, photoUri: null, note: 'cooked' });
g = await a.act('endWeek');
assert.deepEqual([a, b, c].map((p) => by(g, p.uid).lives), [1, 1, 1]);
// Week 3: nobody posts. Everyone is out.
g = await a.act('endWeek');
assert.deepEqual([a, b, c].map((p) => by(g, p.uid).status), ['out', 'out', 'out']);
// Week 4: A posts and comes back with one life. Season ends.
await a.act('postCheckin', { goalId: ga, photoUri: null, note: 'back' });
g = await a.act('endWeek');
assert.deepEqual([a, b, c].map((p) => by(g, p.uid).status), ['alive', 'out', 'out']);
assert.equal(by(g, a.uid).lives, 1);
assert.equal(g.squad.finished, true);
assert.equal(g.history.length, 4);
await refused('ending a finished season', () => a.act('endWeek'));
console.log('lives, points, knockout, comeback and season end are right');

// Free squads stop at four people.
g = await d.act('create', { squadName: 'Size Test', forfeit: 'Sing a song', name: 'D', emoji: 'x' });
await e.act('join', { code: g.squad.inviteCode, name: 'E', emoji: 'x' });
await f.act('join', { code: g.squad.inviteCode, name: 'F', emoji: 'x' });
await b.act('join', { code: g.squad.inviteCode, name: 'B', emoji: 'x' });
await refused('a fifth member in a free squad', () => c.act('join', { code: g.squad.inviteCode, name: 'C', emoji: 'x' }));

console.log('ALL CHECKS PASSED');
process.exit(0);
