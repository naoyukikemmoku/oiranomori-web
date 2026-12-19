// レンタル（/rental/）の品の名前・値段・説明の材料＝OirasApp の商品マスタの「版」（売店と同じ版のレンタル品）。
// ビルドのときにだけ読む（ブラウザでは読まない）。品名と金額は HTML に焼き込む（JS で読み込まない）。
// 読めない・知らない format・形が外れたら throw してビルドを止める
// （空や古い形で公開しない。Cloudflare Pages は前に成功したビルドを出し続ける）。売店（shopItems.ts）と同じ作り。
// 取り決めの正本は OirasApp 側：docs/ref_apis.md（rental_items.php）・src/Pricing/HpShop.php::publicRentalResponse。
// 1回のビルドで読むのは1回だけ。

export const RENTAL_ITEMS_URL =
	"https://oiranomori.com/app/camp/api/rental_items.php";

// 読む中身の形（format）。App が形を変えたら番号が上がる＝ここも合わせて直すまでビルドを止める
const FORMAT = 1;

// per_night＝1泊ごと／per_stay＝1回のご滞在
export type RentalCharge = "per_night" | "per_stay";

export type RentalItem = {
	itemId: number;
	name: string;
	group: string;
	position: number;
	// 税込の円。値段の無い品（価格指定）は items に入れない
	price: number;
	charge: RentalCharge;
	// 説明。無い・空白だけなら null。改行 \n を含みうる
	description: string | null;
};

export type RentalGroup = { name: string; items: RentalItem[] };

export type RentalItems = {
	snapshotId: number;
	createdAt: string;
	itemCount: number;
	// 版の groups の順。出す品の無い見出しは入れない
	groups: RentalGroup[];
	// 上の groups の順に、その中は position の順に並べた出す品
	items: RentalItem[];
	// 値段の無い品（価格指定）の名前。App のポータルと同じく出さない（ビルドのログに出す）
	skipped: string[];
};

class RentalItemsError extends Error {}

function fail(msg: string): never {
	throw new RentalItemsError(
		`[rental] レンタルの商品マスタの版が読めないので、ビルドを止めます：${msg}（${RENTAL_ITEMS_URL}）`,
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
	if (v === null) return null;
	if (typeof v !== "string") fail(`${where} の ${k} が文字でも null でもない`);
	return v.trim() === "" ? null : v.trim();
}

function int(o: Obj, k: string, where: string, min: number): number {
	const v = has(o, k, where);
	if (typeof v !== "number" || !Number.isInteger(v) || v < min)
		fail(`${where} の ${k} が ${min} 以上の整数でない`);
	return v;
}

function priceOrNull(o: Obj, where: string): number | null {
	const v = has(o, "price", where);
	if (v === null) return null;
	if (typeof v !== "number" || !Number.isFinite(v) || v < 0)
		fail(`${where} の price が 0 以上の数でも null でもない`);
	return v;
}

function charge(o: Obj, where: string): RentalCharge {
	const v = has(o, "charge", where);
	if (v !== "per_night" && v !== "per_stay")
		fail(
			`${where} の charge が per_night でも per_stay でもない（${String(v)}）`,
		);
	return v;
}

/** 公開 API の応答（JSON を解いたもの）を確かめて、ページで使う形にする。外れたら throw */
export function parseRentalItems(body: unknown): RentalItems {
	if (!isObj(body)) fail("応答が JSON のオブジェクトでない");
	if (body.ok !== true)
		fail(`ok が true でない（error: ${String(body.error ?? "なし")}）`);
	if (body.format !== FORMAT)
		fail(
			`format が ${FORMAT} でない（${String(body.format)}）＝HP 側を新しい形に合わせるまで止める`,
		);
	const snap = body.snapshot;
	if (!isObj(snap)) fail("snapshot がオブジェクトでない");
	const snapshotId = int(snap, "id", "snapshot", 1);
	const createdAt = str(snap, "created_at", "snapshot");
	if (!/^\d{4}-\d{2}-\d{2}T/.test(createdAt))
		fail("snapshot の created_at が日時でない");
	const itemCount = int(snap, "item_count", "snapshot", 1);

	const rawGroups = body.groups;
	if (!Array.isArray(rawGroups) || rawGroups.length === 0)
		fail("groups が空か配列でない");
	const groupNames = rawGroups.map((g, i) => {
		if (typeof g !== "string" || g.trim() === "")
			fail(`groups[${i}] が空か文字でない`);
		return g;
	});
	if (new Set(groupNames).size !== groupNames.length)
		fail("groups に同じ名前が重なっている");

	const rawItems = body.items;
	if (!Array.isArray(rawItems)) fail("items が配列でない");
	if (rawItems.length === 0) fail("items が空");
	if (itemCount !== rawItems.length)
		fail(
			`snapshot の item_count（${itemCount}）と items の数（${rawItems.length}）が違う`,
		);

	const seen = new Set<number>();
	const skipped: string[] = [];
	const parsed: RentalItem[] = [];
	rawItems.forEach((it, i) => {
		const w = `items[${i}]`;
		if (!isObj(it)) fail(`${w} がオブジェクトでない`);
		const itemId = int(it, "item_id", w, 1);
		if (seen.has(itemId)) fail(`${w} の item_id ${itemId} が重なっている`);
		seen.add(itemId);
		const name = str(it, "name", w);
		const group = str(it, "group", w);
		if (!groupNames.includes(group))
			fail(`${w}（item_id ${itemId}）の group ${group} が groups に無い`);
		const position = int(it, "position", w, 1);
		const price = priceOrNull(it, w);
		const c = charge(it, w);
		const description = strOrNull(it, "description", w);
		// 値段の無い品（価格指定）は、App のポータルの申し込みのページと同じく出さない
		if (price === null) {
			skipped.push(`${name}（item_id ${itemId}）`);
			return;
		}
		parsed.push({
			itemId,
			name,
			group,
			position,
			price,
			charge: c,
			description,
		});
	});

	const groups: RentalGroup[] = groupNames
		.map((name) => ({
			name,
			items: parsed
				.filter((it) => it.group === name)
				.sort((a, b) => a.position - b.position || a.itemId - b.itemId),
		}))
		.filter((g) => g.items.length > 0);
	const items = groups.flatMap((g) => g.items);
	if (items.length === 0) fail("値段のある品が1つも無い");

	return { snapshotId, createdAt, itemCount, groups, items, skipped };
}

/** 「¥2,700 / 1泊」・「¥500 / 1回の滞在」 */
export function rentalPriceLabel(item: RentalItem): string {
	const yen = `¥${item.price.toLocaleString("ja-JP")}`;
	return item.charge === "per_night" ? `${yen} / 1泊` : `${yen} / 1回の滞在`;
}

async function fetchOnce(): Promise<unknown> {
	const r = await fetch(RENTAL_ITEMS_URL, {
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

async function fetchRentalItems(): Promise<RentalItems> {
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
		const parsed = parseRentalItems(body);
		if (parsed.skipped.length > 0)
			console.warn(
				`[rental] 値段の無い品（価格指定）は出しません：${parsed.skipped.join("・")}`,
			);
		return parsed;
	}
	fail(`${waits.length} 回読んで読めなかった（${last}）`);
}

let loading: Promise<RentalItems> | null = null;

/** ビルドの中で1回だけ読む（2回目からは同じ結果を返す） */
export function loadRentalItems(): Promise<RentalItems> {
	if (!loading) loading = fetchRentalItems();
	return loading;
}
