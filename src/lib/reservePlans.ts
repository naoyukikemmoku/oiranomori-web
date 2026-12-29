// 予約ページ（/reserve/）の最初の HTML に焼き込む、プランと部屋の材料＝App の予約の口（reserve_plans.php）。
// ビルドのときに読む。ブラウザは開いたときに同じ口を読み直して描き直す（reserve.ts の fetchPlans）ので、
// 画面に出る値はいつも新しい。このファイルはブラウザの側から読み込まない。
// 読めない・plans が空・形が外れたら throw してビルドを止める
// （空や古い形で公開しない。Cloudflare Pages は前に成功したビルドを出し続ける）。売店の品（shopItems.ts）・場内マップ（campMap.ts）と同じ作り。
// 形は reserve.ts の Plan・Room。口の仕様の正本は OirasApp の docs/camp/pricing/pricing_spec.md §1.11。
// 1回のビルドで読むのは1回だけ。

import { CHILD_KEYS, type Photo, type Plan, type Room } from "./reserve";

export const RESERVE_PLANS_URL =
	"https://oiranomori.com/app/camp/api/reserve_plans.php";

const TABS = ["light", "deep", "daytrip"] as const;
const KINDS = ["stay", "daytrip"] as const;

class ReservePlansError extends Error {}

function fail(msg: string): never {
	throw new ReservePlansError(
		`[reserve] 予約のプランの一覧が読めないので、ビルドを止めます：${msg}（${RESERVE_PLANS_URL}）`,
	);
}

type Obj = Record<string, unknown>;

function isObj(v: unknown): v is Obj {
	return typeof v === "object" && v !== null && !Array.isArray(v);
}

function has(o: Obj, k: string, where: string): unknown {
	if (!(k in o)) fail(`${where} に ${k} が無い`);
	return o[k];
}

function str(o: Obj, k: string, where: string): string {
	const v = has(o, k, where);
	if (typeof v !== "string" || v.trim() === "")
		fail(`${where} の ${k} が空か文字でない`);
	return v;
}

function strOrNull(o: Obj, k: string, where: string): string | null {
	const v = has(o, k, where);
	if (v !== null && typeof v !== "string")
		fail(`${where} の ${k} が文字でも null でもない`);
	return v;
}

function int(o: Obj, k: string, where: string, min: number): number {
	const v = has(o, k, where);
	if (typeof v !== "number" || !Number.isInteger(v) || v < min)
		fail(`${where} の ${k} が ${min} 以上の整数でない`);
	return v;
}

function oneOf<T extends string>(
	o: Obj,
	k: string,
	where: string,
	list: readonly T[],
): T {
	const v = has(o, k, where);
	const hit = list.find((x) => x === v);
	if (!hit) fail(`${where} の ${k} が ${list.join("・")} のどれでもない`);
	return hit;
}

function objects(o: Obj, k: string, where: string): Obj[] {
	const v = has(o, k, where);
	if (!Array.isArray(v) || !v.every(isObj))
		fail(`${where} の ${k} がオブジェクトの配列でない`);
	return v;
}

function parsePhotos(o: Obj, where: string): Photo[] {
	return objects(o, "photos", where).map((p, i) => {
		const w = `${where}.photos[${i}]`;
		return {
			url: str(p, "url", w),
			thumb: str(p, "thumb", w),
			title: strOrNull(p, "title", w) ?? "",
		};
	});
}

function parseRoom(r: Obj, where: string): Room {
	return {
		room_id: int(r, "room_id", where, 1),
		name: str(r, "name", where),
		long_name: str(r, "long_name", where),
		description: strOrNull(r, "description", where),
		photos: parsePhotos(r, where),
		adults_max: int(r, "adults_max", where, 0),
		adults_max_with_extra: int(r, "adults_max_with_extra", where, 0),
		children_max: int(r, "children_max", where, 0),
		children: objects(r, "children", where).map((c, i) => {
			const w = `${where}.children[${i}]`;
			return {
				key: oneOf(c, "key", w, CHILD_KEYS),
				label: str(c, "label", w),
				max: int(c, "max", w, 0),
			};
		}),
	};
}

/** 口の応答（JSON を解いたもの）を確かめて、ページで使う形にする。外れたら throw */
export function parseReservePlans(body: unknown): Plan[] {
	if (!isObj(body)) fail("応答が JSON のオブジェクトでない");
	if (body.ok !== true)
		fail(`ok が true でない（error: ${String(body.error ?? "なし")}）`);
	const plans = objects(body, "plans", "応答");
	if (plans.length === 0) fail("plans が空");
	return plans.map((p, i) => {
		const w = `plans[${i}]`;
		const rooms = objects(p, "rooms", w);
		if (rooms.length === 0) fail(`${w} の rooms が空`);
		return {
			plan_id: int(p, "plan_id", w, 1),
			name: str(p, "name", w),
			short_name: strOrNull(p, "short_name", w),
			lead: strOrNull(p, "lead", w),
			tab: oneOf(p, "tab", w, TABS),
			kind: oneOf(p, "kind", w, KINDS),
			photos: parsePhotos(p, w),
			min_nights: int(p, "min_nights", w, 0),
			max_nights: int(p, "max_nights", w, 0),
			min_age: p.min_age === null ? null : int(p, "min_age", w, 0),
			checkin_from: strOrNull(p, "checkin_from", w),
			checkout: strOrNull(p, "checkout", w),
			rooms: rooms.map((r, k) => parseRoom(r, `${w}.rooms[${k}]`)),
		};
	});
}

async function fetchOnce(): Promise<unknown> {
	const r = await fetch(RESERVE_PLANS_URL, {
		headers: { Accept: "application/json" },
		signal: AbortSignal.timeout(20_000),
	});
	const text = await r.text();
	let body: unknown;
	try {
		body = JSON.parse(text);
	} catch {
		throw new Error(`HTTP ${r.status}・JSON でない応答`);
	}
	if (!r.ok) {
		const err =
			isObj(body) && body.error ? `・error: ${String(body.error)}` : "";
		throw new Error(`HTTP ${r.status}${err}`);
	}
	return body;
}

async function fetchReservePlans(): Promise<Plan[]> {
	// 一時的な失敗（回線・App の再起動）だけ数回やり直す。形の外れはやり直さない
	const waits = [0, 2_000, 5_000];
	let last = "";
	for (const wait of waits) {
		if (wait) await new Promise((r) => setTimeout(r, wait));
		let body: unknown;
		try {
			body = await fetchOnce();
		} catch (e) {
			last = e instanceof Error ? e.message : String(e);
			continue;
		}
		return parseReservePlans(body);
	}
	fail(`${waits.length} 回読んで読めなかった（${last}）`);
}

let loading: Promise<Plan[]> | null = null;

/** ビルドの中で1回だけ読む（2回目からは同じ結果を返す） */
export function loadReservePlans(): Promise<Plan[]> {
	if (!loading) loading = fetchReservePlans();
	return loading;
}
