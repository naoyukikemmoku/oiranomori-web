// 売店（/shop/）の品の名前・値段・単位の材料＝OirasApp の商品マスタの「版」。
// ビルドのときにだけ読む（ブラウザでは読まない）。品名と金額は HTML に焼き込む（JS で読み込まない）。
// 読めない・知らない format・形が外れたら throw してビルドを止める
// （空や古い形で公開しない。Cloudflare Pages は前に成功したビルドを出し続ける）。場内マップ（campMap.ts）・愛用品（favorites.ts）と同じ作り。
// 取り決めの正本は OirasApp 側：docs/spec_register.md・docs/ref_apis.md（shop_items.php）。
// 1回のビルドで読むのは1回だけ。

export const SHOP_ITEMS_URL =
	"https://oiranomori.com/app/camp/api/shop_items.php";

// 読む中身の形（format）。App が形を変えたら番号が上がる＝ここも合わせて直すまでビルドを止める
const FORMAT = 1;

// 量り売りの単位（値段を「1円 / 1g」の形で出す単位）
const MEASURE_UNITS = new Set(["g", "kg", "ml", "L"]);

export type ShopItem = {
	itemId: number;
	name: string;
	category: string;
	position: number;
	price: number | null;
	unitName: string | null;
	unitDecimals: number | null;
	firewood: boolean;
	// セルフレジで実際に買える品（App の版の selfreg）
	selfreg: boolean;
};

export type ShopCategory = { name: string; items: ShopItem[] };

export type ShopItems = {
	snapshotId: number;
	createdAt: string;
	itemCount: number;
	// 版の categories の順。品の無い分類は入れない
	categories: ShopCategory[];
	// 上の categories の順に、その中は position の順に並べた全品
	items: ShopItem[];
};

class ShopItemsError extends Error {}

function fail(msg: string): never {
	throw new ShopItemsError(
		`[shop] 売店の商品マスタの版が読めないので、ビルドを止めます：${msg}（${SHOP_ITEMS_URL}）`,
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
	return v.trim() === "" ? null : v;
}

function int(o: Obj, k: string, where: string, min: number): number {
	const v = has(o, k, where);
	if (typeof v !== "number" || !Number.isInteger(v) || v < min)
		fail(`${where} の ${k} が ${min} 以上の整数でない`);
	return v;
}

function intOrNull(
	o: Obj,
	k: string,
	where: string,
	min: number,
): number | null {
	const v = has(o, k, where);
	if (v === null) return null;
	if (typeof v !== "number" || !Number.isInteger(v) || v < min)
		fail(`${where} の ${k} が ${min} 以上の整数でも null でもない`);
	return v;
}

function priceOrNull(o: Obj, where: string): number | null {
	const v = has(o, "price", where);
	if (v === null) return null;
	if (typeof v !== "number" || !Number.isFinite(v) || v < 0)
		fail(`${where} の price が 0 以上の数でも null でもない`);
	return v;
}

/** 公開 API の応答（JSON を解いたもの）を確かめて、ページで使う形にする。外れたら throw */
export function parseShopItems(body: unknown): ShopItems {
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

	const rawCats = body.categories;
	if (!Array.isArray(rawCats) || rawCats.length === 0)
		fail("categories が空か配列でない");
	const catNames = rawCats.map((c, i) => {
		if (typeof c !== "string" || c.trim() === "")
			fail(`categories[${i}] が空か文字でない`);
		return c;
	});
	if (new Set(catNames).size !== catNames.length)
		fail("categories に同じ名前が重なっている");

	const rawItems = body.items;
	if (!Array.isArray(rawItems)) fail("items が配列でない");
	if (rawItems.length === 0) fail("items が空");
	if (itemCount !== rawItems.length)
		fail(
			`snapshot の item_count（${itemCount}）と items の数（${rawItems.length}）が違う`,
		);

	const seen = new Set<number>();
	const parsed: ShopItem[] = rawItems.map((it, i) => {
		const w = `items[${i}]`;
		if (!isObj(it)) fail(`${w} がオブジェクトでない`);
		const itemId = int(it, "item_id", w, 1);
		if (seen.has(itemId)) fail(`${w} の item_id ${itemId} が重なっている`);
		seen.add(itemId);
		const category = str(it, "category", w);
		if (!catNames.includes(category))
			fail(
				`${w}（item_id ${itemId}）の category ${category} が categories に無い`,
			);
		const firewood = has(it, "firewood", w);
		if (typeof firewood !== "boolean")
			fail(`${w} の firewood が true でも false でもない`);
		const selfreg = has(it, "selfreg", w);
		if (typeof selfreg !== "boolean")
			fail(`${w} の selfreg が true でも false でもない`);
		return {
			itemId,
			name: str(it, "name", w),
			category,
			position: int(it, "position", w, 0),
			price: priceOrNull(it, w),
			unitName: strOrNull(it, "unit_name", w),
			unitDecimals: intOrNull(it, "unit_decimals", w, 0),
			firewood,
			selfreg,
		};
	});

	const categories: ShopCategory[] = catNames
		.map((name) => ({
			name,
			items: parsed
				.filter((it) => it.category === name)
				.sort((a, b) => a.position - b.position || a.itemId - b.itemId),
		}))
		.filter((c) => c.items.length > 0);
	const items = categories.flatMap((c) => c.items);

	return { snapshotId, createdAt, itemCount, categories, items };
}

/** 量り売りの単位（g・kg・ml・L）か */
export function isMeasured(item: ShopItem): boolean {
	return item.unitName !== null && MEASURE_UNITS.has(item.unitName);
}

/** 量り売りの表に入る品：単位が g・kg・ml・L で、薪でない品 */
export function isBulk(item: ShopItem): boolean {
	return !item.firewood && isMeasured(item);
}

/** 「1,000円」。量り売りの単位の品は「1円 / 1g」。値段の無い品は null（薪・時価は呼ぶ側で出し分ける） */
export function priceLabel(item: ShopItem): string | null {
	if (item.price === null) return null;
	const yen = `${item.price.toLocaleString("ja-JP")}円`;
	return isMeasured(item) ? `${yen} / 1${item.unitName}` : yen;
}

async function fetchOnce(): Promise<unknown> {
	const r = await fetch(SHOP_ITEMS_URL, {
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

async function fetchShopItems(): Promise<ShopItems> {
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
		return parseShopItems(body);
	}
	fail(`${waits.length} 回読んで読めなかった（${last}）`);
}

let loading: Promise<ShopItems> | null = null;

/** ビルドの中で1回だけ読む（2回目からは同じ結果を返す） */
export function loadShopItems(): Promise<ShopItems> {
	if (!loading) loading = fetchShopItems();
	return loading;
}
