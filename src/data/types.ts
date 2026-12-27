export type Member = {
  id: string;
  name: string;
  emoji: string;
  lives: number;
  status: 'alive' | 'out';
  points: number;
};

export type Goal = {
  id: string;
  memberId: string;
  what: string;
  times: string;
  why: string;
  ifThen: string;
  witnessId: string | null;
  publishedAt: string;
  watchers: string[];
};

export type Checkin = {
  id: string;
  goalId: string;
  memberId: string;
  week: number;
  photoUri: string | null;
  note: string;
  result: 'pending' | 'legit' | 'nope';
};

export type Vote = { checkinId: string; memberId: string; value: 'legit' | 'nope' };

export type WeekResult = {
  week: number;
  rows: { memberId: string; kept: boolean; lifeLost: boolean; cameBack: boolean }[];
  roast: string | null;
  toast: string | null;
};

export type Squad = {
  id: string;
  name: string;
  forfeit: string;
  inviteCode: string;
  captainId: string;
  week: number;
  finished: boolean;
  paid: boolean;
};

export type Db = {
  meId: string;
  squad: Squad;
  members: Member[];
  goals: Goal[];
  checkins: Checkin[];
  votes: Vote[];
  history: WeekResult[];
};

// The shared squad state, as the server stores it. Db adds who is looking.
export type Game = Omit<Db, 'meId'>;

export type GoalInput = Pick<Goal, 'what' | 'times' | 'why' | 'ifThen' | 'witnessId'>;

// The app talks to this interface only. The on-device version runs the
// preview; the Firebase version replaces it without touching any screen.
export interface Store {
  load(): Promise<Db | null>;
  createSquad(input: { squadName: string; forfeit: string; name: string; emoji: string }): Promise<Db>;
  joinSquad(input: { code: string; name: string; emoji: string }): Promise<Db>;
  publishGoal(input: GoalInput): Promise<Db>;
  watchGoal(goalId: string): Promise<Db>;
  postCheckin(input: { goalId: string; photoUri: string | null; note: string }): Promise<Db>;
  vote(checkinId: string, value: 'legit' | 'nope'): Promise<Db>;
  closeWeek(): Promise<Db>;
  reset(): Promise<void>;
  // Live updates when squad mates act. Returns a function that stops them.
  subscribe?(onChange: (db: Db | null) => void): () => void;
}
