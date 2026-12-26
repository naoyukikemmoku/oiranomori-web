// /now/ の一番上の写真の一覧（OirasApp の公開 API）。サーバー（ビルド時）とクライアント共用。
// 季節×場面の枠ごとに、ナオが App の管理画面で写真を入れ替える。HP は読むだけ。
// ブラウザで読めない・形が違うときは、ビルド時の一覧を使い続ける。使っている一覧でその枠が空・
// 一覧が1つも無い・写真が読み込めないときは、呼ぶ側が src/data/nowPhotos.ts の写真を出す
// （ほかの季節や場面の写真では代用しない）。決め方の正本は docs/spec.md §12.5。

import { type NowScene, photoIndex } from "./nowScene";
import type { NowJson } from "./nowWeather";

export const NOW_PHOTOS_API =
	"https://oiranomori.com/app/weather/api/public/now_photos.php";
const TIMEOUT_MS = 10_000;

const SEASONS = ["spring", "summer", "autumn", "winter"] as const;
type Season = (typeof SEASONS)[number];

export type BookPhoto = {
	alt: string;
	/** 切り抜きの位置（object-position）。pc＝768px 以上・sp＝767px 以下 */
	pc: string;
	sp: string;
	width: number;
	height: number;
	/** 小さい順 */
	urls: { width: number; url: string }[];
};
export type PhotoBook = {
	/** まだ一度も写真を入れ替えていないときは null（slots は空） */
	seasons: Record<Season, { start: string; end: string }> | null;
	/** 鍵は「季節/場面」。写真のある枠だけ */
	slots: Record<string, BookPhoto[]>;
};

const MD = /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const POSITION = /^\d{1,3}(\.\d+)?% \d{1,3}(\.\d+)?%$/;
// 決めた置き場所のものだけ。srcset の区切り（空白・カンマ）や上の階層へ戻る「..」は通さない
const PHOTO_URL = /^https:\/\/media\.oiranomori\.jp\/now\/(?!.*\.\.)[\w./-]+$/;

const isSize = (n: unknown): n is number =>
	typeof n === "number" && Number.isInteger(n) && n > 0;
const positionOf = (v: unknown): string =>
	typeof v === "string" && POSITION.test(v) ? v : "50% 50%";

function parsePhoto(p: NowJson | null): BookPhoto | null {
	if (!isSize(p?.width) || !isSize(p?.height) || !Array.isArray(p.urls))
		return null;
	const urls = (p.urls as NowJson[])
		.filter(
			(u) =>
				isSize(u?.width) && typeof u.url === "string" && PHOTO_URL.test(u.url),
		)
		.map((u) => ({ width: u.width as number, url: u.url as string }))
		.sort((a, b) => a.width - b.width);
	if (urls.length === 0) return null;
	return {
		alt: typeof p.alt === "string" ? p.alt : "",
		pc: positionOf(p.pc_position),
		sp: positionOf(p.sp_position),
		width: p.width,
		height: p.height,
		urls,
	};
}

/** API の返事から、使う値だけを取り出す。形が違うときは null（写真がまだ無い返事は、空の一覧として返す） */
export function parsePhotoBook(d: NowJson | null): PhotoBook | null {
	if (d?.ok !== true || d.format !== 1 || !Array.isArray(d.slots)) return null;
	if (d.seasons === null && d.slots.length === 0)
		return { seasons: null, slots: {} };
	const seasons = {} as NonNullable<PhotoBook["seasons"]>;
	for (const s of SEASONS) {
		const { start, end } = d.seasons?.[s] ?? {};
		if (typeof start !== "string" || !MD.test(start)) return null;
		if (typeof end !== "string" || !MD.test(end)) return null;
		seasons[s] = { start, end };
	}
	const slots: PhotoBook["slots"] = {};
	for (const slot of d.slots as NowJson[]) {
		if (!Array.isArray(slot?.photos)) continue;
		const photos = (slot.photos as NowJson[])
			.map(parsePhoto)
			.filter((p) => p !== null);
		if (photos.length > 0) slots[`${slot.season}/${slot.scene}`] = photos;
	}
	return { seasons, slots };
}

/** 一覧を読む。読めない・10秒で返らない・形が違うときは null（投げない） */
export async function fetchPhotoBook(): Promise<PhotoBook | null> {
	try {
		const r = await fetch(NOW_PHOTOS_API, {
			signal: AbortSignal.timeout(TIMEOUT_MS),
		});
		if (!r.ok) throw new Error(`HTTP ${r.status}`);
		return parsePhotoBook(await r.json());
	} catch (e) {
		console.warn("[now] 写真の一覧の取得に失敗:", e);
		return null;
	}
}

/** その日の季節（start・end の両端を含む。start > end は年をまたぐ） */
function seasonOf(book: PhotoBook, date: string): Season | null {
	const { seasons } = book;
	if (!seasons) return null;
	const md = date.slice(5); // "MM-DD"
	return (
		SEASONS.find((s) => {
			const { start, end } = seasons[s];
			return start <= end ? md >= start && md <= end : md >= start || md <= end;
		}) ?? null
	);
}

/** その日のその場面の1枚（日替わり・同じ日は同じ写真）。枠が空なら null */
export function pickBookPhoto(
	book: PhotoBook | null,
	scene: NowScene,
	date: string,
): BookPhoto | null {
	if (!book) return null;
	const list = book.slots[`${seasonOf(book, date)}/${scene}`];
	return list ? list[photoIndex(list.length, date)] : null;
}

/**
 * img に渡す値（ビルド時の HTML とブラウザの差し替えで同じものを使う）。
 * sizes は、枠いっぱいに切り抜くときの写真の幅。枠の高さは .now-hero の min-height と同じ。
 * スマホは縦長の枠なので写真の幅が画面の3倍ほどになるが、いちばん大きい写し（1MB 近いものがある）を
 * 避けて 1600px の写しになる値にする。
 */
export function photoAttrs(p: BookPhoto) {
	const ratio = (p.width / p.height).toFixed(3);
	return {
		alt: p.alt,
		src: p.urls[p.urls.length - 1].url,
		srcset: p.urls.map((u) => `${u.url} ${u.width}w`).join(", "),
		sizes: `(max-width: 767px) max(100vw, 500px), max(100vw, calc(clamp(700px, 56vw, 790px) * ${ratio}))`,
		style: `--pos-sp:${p.sp};--pos:${p.pc}`,
	};
}
