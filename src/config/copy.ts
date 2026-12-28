// Every word shown in the app lives here.
export const copy = {
  appName: 'Kept',
  tagline: 'One promise. Four weeks. Your friends are watching.',
  welcome: {
    start: 'Start a squad',
    join: 'Join with a code',
    sample: 'I will go to the gym 3 times a week for 4 weeks.',
    sampleStamp: 'LOCKED IN',
    how: [
      'Everyone makes one promise.',
      'Post proof every week.',
      'Miss a week, lose a life.',
      'Last place does the forfeit.',
    ],
  },
  create: {
    nameQ: 'Name your squad',
    namePh: 'The Gym Rats',
    forfeitQ: 'What does last place have to do?',
    forfeitPh: 'Post a public apology video',
    forfeitIdeas: [
      'Post a public apology video',
      'Buy everyone dinner',
      'Wear the shirt of shame for a day',
      'Sing at the next hangout',
    ],
    youQ: 'Who are you?',
    youPh: 'Your name',
    done: 'Squad is live',
    share: 'Send this code to your friends',
    shareMsg: (squad: string, code: string, forfeit: string) =>
      `I started "${squad}" on Kept. One promise each, four weeks, proof every week. Last place has to: ${forfeit}. Join with code ${code}.`,
    next: 'Make my promise',
  },
  join: {
    codeQ: 'Enter your squad code',
    needsServer: 'Joining a friend\u2019s squad switches on when the server is connected.',
  },
  goal: {
    steps: [
      { key: 'what', q: 'What exactly will you do?', ph: 'Go to the gym', hint: 'One action a friend could check.' },
      { key: 'times', q: 'How many times a week?', ph: '3', hint: 'A number.' },
      { key: 'why', q: 'Why does this matter to you?', ph: 'I want to keep up with my kids', hint: 'Your squad sees this if you\u2019re about to quit.' },
      { key: 'ifThen', q: 'If something gets in the way, what\u2019s your backup?', ph: 'If I miss Monday, I go Saturday morning', hint: 'One backup plan.' },
    ] as const,
    worstWeekQ: 'Could you do this in your worst week?',
    worstYes: 'Yes, even then',
    worstNo: 'Make it smaller',
    witnessQ: 'Pick your witness',
    witnessHint: 'They see your proof first and break tied votes.',
    review: 'Your promise',
    publish: 'Publish to the squad',
    locked: 'LOCKED IN',
    published: 'Your squad has been told.',
    sentence: (what: string, times: string, weeks: number, why: string) =>
      `I will ${lowerFirst(what)} ${times} ${times === '1' ? 'time' : 'times'} a week for ${weeks} weeks, because ${lowerFirst(why)}.`,
  },
  board: {
    week: (w: number, total: number) => `Week ${w} of ${total}`,
    forfeit: 'Last place has to',
    myGoals: 'Your promises',
    addGoal: 'Add a promise',
    checkIn: 'Post proof',
    posted: 'Proof posted',
    accepted: 'Legit',
    rejected: 'Nope',
    votesWaiting: (n: number) => `${n} ${n === 1 ? 'proof needs' : 'proofs need'} your vote`,
    squad: 'The squad',
    rank: 'Rank',
    lives: 'Lives',
    points: 'Points',
    code: 'Invite code',
    watching: (n: number) => `${n} watching`,
    watch: 'I\u2019m watching',
    out: 'OUT',
    endWeek: 'End the week (preview)',
    empty: 'No promises yet. Yours could be first.',
  },
  checkin: {
    title: 'Post your proof',
    pick: 'Add a photo',
    change: 'Change photo',
    notePh: 'One sentence about this week',
    post: 'Send to the squad',
    failed: 'That didn\u2019t send. Check your connection and try again.',
  },
  vote: {
    title: 'Legit or nope?',
    legit: 'Legit',
    nope: 'Nope',
    empty: 'Nothing to vote on. Go keep your own promise.',
  },
  card: {
    title: (w: number) => `Week ${w} is closed`,
    roast: 'Roast',
    toast: 'Toast',
    next: 'Back to the squad',
    seasonDone: 'See the season recap',
    back: 'BACK IN',
  },
  recap: {
    title: 'Season finished',
    kept: (k: number, total: number) => `You kept ${k} of ${total} weeks.`,
    forfeit: (name: string, forfeit: string) => `${name} finished last and has to: ${forfeit}.`,
    again: 'Start a new season',
  },
  roasts: [
    (n: string) => `${n} took the week off. The promise did not.`,
    (n: string) => `${n} was busy this week. Busy doing what, nobody knows.`,
    (n: string) => `${n} posted nothing. Bold strategy with the forfeit that close.`,
    (n: string) => `${n} is saving all the effort for next week. Allegedly.`,
  ],
  toasts: [
    (n: string) => `${n} showed up. Again. Annoyingly consistent.`,
    (n: string) => `${n} kept the promise this week. Respect.`,
    (n: string) => `${n} did the thing while the rest of us talked about it.`,
  ],
  common: { next: 'Next', back: 'Back', done: 'Done' },
};

function lowerFirst(s: string) {
  const t = s.trim().replace(/[.!]+$/, '');
  if (t.startsWith('I ') || t.startsWith('I\u2019') || t.startsWith("I'")) return t;
  return t.charAt(0).toLowerCase() + t.slice(1);
}
