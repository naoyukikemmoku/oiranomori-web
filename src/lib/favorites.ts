// おいらの愛用品（/favorites/）の材料＝OirasApp の「HP に出す版」（愛用品の管理画面の［HP に出す版を作る］で切り出す）。
// ビルドのときにだけ読む（ブラウザでは読まない）。読めない・知らない format・形が外れたら throw してビルドを止める
// （空や古い形で公開しない。Cloudflare Pages は前に成功したビルドを出し続ける）。場内マップ（campMap.ts）と同じ作り。
// 取り決めの正本は OirasApp 側：docs/spec_favorites.md §8・docs/ref_apis.md §7-4（hp_items.php）。
// 1回のビルドで読むのは1回だけ（入口・1品・話のページが同じ版を指すように）。
//
// 話（/favorites/<英字の名前>/）の原稿は src/data/favorite-stories/<英字の名前>.ts に置く。
// 原稿は品を favorite_id で呼び、品名・メーカー・型番・紹介文・購入先は版から差し込む。
// 版に無い番号を呼んだらビルドを止める（resolveStories）。

export const FAVORITES_URL =
	"https://oiranomori.com/app/favorites/api/hp_items.php";

// 読む中身の形（format）。App が形を変えたら番号が上がる＝ここも合わせて直すまでビルドを止める
const FORMAT = 1;

export type FavoriteStatus = "in_use" | "retired";

export const STATUS_LABEL: Record<FavoriteStatus, string> = {
	in_use: "使用中",
	retired: "引退",
};

export type FavoriteField = { code: string; name: string };

export type FavoriteShop = {
	shop: string;
	shopName: string;
	itemCode: string | null;
	url: string | null;
};

export type FavoriteLog = { logId: number; usedOn: string; text: string };

export type FavoriteItem = {
	id: number;
	name: string;
	maker: string | null;
	modelNo: string | null;
	field: string;
	fieldName: string;
	status: FavoriteStatus;
	introText: string | null;
	shops: FavoriteShop[];
	logs: FavoriteLog[];
	// 写真は後の回で App が photos のキーを足し format を上げる。今の版（format 1）には無いので空。
	// 画面は写真があるときだけ出す（空の枠は出さない）
	photos: string[];
};

export type Favorites = {
	snapshotId: number;
	createdAt: string;
	fields: FavoriteField[];
	items: FavoriteItem[];
};

class FavoritesError extends Error {}

function fail(msg: string): never {
	throw new FavoritesError(
		`[favorites] 愛用品の HP に出す版が読めないので、ビルドを止めます：${msg}（${FAVORITES_URL}）`,
	);
}

type Obj = Record<string, unknown>;

function isObj(v: unknown): v is Obj {
	return typeof v === "object" && v !== null && !Array.isArray(v);
}

function str(o: Obj, k: string, where: string): string {
	const v = o[k];
	if (typeof v !== "string" || v.trim() === "")
		fail(`${where} の ${k} が空か文字でない`);
	return v;
}

function strOrNull(o: Obj, k: string, where: string): string | null {
	if (!(k in o)) fail(`${where} に ${k} が無い`);
	const v = o[k];
	if (v === null) return null;
	if (typeof v !== "string") fail(`${where} の ${k} が文字でも null でもない`);
	return v.trim() === "" ? null : v;
}

function posInt(o: Obj, k: string, where: string): number {
	const v = o[k];
	if (typeof v !== "number" || !Number.isInteger(v) || v < 1)
		fail(`${where} の ${k} が 1 以上の整数でない`);
	return v;
}

function arr(o: Obj, k: string, where: string): unknown[] {
	const v = o[k];
	if (!Array.isArray(v)) fail(`${where} の ${k} が配列でない`);
	return v;
}

function parseShop(s: unknown, where: string): FavoriteShop {
	if (!isObj(s)) fail(`${where} がオブジェクトでない`);
	const url = strOrNull(s, "url", where);
	if (url !== null && !/^https?:\/\/\S+$/.test(url))
		fail(`${where} の url が http(s) の URL でない`);
	const itemCode = strOrNull(s, "item_code", where);
	if (itemCode !== null && /\s/.test(itemCode.trim()))
		fail(`${where} の item_code に空白がある`);
	return {
		shop: str(s, "shop", where),
		shopName: str(s, "shop_name", where),
		itemCode: itemCode?.trim() ?? null,
		url,
	};
}

function parseLog(l: unknown, where: string): FavoriteLog {
	if (!isObj(l)) fail(`${where} がオブジェクトでない`);
	const usedOn = str(l, "used_on", where);
	if (!/^\d{4}-\d{2}-\d{2}$/.test(usedOn))
		fail(`${where} の used_on が YYYY-MM-DD でない`);
	return {
		logId: posInt(l, "log_id", where),
		usedOn,
		text: str(l, "text", where),
	};
}

function parsePhotos(o: Obj, where: string): string[] {
	if (!("photos" in o)) return [];
	const v = o.photos;
	if (!Array.isArray(v)) fail(`${where} の photos が配列でない`);
	return v.map((p, i) => {
		if (typeof p !== "string" || !/^https:\/\/\S+$/.test(p))
			fail(`${where} の photos[${i}] が https の URL でない`);
		return p;
	});
}

/** 公開 API の応答（JSON を解いたもの）を確かめて、ページで使う形にする。外れたら throw */
export function parseFavorites(body: unknown): Favorites {
	if (!isObj(body)) fail("応答が JSON のオブジェクトでない");
	if (body.ok !== true)
		fail(`ok が true でない（error: ${String(body.error ?? "なし")}）`);
	if (body.format !== FORMAT)
		fail(
			`format が ${FORMAT} でない（${String(body.format)}）＝HP 側を新しい形に合わせるまで止める`,
		);
	const snap = body.snapshot;
	if (!isObj(snap)) fail("snapshot がオブジェクトでない");
	const snapshotId = posInt(snap, "id", "snapshot");
	const createdAt = str(snap, "created_at", "snapshot");
	if (!/^\d{4}-\d{2}-\d{2}T/.test(createdAt))
		fail("snapshot の created_at が日時でない");

	const fields: FavoriteField[] = arr(body, "fields", "応答").map((f, i) => {
		const w = `fields[${i}]`;
		if (!isObj(f)) fail(`${w} がオブジェクトでない`);
		return { code: str(f, "code", w), name: str(f, "name", w) };
	});
	const fieldByCode = new Map(fields.map((f) => [f.code, f]));
	if (fieldByCode.size !== fields.length) fail("fields の code が重なっている");

	const rawItems = arr(body, "items", "応答");
	if (rawItems.length === 0) fail("items が空");
	if (snap.item_count !== rawItems.length)
		fail(
			`snapshot の item_count（${String(snap.item_count)}）と items の数（${rawItems.length}）が違う`,
		);

	const seen = new Set<number>();
	const items: FavoriteItem[] = rawItems.map((it, i) => {
		const w = `items[${i}]`;
		if (!isObj(it)) fail(`${w} がオブジェクトでない`);
		const id = posInt(it, "favorite_id", w);
		if (seen.has(id)) fail(`${w} の favorite_id ${id} が重なっている`);
		seen.add(id);
		const field = str(it, "field", w);
		const f = fieldByCode.get(field);
		if (!f) fail(`${w} の field ${field} が fields に無い`);
		const status = it.status;
		if (status !== "in_use" && status !== "retired")
			fail(
				`${w} の status が in_use でも retired でもない（${String(status)}）`,
			);
		return {
			id,
			name: str(it, "name", w),
			maker: strOrNull(it, "maker", w),
			modelNo: strOrNull(it, "model_no", w),
			field,
			fieldName: f.name,
			status,
			introText: strOrNull(it, "intro_text", w),
			shops: arr(it, "shops", w).map((s, j) =>
				parseShop(s, `${w}.shops[${j}]`),
			),
			logs: arr(it, "logs", w).map((l, j) => parseLog(l, `${w}.logs[${j}]`)),
			photos: parsePhotos(it, w),
		};
	});

	return { snapshotId, createdAt, fields, items };
}

async function fetchOnce(): Promise<unknown> {
	const r = await fetch(FAVORITES_URL, {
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

async function fetchFavorites(): Promise<Favorites> {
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
		return parseFavorites(body);
	}
	fail(`${waits.length} 回読んで読めなかった（${last}）`);
}

let loading: Promise<Favorites> | null = null;

/** ビルドの中で1回だけ読む（2回目からは同じ結果を返す） */
export function loadFavorites(): Promise<Favorites> {
	if (!loading) loading = fetchFavorites();
	return loading;
}

// ───────────────────────────────────────────────────────────────
//  購入先のリンク
//  Amazon で商品番号（ASIN）があれば https://www.amazon.co.jp/dp/<商品番号>、無ければ url。
//  Amazon 以外の店は url だけを使う（商品番号から店のページを組み立てない）。
//  行き先が決まらない購入先は出さない。アフィリエイトの ID はまだ無い（付けない）。
// ───────────────────────────────────────────────────────────────

export type ShopLink = { label: string; href: string; shop: string };

export function shopHref(s: FavoriteShop): string | null {
	if (s.shop === "amazon" && s.itemCode)
		return `https://www.amazon.co.jp/dp/${encodeURIComponent(s.itemCode)}`;
	return s.url;
}

export function shopLinks(item: FavoriteItem): ShopLink[] {
	const links: ShopLink[] = [];
	for (const s of item.shops) {
		const href = shopHref(s);
		if (!href) {
			console.warn(
				`[favorites] 品 ${item.id}（${item.name}）の購入先 ${s.shop} は行き先の URL が決まらないので出さない（商品番号だけで url が無い）`,
			);
			continue;
		}
		links.push({ label: `${s.shopName}で見る`, href, shop: s.shop });
	}
	return links;
}

// ───────────────────────────────────────────────────────────────
//  文の扱い
// ───────────────────────────────────────────────────────────────

/**
 * 紹介文・記録の文を段落と行に分ける（改行を保つ）。空行＝段落の区切り（<p>）、
 * 段落の中の改行＝行の区切り（<br />）。入口の紹介文と同じ決まり。
 */
export function textParagraphs(text: string | null): string[][] {
	if (!text) return [];
	return text
		.replace(/\r\n?/g, "\n")
		.split(/\n[ \t　]*\n/)
		.map((p) =>
			p
				.split("\n")
				.map((l) => l.trim())
				.filter((l) => l.length > 0),
		)
		.filter((lines) => lines.length > 0);
}

/** 空でない行をすべて（meta description 用） */
export function textLines(text: string | null): string[] {
	return textParagraphs(text).flat();
}

/** 紹介文の最初の行（入口のカードに出す） */
export function firstLine(text: string | null): string | null {
	return textLines(text)[0] ?? null;
}

/** メーカー・型番の行。どちらも空なら null */
export function makerLine(item: FavoriteItem): string | null {
	const parts = [
		item.maker,
		item.modelNo ? `型番 ${item.modelNo}` : null,
	].filter((p): p is string => p !== null);
	return parts.length ? parts.join("　") : null;
}

/** "2026-12-01" → "2026年12月1日" */
export function formatDate(ymd: string): string {
	const [y, m, d] = ymd.split("-").map(Number);
	return `${y}年${m}月${d}日`;
}

/** フッターの「最終更新」に出す年月（"2026-12-08..." → "2026年12月"）。日付は JST のまま文字から取る */
export function monthLabel(ymd: string): string {
	const [y, m] = ymd.slice(0, 10).split("-").map(Number);
	return `${y}年${m}月`;
}

/** 分野ごとの品（分野の並びは版の fields の順・品の無い分野は出さない・品の並びは版の順） */
export function itemsByField(
	fav: Favorites,
): { field: FavoriteField; items: FavoriteItem[] }[] {
	return fav.fields
		.map((field) => ({
			field,
			items: fav.items.filter((it) => it.field === field.code),
		}))
		.filter((g) => g.items.length > 0);
}

// ───────────────────────────────────────────────────────────────
//  話（原稿は src/data/favorite-stories/*.ts）
// ───────────────────────────────────────────────────────────────

/** 表（1行目は見出しの列。cells は columns と同じ数） */
export type StoryTable = {
	kind: "table";
	heading: string;
	columns: string[];
	rows: { label: string; cells: string[] }[];
};

/** 品を番号（favorite_id）で呼ぶ節 */
export type StoryItems = {
	kind: "items";
	heading: string;
	lead?: string;
	items: number[];
};

export type StoryBlock = StoryTable | StoryItems;

export type FavoriteStoryDraft = {
	title: string;
	lead: string;
	/** 公開した日（YYYY-MM-DD） */
	published: string;
	/** 原稿を最後に直した日（YYYY-MM-DD） */
	updated: string;
	blocks: StoryBlock[];
};

export type ResolvedBlock =
	| StoryTable
	| (Omit<StoryItems, "items"> & { kind: "items"; items: FavoriteItem[] });

export type FavoriteStory = Omit<FavoriteStoryDraft, "blocks"> & {
	slug: string;
	blocks: ResolvedBlock[];
	/** 話に出てくる品（重なりなし・出てくる順） */
	items: FavoriteItem[];
	/** 話に出てくる品の分野（版の fields の順） */
	fields: FavoriteField[];
};

const storyModules = import.meta.glob<{ default: FavoriteStoryDraft }>(
	"../data/favorite-stories/*.ts",
	{ eager: true },
);

function storyFail(slug: string, msg: string): never {
	throw new FavoritesError(
		`[favorites] 話の原稿 src/data/favorite-stories/${slug}.ts が版と合わないので、ビルドを止めます：${msg}`,
	);
}

/** 話の原稿を読み、呼んだ番号を版の品に差し替える。版に無い番号があれば throw（ビルドを止める）。並びは公開した日の新しい順 */
export function resolveStories(fav: Favorites): FavoriteStory[] {
	const byId = new Map(fav.items.map((it) => [it.id, it]));
	const stories = Object.entries(storyModules).map(([path, mod]) => {
		const slug = path.replace(/^.*\//, "").replace(/\.ts$/, "");
		if (!/^[a-z][a-z0-9-]*$/.test(slug))
			storyFail(
				slug,
				"ファイルの名前（URL になる）が英小文字で始まる英数字とハイフンでない",
			);
		const d = mod.default;
		if (!d || !d.title || !d.lead || !Array.isArray(d.blocks))
			storyFail(slug, "title・lead・blocks のどれかが無い");
		for (const k of ["published", "updated"] as const)
			if (!/^\d{4}-\d{2}-\d{2}$/.test(d[k] ?? ""))
				storyFail(slug, `${k} が YYYY-MM-DD でない`);
		const seen = new Set<number>();
		const used: FavoriteItem[] = [];
		const blocks: ResolvedBlock[] = d.blocks.map((b, i) => {
			if (b.kind === "table") {
				for (const r of b.rows)
					if (r.cells.length !== b.columns.length)
						storyFail(
							slug,
							`blocks[${i}] の表の「${r.label}」の行の数が列の数と違う`,
						);
				return b;
			}
			const items = b.items.map((id) => {
				const it = byId.get(id);
				if (!it) storyFail(slug, `品 ${id} が版（${fav.snapshotId}）に無い`);
				if (!seen.has(id)) {
					seen.add(id);
					used.push(it);
				}
				return it;
			});
			return { ...b, items };
		});
		const fieldCodes = new Set(used.map((it) => it.field));
		return {
			slug,
			title: d.title,
			lead: d.lead,
			published: d.published,
			updated: d.updated,
			blocks,
			items: used,
			fields: fav.fields.filter((f) => fieldCodes.has(f.code)),
		};
	});
	// 名前は英字で始まるので、品のページ（/favorites/<数字>/）と URL は重ならない
	return stories.sort((a, b) => b.published.localeCompare(a.published));
}

/** その品が出てくる話 */
export function storiesWith(
	stories: FavoriteStory[],
	item: FavoriteItem,
): FavoriteStory[] {
	return stories.filter((s) => s.items.some((it) => it.id === item.id));
}

/** 話の「最終更新」：原稿を直した日と版を作った日の新しいほう */
export function storyUpdated(story: FavoriteStory, fav: Favorites): string {
	const snap = fav.createdAt.slice(0, 10);
	return story.updated > snap ? story.updated : snap;
}
