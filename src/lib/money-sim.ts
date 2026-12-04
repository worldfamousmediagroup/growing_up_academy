import content from "../../supabase/content/money-masters.json";

/**
 * The Money Lab simulator: a pure reducer over pretend coins. Nothing here is
 * real money, and nothing is ever bought or paid for. The catalog (jobs, store,
 * goals, causes) is the same sample file the seed reads.
 */

export type Job = { id: string; icon: string; label: string; coins: number };
export type StoreItem = { id: string; icon: string; label: string; price: number; kind: "need" | "want" };
export type Goal = { id: string; icon: string; label: string; price: number };
export type Cause = { id: string; icon: string; label: string };
export type Jar = "spend" | "save" | "share";
export const JARS: Jar[] = ["spend", "save", "share"];

export const SIM = content.simulator as { jobs: Job[]; store: StoreItem[]; goals: Goal[]; causes: Cause[] };

/** Database bounds (see the money_sim table). */
export const MAX_JAR = 9999;
const MAX_TOTAL = 1_000_000;
const MAX_OWNED = 100;

export type SimState = {
  day: number;
  unsorted: number;
  spend: number;
  save: number;
  share: number;
  earned: number;
  given: number;
  goal: string | null;
  owned: string[];
  doneToday: string[];
};

export const START: SimState = { day: 1, unsorted: 0, spend: 0, save: 0, share: 0, earned: 0, given: 0, goal: null, owned: [], doneToday: [] };

export type SimAction =
  | { type: "work"; job: string }
  | { type: "sort"; jar: Jar; coins: number }
  | { type: "buy"; item: string }
  | { type: "set_goal"; goal: string | null }
  | { type: "buy_goal" }
  | { type: "give"; cause: string }
  | { type: "next_day" }
  | { type: "reset" };

/** What happened, said kindly, for the screen and for screen readers. */
export type SimResult = { state: SimState; message: string; ok: boolean };

const no = (state: SimState, message: string): SimResult => ({ state, message, ok: false });

export function step(state: SimState, action: SimAction): SimResult {
  switch (action.type) {
    case "work": {
      const job = SIM.jobs.find((j) => j.id === action.job);
      if (!job) return no(state, "That job isn't on the board.");
      if (state.doneToday.includes(job.id)) return no(state, "You already did that job today. Try another one, or start a new day.");
      if (state.unsorted + job.coins > MAX_JAR) return no(state, "Your coin pile is full! Sort your coins into jars first.");
      return {
        ok: true,
        state: { ...state, unsorted: state.unsorted + job.coins, earned: Math.min(MAX_TOTAL, state.earned + job.coins), doneToday: [...state.doneToday, job.id] },
        message: `You earned ${coins(job.coins)} for “${job.label}”. Now sort them into your jars!`,
      };
    }
    case "sort": {
      const n = Math.floor(action.coins);
      if (!JARS.includes(action.jar) || n < 1) return no(state, "Pick a jar.");
      if (state.unsorted < n) return no(state, "You don't have that many coins to sort.");
      if (state[action.jar] + n > MAX_JAR) return no(state, "That jar is full!");
      return { ok: true, state: { ...state, unsorted: state.unsorted - n, [action.jar]: state[action.jar] + n }, message: `${coins(n)} into your ${action.jar} jar.` };
    }
    case "buy": {
      const item = SIM.store.find((i) => i.id === action.item);
      if (!item) return no(state, "That isn't in the shop.");
      if (state.spend < item.price) return no(state, `You need ${coins(item.price - state.spend)} more in your spend jar for that.`);
      if (state.owned.length >= MAX_OWNED) return no(state, "Your shelf is full!");
      const why = item.kind === "need" ? "That's a need: good thinking." : "That's a want. It's okay to enjoy wants after your needs are covered.";
      return { ok: true, state: { ...state, spend: state.spend - item.price, owned: [...state.owned, item.id] }, message: `You bought ${item.label}. ${why}` };
    }
    case "set_goal": {
      if (action.goal !== null && !SIM.goals.some((g) => g.id === action.goal)) return no(state, "Choose one of the goals.");
      const goal = SIM.goals.find((g) => g.id === action.goal);
      return { ok: true, state: { ...state, goal: action.goal }, message: goal ? `Your savings goal is ${goal.label} (${coins(goal.price)}).` : "Goal cleared." };
    }
    case "buy_goal": {
      const goal = SIM.goals.find((g) => g.id === state.goal);
      if (!goal) return no(state, "Choose a savings goal first.");
      if (state.save < goal.price) return no(state, `Keep saving! ${coins(goal.price - state.save)} to go.`);
      if (state.owned.length >= MAX_OWNED) return no(state, "Your shelf is full!");
      return {
        ok: true,
        state: { ...state, save: state.save - goal.price, owned: [...state.owned, goal.id], goal: null },
        message: `You reached your goal! ${goal.label} is yours. Saving worked!`,
      };
    }
    case "give": {
      const cause = SIM.causes.find((c) => c.id === action.cause);
      if (!cause) return no(state, "Choose who to share with.");
      if (state.share < 1) return no(state, "Your share jar is empty. Sort some coins into it first.");
      const amount = state.share;
      return { ok: true, state: { ...state, share: 0, given: Math.min(MAX_TOTAL, state.given + amount) }, message: `You shared ${coins(amount)} with ${cause.label}. Thank you for helping!` };
    }
    case "next_day":
      return { ok: true, state: { ...state, day: Math.min(100000, state.day + 1), doneToday: [] }, message: "Good morning! A new day means new jobs." };
    case "reset":
      return { ok: true, state: START, message: "Everything is back to the start." };
  }
}

export function goalProgress(state: SimState): { goal: Goal; percent: number } | null {
  const goal = SIM.goals.find((g) => g.id === state.goal);
  return goal ? { goal, percent: Math.min(100, Math.round((state.save / goal.price) * 100)) } : null;
}

export function coins(n: number) {
  return `${n} ${n === 1 ? "coin" : "coins"}`;
}

/** Accepts a saved state only if it has the right shape and fits the bounds. */
export function parseSimState(raw: unknown): SimState {
  if (!raw || typeof raw !== "object") return START;
  const r = raw as Record<string, unknown>;
  const int = (v: unknown, max: number, min = 0) => (typeof v === "number" && Number.isInteger(v) && v >= min && v <= max ? v : null);
  const ids = (v: unknown, max: number) => (Array.isArray(v) && v.length <= max && v.every((x) => typeof x === "string" && /^[a-z0-9-]{1,30}$/.test(x)) ? (v as string[]) : null);
  const s = {
    day: int(r.day, 100000, 1), unsorted: int(r.unsorted, MAX_JAR), spend: int(r.spend, MAX_JAR), save: int(r.save, MAX_JAR),
    share: int(r.share, MAX_JAR), earned: int(r.earned, MAX_TOTAL), given: int(r.given, MAX_TOTAL),
    owned: ids(r.owned, MAX_OWNED), doneToday: ids(r.doneToday, 20),
  };
  if (Object.values(s).some((v) => v === null)) return START;
  const goal = typeof r.goal === "string" && SIM.goals.some((g) => g.id === r.goal) ? r.goal : null;
  return { ...(s as Omit<SimState, "goal">), goal };
}
