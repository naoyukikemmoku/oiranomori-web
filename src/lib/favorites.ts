// おいらの愛用品（/favorites/）の材料＝OirasApp の「HP に出す版」（愛用品の管理画面の［HP に出す版を作る］で切り出す）。
// ビルドのときにだけ読む（ブラウザでは読まない）。読めない・知らない format・形が外れたら throw してビルドを止める
// （空や古い形で公開しない。Cloudflare Pages は前に成功したビルドを出し続ける）。場内マップ（campMap.ts）と同じ作り。
// 取り決めの正本は OirasApp 側：docs/favorites/favorites_spec.md §8・§9（写真と format 2）・docs/ref_apis.md §7-4（hp_items.php）。
// 1回のビルドで読むのは1回だけ（入口・1品・話のページが同じ版を指すように）。
//
// 話（/favorites/<英字の名前>/）の原稿は src/data/favorite-stories/<英字の名前>.ts に置く。
// 原稿は品を favorite_id で呼び、品名・メーカー・型番・紹介文・購入先は版から差し込む。
// 原稿の文には [写真N] の行を書ける（版の写真を番号で呼ぶ）。
// 版に無い品の番号・写真の番号を呼んだらビルドを止める（resolveStories）。

// 読む中身の形（format）。App が形を変えたら番号が上がる＝ここも合わせて直すまでビルドを止める。
// format 2 ＝写真入り（App の既定は format 1 のままなので、?format=2 を付けて読む）
const FORMAT = 2;

// 手元の試験のときだけ、環境変数 FAVORITES_API_URL で読む先を替えられる（写真ありの仮の版を返す手元のサーバー）。
// Cloudflare Pages には設定しない
export const FAVORITES_URL =
	process.env.FAVORITES_API_URL ||
	`https://oiranomori.com/app/favorites/api/hp_items.php?format=${FORMAT}`;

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
	/** その品に結びつけた公開の写真（並びの順）。1つ目が顔。無ければ空（画面は何も出さない） */
	photos: FavoritePhoto[];
};

/** 版の写真1枚。url＝見る写し（長辺 1600）、thumbUrl＝小さい写し（長辺 600 ほど）。どちらも R2（media.oiranomori.jp） */
export type FavoritePhoto = {
	id: number;
	url: string;
	thumbUrl: string;
	width: number;
	height: number;
	thumbWidth: number;
	thumbHeight: number;
	/** 写真の下に出す説明。空は null */
	caption: string | null;
	/** 結びつけた品（版に入る品だけ）。無ければ null */
	favoriteId: number | null;
	/** alt：説明、無ければ結びつけた品の名前、品に結びついていなければ空 */
	alt: string;
};

export type Favorites = {
	snapshotId: number;
	createdAt: string;
	fields: FavoriteField[];
	items: FavoriteItem[];
	/** 版に入った公開の写真すべて（品に結びつけていない写真も） */
	photos: Map<number, FavoritePhoto>;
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

function httpsUrl(o: Obj, k: string, where: string): string {
	const v = str(o, k, where);
	if (!/^https:\/\/\S+$/.test(v))
		fail(`${where} の ${k} が https の URL でない`);
	return v;
}

function parsePhoto(p: unknown, where: string): Omit<FavoritePhoto, "alt"> {
	if (!isObj(p)) fail(`${where} がオブジェクトでない`);
	if (!("favorite_id" in p)) fail(`${where} に favorite_id が無い`);
	const fid = p.favorite_id;
	if (
		fid !== null &&
		(typeof fid !== "number" || !Number.isInteger(fid) || fid < 1)
	)
		fail(`${where} の favorite_id が 1 以上の整数でも null でもない`);
	return {
		id: posInt(p, "photo_id", where),
		url: httpsUrl(p, "url", where),
		thumbUrl: httpsUrl(p, "thumb_url", where),
		width: posInt(p, "width", where),
		height: posInt(p, "height", where),
		thumbWidth: posInt(p, "thumb_width", where),
		thumbHeight: posInt(p, "thumb_height", where),
		caption: strOrNull(p, "caption", where)?.trim() ?? null,
		favoriteId: fid,
	};
}

function parsePhotoIds(o: Obj, where: string): number[] {
	return arr(o, "photo_ids", where).map((v, i) => {
		if (typeof v !== "number" || !Number.isInteger(v) || v < 1)
			fail(`${where} の photo_ids[${i}] が 1 以上の整数でない`);
		return v;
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

	const rawPhotos = arr(body, "photos", "応答");
	if (snap.photo_count !== rawPhotos.length)
		fail(
			`snapshot の photo_count（${String(snap.photo_count)}）と photos の数（${rawPhotos.length}）が違う`,
		);
	const photoList = rawPhotos.map((p, i) => parsePhoto(p, `photos[${i}]`));

	const seen = new Set<number>();
	const photoIdsOf = new Map<number, number[]>();
	const parsed = rawItems.map((it, i) => {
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
		photoIdsOf.set(id, parsePhotoIds(it, w));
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
		};
	});

	// 写真：番号は重ならない・結びつけた品は版に入る品・alt は説明→品名→空
	const nameOf = new Map(parsed.map((it) => [it.id, it.name]));
	const photos = new Map<number, FavoritePhoto>();
	for (const p of photoList) {
		if (photos.has(p.id)) fail(`photos の photo_id ${p.id} が重なっている`);
		if (p.favoriteId !== null && !nameOf.has(p.favoriteId))
			fail(`写真 ${p.id} の favorite_id ${p.favoriteId} が版の品に無い`);
		const alt =
			p.caption ??
			(p.favoriteId !== null ? (nameOf.get(p.favoriteId) ?? "") : "");
		photos.set(p.id, { ...p, alt });
	}

	const items: FavoriteItem[] = parsed.map((it) => {
		const ids = photoIdsOf.get(it.id) ?? [];
		if (new Set(ids).size !== ids.length)
			fail(`品 ${it.id} の photo_ids に同じ番号が重なっている`);
		const own = ids.map((pid) => {
			const p = photos.get(pid);
			if (!p) fail(`品 ${it.id} の photo_ids の写真 ${pid} が photos に無い`);
			if (p.favoriteId !== it.id)
				fail(
					`品 ${it.id} の photo_ids の写真 ${pid} が別の品（${String(p.favoriteId)}）に結びついている`,
				);
			return p;
		});
		for (const pid of photoRefs(it.introText))
			if (!photos.has(pid))
				fail(`品 ${it.id} の紹介文が呼ぶ [写真${pid}] が photos に無い`);
		for (const log of it.logs)
			for (const pid of photoRefs(log.text))
				if (!photos.has(pid))
					fail(
						`品 ${it.id} の記録 ${log.logId} の文が呼ぶ [写真${pid}] が photos に無い`,
					);
		return { ...it, photos: own };
	});

	return { snapshotId, createdAt, fields, items, photos };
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
 * 文を段落と行に分ける（改行を保つ）。空行＝段落の区切り（<p>）、
 * 段落の中の改行＝行の区切り（<br />）。写真の行は見ない（ただの行のまま）。
 * 品の紹介文・記録の文・話の原稿は、写真の行を写真にする textParts を使う（FavoriteText に photos を渡す）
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

// 写真の行：[写真12] だけの1行（前後の空白は可・半角の角かっこと半角の数字だけ）。
// App の決まり（src/Favorites/FavoritesPhotos.php の MARKER_RE）と同じ式。行の途中・全角の書き方は文のまま
const PHOTO_LINE = /^[\s\p{Z}]*\[写真([1-9][0-9]{0,8})\][\s\p{Z}]*$/u;

/** その行が写真の行なら写真の番号、違えば null */
export function photoLineId(line: string): number | null {
	const m = PHOTO_LINE.exec(line);
	return m ? Number(m[1]) : null;
}

export type TextPart =
	| { kind: "p"; lines: string[] }
	| { kind: "photo"; photoId: number };

/**
 * 品の紹介文・記録の文・話の原稿の文を、段落と写真に分ける。空行＝段落の区切り、段落の中の改行＝行の区切り（textParagraphs と同じ）。
 * 写真の行は段落を分ける（前の行は1つの段落・写真・後の行は次の段落）
 */
export function textParts(text: string | null): TextPart[] {
	if (!text) return [];
	const parts: TextPart[] = [];
	let lines: string[] = [];
	const flush = () => {
		if (lines.length) parts.push({ kind: "p", lines });
		lines = [];
	};
	for (const raw of text.replace(/\r\n?/g, "\n").split("\n")) {
		const pid = photoLineId(raw);
		if (pid !== null) {
			flush();
			parts.push({ kind: "photo", photoId: pid });
			continue;
		}
		const l = raw.trim();
		if (l === "") flush();
		else lines.push(l);
	}
	flush();
	return parts;
}

/** 文が呼んでいる写真の番号（出てくる順・重なりあり） */
export function photoRefs(text: string | null): number[] {
	return textParts(text).flatMap((p) =>
		p.kind === "photo" ? [p.photoId] : [],
	);
}

/** 1品のページの「ほかの写真」：品の写真のうち、顔（1つ目）にも、紹介文と公開した記録の文の写真の行にも使っていないもの（並びの順） */
export function otherPhotos(item: FavoriteItem): FavoritePhoto[] {
	const inText = new Set([
		...photoRefs(item.introText),
		...item.logs.flatMap((log) => photoRefs(log.text)),
	]);
	return item.photos.slice(1).filter((p) => !inText.has(p.id));
}

/** 写真の行を除いた、空でない行をすべて（meta description・カードの文の用） */
export function textLines(text: string | null): string[] {
	return textParts(text).flatMap((p) => (p.kind === "p" ? p.lines : []));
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

/** 品を番号（favorite_id）で呼ぶ節。lead には [写真N] の行を書ける */
export type StoryItems = {
	kind: "items";
	heading: string;
	lead?: string;
	items: number[];
};

/** 文と写真だけ（[写真N] の行を書ける。空行＝段落の区切り） */
export type StoryText = { kind: "text"; text: string };

export type StoryBlock = StoryTable | StoryItems | StoryText;

export type FavoriteStoryDraft = {
	title: string;
	/** 前置き（[写真N] の行を書ける） */
	lead: string;
	/** 公開した日（YYYY-MM-DD） */
	published: string;
	/** 原稿を最後に直した日（YYYY-MM-DD） */
	updated: string;
	blocks: StoryBlock[];
};

export type ResolvedBlock =
	| StoryTable
	| StoryText
	| (Omit<StoryItems, "items"> & { kind: "items"; items: FavoriteItem[] });

export type FavoriteStory = Omit<FavoriteStoryDraft, "blocks"> & {
	slug: string;
	blocks: ResolvedBlock[];
	/** 原稿の中の最初の [写真N] の写真（前置き→ブロックの順。品の紹介文の中の写真は数えない）。入口の話のカードに出す */
	firstPhoto: FavoritePhoto | null;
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
		// 原稿の文が呼ぶ写真（前置き→ブロックの順）。版に無い番号はビルドを止める（品の番号と同じ）
		const refs: number[] = [...photoRefs(d.lead)];
		const blocks: ResolvedBlock[] = d.blocks.map((b, i) => {
			if (b.kind === "text") {
				if (typeof b.text !== "string" || b.text.trim() === "")
					storyFail(slug, `blocks[${i}] の text が空`);
				refs.push(...photoRefs(b.text));
				return b;
			}
			if (b.kind === "table") {
				for (const r of b.rows)
					if (r.cells.length !== b.columns.length)
						storyFail(
							slug,
							`blocks[${i}] の表の「${r.label}」の行の数が列の数と違う`,
						);
				return b;
			}
			refs.push(...photoRefs(b.lead ?? null));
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
		for (const pid of refs)
			if (!fav.photos.has(pid))
				storyFail(slug, `[写真${pid}] が版（${fav.snapshotId}）の写真に無い`);
		const fieldCodes = new Set(used.map((it) => it.field));
		return {
			slug,
			title: d.title,
			lead: d.lead,
			published: d.published,
			updated: d.updated,
			blocks,
			firstPhoto: refs.length ? (fav.photos.get(refs[0]) ?? null) : null,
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
