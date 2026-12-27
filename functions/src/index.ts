import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import * as A from '../../src/data/actions';
import type { Game } from '../../src/data/types';

// The server side of Kept. The app can read its own squad but can never
// write to the database; every change comes through `act` below, which runs
// the shared game code inside a transaction. That keeps scores and lives
// out of the app's hands.
//
// Layout:  squads/{id}       the whole squad as one document, plus memberUids
//          users/{uid}       which squad this person is in
//          inviteCodes/{c}   which squad a code belongs to

initializeApp();
const db = getFirestore();

type SquadDoc = Game & { memberUids: string[] };
const strip = ({ memberUids, ...game }: SquadDoc): Game => game;

export const act = onCall({ maxInstances: 20 }, async (req) => {
  const uid = req.auth?.uid;
  if (!uid) throw new HttpsError('unauthenticated', 'Sign in first');
  const { action, ...p } = (req.data ?? {}) as { action?: string } & Record<string, any>;

  try {
    if (action === 'create') {
      const squadRef = db.collection('squads').doc();
      for (let attempt = 0; attempt < 5; attempt++) {
        const code = A.newInviteCode();
        const codeRef = db.doc(`inviteCodes/${code}`);
        const game = A.newGame(uid, p as any, squadRef.id, code);
        const made = await db.runTransaction(async (tx) => {
          if ((await tx.get(codeRef)).exists) return false;
          tx.set(squadRef, { ...game, memberUids: [uid] });
          tx.set(codeRef, { squadId: squadRef.id });
          tx.set(db.doc(`users/${uid}`), { squadId: squadRef.id });
          return true;
        });
        if (made) return game;
      }
      throw new Error('Could not make an invite code. Try again.');
    }

    if (action === 'leave') {
      await db.doc(`users/${uid}`).delete();
      return null;
    }

    let squadId: string | undefined;
    if (action === 'join') {
      const code = String(p.code ?? '').trim().toUpperCase();
      const found = code ? await db.doc(`inviteCodes/${code}`).get() : null;
      squadId = found?.data()?.squadId;
      if (!squadId) throw new Error('No squad has that code');
    } else {
      squadId = (await db.doc(`users/${uid}`).get()).data()?.squadId;
      if (!squadId) throw new Error('You are not in a squad yet');
    }

    const ref = db.doc(`squads/${squadId}`);
    return await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists) throw new Error('That squad no longer exists');
      const doc = snap.data() as SquadDoc;
      const game = strip(doc);
      switch (action) {
        case 'join':
          A.join(game, uid, p as any);
          tx.set(db.doc(`users/${uid}`), { squadId });
          break;
        case 'publishGoal':
          A.publishGoal(game, uid, p as any);
          break;
        case 'watchGoal':
          A.watchGoal(game, uid, String(p.goalId));
          break;
        case 'postCheckin':
          A.postCheckin(game, uid, p as any);
          break;
        case 'vote':
          A.castVote(game, uid, String(p.checkinId), p.value);
          break;
        case 'endWeek':
          A.endWeek(game, uid);
          break;
        default:
          throw new Error('Unknown action');
      }
      tx.set(ref, { ...game, memberUids: game.members.map((m) => m.id) });
      return game;
    });
  } catch (e: any) {
    if (e instanceof HttpsError) throw e;
    throw new HttpsError('failed-precondition', e?.message ?? 'Something went wrong');
  }
});
