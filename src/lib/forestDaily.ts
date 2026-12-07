// forest-daily（今日のおいらの森）データ層。
// 旧: microCMS＋日付別SSG。現: OirasApp 公開read API を client-fetch する鮮度 widget。
// microCMS 依存は除去済み（microcms.ts 本体は oshirase が継続使用するため残置）。

export type ForestDaily = {
	id: string;
	title: string;
	body: string;
	postDate: string;
	postType: string[]; // daily / seasonal / special / legacy（旧WPの「今日のおいらの森」）
	imageUrl?: string;
	images?: string[]; // 写真の URL（1枚目＝imageUrl と同じ。2枚目以降は個別ページの本文の下に並べる）
	videoUrl?: string; // YouTube の URL（あるときだけ）
	tempC?: number;
	maxTempC?: number;
	minTempC?: number;
	humidity?: number;
	condition?: string;
	conditionShort?: string;
	url?: string;
	periodVideo?: PeriodVideo | null; // 週・月のタイムラプスの映像（映像を投稿した日の項目にだけある）
	periodWeather?: PeriodWeather | null; // 映像の期間の天気（同じ日の項目にだけある）
};

// 週・月のタイムラプスの映像。音声は入っていない。videoUrl（YouTube）とは別の項目。
export type PeriodVideo = {
	kind: string; // weekly / monthly
	from: string; // 期間の初日 YYYY-MM-DD
	to: string; // 期間の最終日 YYYY-MM-DD
	title?: string | null;
	mp4Url: string; // 横長の mp4
	posterUrl?: string | null; // 横長の表紙 jpg
	durationSec?: number | null;
};

// 映像の期間の天気。数字は平年と並べて出す。無い値は null。
export type PeriodWeather = {
	avgTempC?: number | null;
	avgTempNormalC?: number | null;
	precipMm?: number | null;
	precipNormalMm?: number | null;
	sunshineH?: number | null;
	sunshineNormalH?: number | null;
	missingDays?: number | null; // 欠測の日数
	note?: string | null; // 振り返りの一言（App が書く）
};

// OirasApp 公開 read API（GET限定・無認証・読み取り専用。CORS は oiranomori.jp 許可済み）。
const API_BASE = "https://oiranomori.com/app/sns/api/forest_daily.php";

// 一覧取得。ok:false / 取得失敗時は呼び出し側で縮退できるよう throw する。
// 任意で year(YYYY) を渡すと ?year=、さらに month(1..12) も渡すと ?year=&month= を付ける
// （month は MM ゼロ埋めで送る。不正値は API 側が安全側＝全件にフォールバック）。
// limit は API 側で 50 件までに抑えられる。続きは offset で取る。
export async function fetchForestDailyList(
	limit = 10,
	offset = 0,
	opts?: { year?: number; month?: number },
): Promise<{ contents: ForestDaily[]; totalCount: number }> {
	let url = `${API_BASE}?limit=${limit}&offset=${offset}`;
	if (opts?.year) {
		url += `&year=${opts.year}`;
		if (opts.month) {
			const mm = String(opts.month).padStart(2, "0");
			url += `&month=${mm}`;
		}
	}
	const r = await fetch(url, { cache: "default" });
	if (!r.ok) throw new Error(`http:${r.status}`);
	const d = await r.json();
	if (!d.ok) throw new Error("ok:false");
	return {
		contents: Array.isArray(d.contents) ? d.contents : [],
		totalCount: typeof d.totalCount === "number" ? d.totalCount : 0,
	};
}

// daily の日付文字列のみ（YYYY-MM-DD・降順）を軽量取得。
// 個別ビューの前後/前週翌週ナビ・カレンダーの基準配列に使う。失敗時は throw。
export async function fetchForestDailyDates(): Promise<string[]> {
	const url = `${API_BASE}?fields=dates`;
	const r = await fetch(url, { cache: "default" });
	if (!r.ok) throw new Error(`http:${r.status}`);
	const d = await r.json();
	if (!d.ok) throw new Error("ok:false");
	return Array.isArray(d.dates) ? d.dates : [];
}

// daily 判定：id が YYYY-MM-DD 完全一致なら daily。
// seasonal/special は YYYY-MM-DD-<type>-<id> 形（ハイフン3つ以上）で false。
export function isDailyId(id: string): boolean {
	return /^\d{4}-\d{2}-\d{2}$/.test(id);
}

// 個別取得。200/ok なら item、404/ok:false なら null。HTTP/パース失敗は throw。
export async function fetchForestDailyDetail(
	id: string,
): Promise<ForestDaily | null> {
	const url = `${API_BASE}?id=${encodeURIComponent(id)}`;
	const r = await fetch(url, { cache: "default" });
	if (r.status === 404) return null;
	if (!r.ok) throw new Error(`http:${r.status}`);
	const d = await r.json();
	if (!d.ok) return null;
	return (d.content as ForestDaily) ?? null;
}

// imageUrl 欠落時は hero にフォールバック（videoUrl があってもサムネイルは作らない）。
export function getOgImage(item: Pick<ForestDaily, "imageUrl">): string {
	return item.imageUrl ?? "https://oiranomori.jp/images/lp/hero.jpg";
}

// 本文の下に並べる写真＝images の2枚目以降（2枚以上あるときだけ中身がある）。
// http(s) の URL でないものは落とす。
export function extraImages(item: Pick<ForestDaily, "images">): string[] {
	const list = Array.isArray(item.images) ? item.images : [];
	return list
		.slice(1)
		.filter((s) => typeof s === "string" && /^https?:\/\//.test(s));
}

function isHttpUrl(s: unknown): s is string {
	return typeof s === "string" && /^https?:\/\//.test(s);
}

// 出せる映像だけを返す（mp4Url が http(s) の URL のとき）。それ以外は null＝写真の日と同じに出す。
export function playablePeriodVideo(
	item: Pick<ForestDaily, "periodVideo">,
): PeriodVideo | null {
	const v = item.periodVideo;
	if (!v || typeof v !== "object") return null;
	return isHttpUrl(v.mp4Url) ? v : null;
}

// 映像の表紙。posterUrl が無ければ imageUrl（どちらも無ければ undefined）。
export function periodPosterUrl(
	item: Pick<ForestDaily, "imageUrl">,
	video: PeriodVideo,
): string | undefined {
	if (isHttpUrl(video.posterUrl)) return video.posterUrl;
	return isHttpUrl(item.imageUrl) ? item.imageUrl : undefined;
}

function ymdParts(s: unknown): { m: number; d: number } | null {
	if (typeof s !== "string") return null;
	const m = s.match(/^\d{4}-(\d{2})-(\d{2})$/);
	return m ? { m: Number(m[1]), d: Number(m[2]) } : null;
}

// 期間の呼び方。月＝「11月」、週＝「11月29日〜12月5日」。読めなければ null。
export function periodLabel(
	video: Pick<PeriodVideo, "kind" | "from" | "to"> | null | undefined,
): string | null {
	if (!video) return null;
	const from = ymdParts(video.from);
	if (!from) return null;
	if (video.kind === "monthly") return `${from.m}月`;
	const to = ymdParts(video.to);
	if (!to) return null;
	return `${from.m}月${from.d}日〜${to.m}月${to.d}日`;
}

// 期間の天気の数字は小数1桁にそろえる（振り返りの一言と同じ書き方。110 → 110.0）。
function oneDecimal(n: unknown): string | null {
	return typeof n === "number" && Number.isFinite(n) ? n.toFixed(1) : null;
}

function withNormal(
	value: unknown,
	normal: unknown,
	unit: string,
): string | null {
	const v = oneDecimal(value);
	if (v === null) return null;
	const n = oneDecimal(normal);
	return n === null ? `${v}${unit}` : `${v}${unit}（平年 ${n}${unit}）`;
}

// 個別ページの期間の天気の数字（平均気温・雨量・日照時間）。値の無い行は出さない。
export function periodWeatherRows(
	w: PeriodWeather,
): { label: string; value: string }[] {
	const rows: { label: string; value: string }[] = [];
	const add = (label: string, value: string | null) => {
		if (value !== null) rows.push({ label, value });
	};
	add("平均気温", withNormal(w.avgTempC, w.avgTempNormalC, "℃"));
	add("雨量", withNormal(w.precipMm, w.precipNormalMm, "mm"));
	add("日照時間", withNormal(w.sunshineH, w.sunshineNormalH, "時間"));
	return rows;
}

// 欠測の日数（1以上のときだけ数を返す。それ以外は 0＝出さない）。
export function periodMissingDays(w: PeriodWeather): number {
	const n = w.missingDays;
	return typeof n === "number" && Number.isFinite(n) && n >= 1
		? Math.floor(n)
		: 0;
}

// 一覧の天気の1行：「11月の平均気温 8.8℃（平年 9.2℃）」。平均気温が無ければ null（行を出さない）。
export function periodAvgTempLine(
	item: Pick<ForestDaily, "periodVideo" | "periodWeather">,
): string | null {
	const w = item.periodWeather;
	if (!w || typeof w !== "object") return null;
	const temp = withNormal(w.avgTempC, w.avgTempNormalC, "℃");
	if (temp === null) return null;
	const label = periodLabel(item.periodVideo) ?? "この期間";
	return `${label}の平均気温 ${temp}`;
}

// YouTube の URL から動画の ID を取り出す。YouTube 以外・形の違うものは null（埋め込まない）。
// 受ける形：watch?v= / youtu.be/ / embed/ / shorts/ / live/
export function youtubeVideoId(url: string): string | null {
	let u: URL;
	try {
		u = new URL(url);
	} catch {
		return null;
	}
	if (u.protocol !== "https:" && u.protocol !== "http:") return null;
	const host = u.hostname.replace(/^(www\.|m\.)/, "");
	let id: string | null = null;
	if (host === "youtu.be") {
		id = u.pathname.split("/")[1] ?? null;
	} else if (host === "youtube.com" || host === "youtube-nocookie.com") {
		if (u.pathname === "/watch") {
			id = u.searchParams.get("v");
		} else {
			const m = u.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/);
			id = m ? m[1] : null;
		}
	}
	return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
}

export function formatPostDate(str: string): string {
	const d = new Date(str);
	if (Number.isNaN(d.getTime())) return str;
	const y = d.getUTCFullYear();
	const mo = String(d.getUTCMonth() + 1).padStart(2, "0");
	const dy = String(d.getUTCDate()).padStart(2, "0");
	return `${y}.${mo}.${dy}`;
}

// ゼロ埋めなしの「M月D日」。不正な日付は空文字（呼び出し側でタイトルのみ表示にフォールバック）。
export function formatPostDateMD(str: string): string {
	const d = new Date(str);
	if (Number.isNaN(d.getTime())) return "";
	return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日`;
}

// ゼロ埋めなしの「M月D日」。不正な日付は元文字列を返す（一覧行の日付＋タイトル用）。
export function formatPostDateShort(str: string): string {
	const d = new Date(str);
	if (Number.isNaN(d.getTime())) return str;
	const mo = d.getUTCMonth() + 1;
	const dy = d.getUTCDate();
	return `${mo}月${dy}日`;
}

// 「YYYY年M月D日」（ゼロ埋めなし）。不正な日付は元文字列を返す（詳細ヘッダー用）。
export function formatPostDateJa(str: string): string {
	const d = new Date(str);
	if (Number.isNaN(d.getTime())) return str;
	return `${d.getUTCFullYear()}年${d.getUTCMonth() + 1}月${d.getUTCDate()}日`;
}

export function bodyToParagraphs(text: string): string[] {
	return text
		.split(/\r?\n/)
		.map((l) => l.trim())
		.filter((l) => l.length > 0);
}
