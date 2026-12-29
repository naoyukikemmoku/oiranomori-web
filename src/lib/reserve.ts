// 予約ページ（/reserve/）の条件・日付・App の口の呼び出し。画面は触らない（画面は reservePage.ts）。
// 口の仕様の正本は OirasApp の docs/camp/pricing/pricing_spec.md §1.11。
// プランと部屋の名前・金額・上限・テントの判定は、口が返した値だけを使う（HP に書かない）。

const API = "https://oiranomori.com/app/camp/api";

/** 1回に読む日数（口の上限）・開始日の範囲・人数の引数の上限。口の引数の決まりと同じ */
export const DAYS = 7;
const MAX_AHEAD = 400;
const MAX_PEOPLE = 30;
/** ページで選べる泊数の上限（ナオ決定） */
const MAX_NIGHTS = 7;
const TIMEOUT_MS = 15_000;

export const CHILD_KEYS = [
	"high_school",
	"junior_high",
	"elementary",
	"preschool",
] as const;
export type ChildKey = (typeof CHILD_KEYS)[number];
export type PeopleKey = "adults" | ChildKey;
export type People = Record<PeopleKey, number>;
export type Tab = "light" | "deep" | "daytrip";

export type Photo = { url: string; thumb: string; title: string };

export type Room = {
	room_id: number;
	name: string;
	long_name: string;
	description: string | null;
	photos: Photo[];
	adults_max: number;
	adults_max_with_extra: number;
	children_max: number;
	/** max はその区分だけの上限（受けない区分は 0）。全区分の合計の上限は children_max */
	children: { key: ChildKey; label: string; max: number }[];
};

export type Plan = {
	plan_id: number;
	name: string;
	short_name: string | null;
	lead: string | null;
	tab: Tab;
	kind: "stay" | "daytrip";
	photos: Photo[];
	min_nights: number;
	max_nights: number;
	min_age: number | null;
	checkin_from: string | null;
	checkout: string | null;
	rooms: Room[];
};

export type Night = {
	date: string;
	amount: number;
	adults: number;
	extra_adults: number;
	children: number;
};

export type Cell = {
	date: string;
	/** 祝日と振替休日は true（土日だけの日は false）。祝日が未取り込みの年は null */
	is_holiday: boolean | null;
	state: string;
	label: string;
	reason: string | null;
	total: number | null;
	nights: Night[] | null;
	url: string | null;
};

export type TentFit = {
	mark: "recommended" | "check" | "narrow" | "none";
	label: string | null;
	note: string | null;
};

export type QuoteRoom = {
	room_id: number;
	name: string;
	days: Cell[];
	tent_fit?: TentFit | null;
};

export type Quote = {
	rooms: QuoteRoom[];
	tent_plan?: { plan_id: number; name: string } | null;
};

export type Style = { key: string; label: string };
export type Tent = { tent_id: number; maker: string; name: string };
export type TentList = { styles: Style[]; tents: Tent[] };

/** 選んでいる条件。tent と style は、どちらか片方だけ */
export type Conditions = {
	plan: number;
	from: string;
	nights: number;
	people: People;
	tent: number | null;
	style: string | null;
};

/** 条件の引数の名前（ページを開くときの引数。readConditions が読むもの） */
export const CONDITION_KEYS = [
	"plan",
	"tab",
	"from",
	"nights",
	"adults",
	...CHILD_KEYS,
	"tent",
	"style",
] as const;

// ---- 日付（"YYYY-MM-DD"。日本時間の日付をそのまま文字で扱う） ----

const DAY_MS = 86_400_000;
const WEEK = "日月火水木金土";

export const toUtc = (date: string): number => Date.parse(`${date}T00:00:00Z`);
export const addDays = (date: string, n: number): string =>
	new Date(toUtc(date) + n * DAY_MS).toISOString().slice(0, 10);

const nowJst = (): Date => new Date(Date.now() + 9 * 3_600_000);
export const today = (): string => nowJst().toISOString().slice(0, 10);
export const lastFrom = (): string => addDays(today(), MAX_AHEAD);
/** 最初に出す日。日本時間の12時を過ぎたら明日 */
export const defaultFrom = (): string =>
	nowJst().getUTCHours() >= 12 ? addDays(today(), 1) : today();

export const weekday = (date: string): number =>
	new Date(toUtc(date)).getUTCDay();
const monthNo = (date: string): number => Number(date.slice(5, 7));
export const dayNo = (date: string): number => Number(date.slice(8, 10));
export const md = (date: string): string => `${monthNo(date)}/${dayNo(date)}`;
/** 曜日。祝日は「月・祝」 */
export const wd = (date: string, holiday = false): string =>
	WEEK[weekday(date)] + (holiday ? "・祝" : "");
export const ym = (date: string): string =>
	`${date.slice(0, 4)}年${monthNo(date)}月`;
export const jpDate = (date: string, holiday = false): string =>
	`${monthNo(date)}月${dayNo(date)}日（${wd(date, holiday)}）`;

function isDate(v: string): boolean {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
	const t = toUtc(v);
	return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === v;
}

// ---- 条件 ----

export const yen = (n: number): string => `¥${n.toLocaleString("ja-JP")}`;

export const childCount = (p: People): number =>
	CHILD_KEYS.reduce((sum, k) => sum + p[k], 0);

/** そのプランで選べる人数の上限（部屋ごとの上限のうち、いちばん大きいもの）。受けない区分は 0 */
export function peopleMax(plan: Plan): People {
	const top = (of: (r: Room) => number) =>
		Math.min(MAX_PEOPLE, Math.max(0, ...plan.rooms.map(of)));
	const child = (key: ChildKey) =>
		top((r) => r.children.find((c) => c.key === key)?.max ?? 0);
	return {
		adults: top((r) => r.adults_max_with_extra),
		high_school: child("high_school"),
		junior_high: child("junior_high"),
		elementary: child("elementary"),
		preschool: child("preschool"),
	};
}

export const isAdultOnly = (plan: Plan): boolean => {
	const max = peopleMax(plan);
	return CHILD_KEYS.every((k) => max[k] === 0);
};

/** そのプランで選べる泊数（[最小, 最大]）。日帰りは [0, 0] */
export function nightsRange(plan: Plan): [number, number] {
	if (plan.kind === "daytrip") return [0, 0];
	const min = Math.max(1, plan.min_nights);
	return [min, Math.max(min, Math.min(MAX_NIGHTS, plan.max_nights))];
}

export function clampNights(plan: Plan, nights: number): number {
	const [min, max] = nightsRange(plan);
	return Math.min(max, Math.max(min, nights));
}

/** 引数の tab（プランの番号の代わりに、タブだけを指定する入口） */
export function readTab(search: string): Tab | null {
	const tab = new URLSearchParams(search).get("tab");
	return tab === "light" || tab === "deep" || tab === "daytrip" ? tab : null;
}

/** 引数の条件を読む。整数でない・範囲の外の値は、その項目だけ初期値にする */
export function readConditions(search: string, plans: Plan[]): Conditions {
	const q = new URLSearchParams(search);
	const int = (key: string, min: number, max: number, fallback: number) => {
		const v = q.get(key) ?? "";
		if (!/^\d{1,9}$/.test(v)) return fallback;
		const n = Number(v);
		return n < min || n > max ? fallback : n;
	};
	const tab = readTab(search);
	const first =
		plans.find((p) => p.tab === tab) ??
		plans.find((p) => p.tab === "light") ??
		plans[0];
	const planId = int("plan", 1, 999_999_999, first.plan_id);
	const plan = plans.find((p) => p.plan_id === planId) ?? first;
	const [minNights, maxNights] = nightsRange(plan);

	const from = q.get("from") ?? "";
	const adultOnly = isAdultOnly(plan);
	const child = (key: ChildKey) => (adultOnly ? 0 : int(key, 0, MAX_PEOPLE, 0));

	const tent = int("tent", 1, 999_999_999, 0) || null;
	const style = q.get("style") ?? "";
	return {
		plan: plan.plan_id,
		from:
			isDate(from) && from >= today() && from <= lastFrom()
				? from
				: defaultFrom(),
		nights: int("nights", minNights, maxNights, minNights),
		people: {
			adults: int("adults", 1, MAX_PEOPLE, 2),
			high_school: child("high_school"),
			junior_high: child("junior_high"),
			elementary: child("elementary"),
			preschool: child("preschool"),
		},
		tent,
		style: !tent && /^[a-z0-9_]{1,40}$/.test(style) ? style : null,
	};
}

/** 条件を引数にする（口の引数と、ページを開くときの引数は同じ名前） */
function conditionParams(c: Conditions): [string, string][] {
	return [
		["plan", String(c.plan)],
		["from", c.from],
		["nights", String(c.nights)],
		["adults", String(c.people.adults)],
		...CHILD_KEYS.filter((k) => c.people[k] > 0).map((k): [string, string] => [
			k,
			String(c.people[k]),
		]),
		...(c.tent ? [["tent", String(c.tent)] as [string, string]] : []),
		...(c.style ? [["style", c.style] as [string, string]] : []),
	];
}

/** 条件を1つの文字にする（readConditions で読める形。ブラウザに覚えるときに使う） */
export const writeConditions = (c: Conditions): string =>
	new URLSearchParams(conditionParams(c)).toString();

// ---- App の口 ----

/** 口が決まった語で断ったとき（通信の失敗・429 は、ふつうの Error になる） */
export class ApiError extends Error {
	constructor(
		readonly code: string,
		readonly field: string | null,
	) {
		super(code);
	}
}

// 3つの口を合わせた制限（毎秒2回・まとめて10回）に触れないよう、送る間隔を1か所で空ける。
// 続けて8回まではすぐ送り、それより速く続いたら 0.5 秒に1回にする。
const INTERVAL_MS = 500;
const BURST_MS = INTERVAL_MS * 7;
let nextSlot = 0;

/** 送ってよいときまで待つ。待っている間に取り消されたら、枠を使わずに投げる */
async function waitTurn(signal: AbortSignal | null): Promise<void> {
	for (;;) {
		if (signal?.aborted) throw new Error("aborted");
		const now = Date.now();
		const slot = Math.max(nextSlot, now);
		const wait = slot - now - BURST_MS;
		if (wait <= 0) {
			nextSlot = slot + INTERVAL_MS;
			return;
		}
		await new Promise((done) => setTimeout(done, wait));
	}
}

async function get<T>(
	path: string,
	params: [string, string][],
	signal: AbortSignal | null,
): Promise<T> {
	await waitTurn(signal);
	// AbortSignal.any・timeout は古い iPhone に無いので、自分で打ち切る
	const ctrl = new AbortController();
	const abort = () => ctrl.abort();
	const timer = setTimeout(abort, TIMEOUT_MS);
	signal?.addEventListener("abort", abort);
	try {
		const res = await fetch(`${API}/${path}?${new URLSearchParams(params)}`, {
			signal: ctrl.signal,
		});
		const body = await res.json();
		if (!res.ok || body?.ok !== true) {
			throw new ApiError(
				String(body?.error ?? res.status),
				typeof body?.field === "string" ? body.field : null,
			);
		}
		return body as T;
	} finally {
		clearTimeout(timer);
		signal?.removeEventListener("abort", abort);
	}
}

export async function fetchPlans(): Promise<Plan[]> {
	const { plans } = await get<{ plans: Plan[] }>("reserve_plans.php", [], null);
	if (!Array.isArray(plans) || plans.length === 0) throw new Error("no plans");
	return plans;
}

export async function fetchQuote(
	c: Conditions,
	signal: AbortSignal | null,
): Promise<Quote> {
	const quote = await get<Quote>(
		"reserve_quote.php",
		[...conditionParams(c), ["days", String(DAYS)]],
		signal,
	);
	if (!Array.isArray(quote.rooms) || quote.rooms.length === 0) {
		throw new Error("no rooms");
	}
	return quote;
}

/** 欄に出すテントの名前 */
export const tentTitle = (t: Tent): string => `${t.maker} ${t.name}`.trim();

/** 番号のテントの名前。隠したテントと無い番号は ApiError（tent_not_found） */
export async function fetchTentName(id: number): Promise<string> {
	const { tent } = await get<{ tent: Tent }>(
		"reserve_tents.php",
		[["tent", String(id)]],
		null,
	);
	return tentTitle(tent);
}

/** テントを名前で探す。設営スタイルの選択肢は、どんな語でも一緒に返る */
export const fetchTents = (
	q: string,
	signal: AbortSignal | null,
): Promise<TentList> => get("reserve_tents.php", [["q", q]], signal);
