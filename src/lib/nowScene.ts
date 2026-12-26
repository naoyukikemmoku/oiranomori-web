// /now/ の場面（色・写真・文の組）を決める。サーバー（ビルド時）とクライアント共用の純関数。
// 決め方の正本は docs/spec.md §4 の /now/。時刻はすべて JST で扱う（ビルドは UTC の CI 上で走るため）。

import { getSunTimes } from "./koyomi";
import { type NowJson, parseLocalDate } from "./nowWeather";

export type NowScene = "sunny" | "cloudy" | "dusk" | "night" | "rain" | "snow";
/** 色の組。雪＝3_yuki・雨＝2_ame・そのほか＝1_yoru（モック） */
export type NowPalette = "yoru" | "ame" | "yuki";

const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

/** JST の今日（"YYYY-MM-DD"） */
export function jstDate(nowMs: number): string {
	return new Date(nowMs + JST_OFFSET_MS).toISOString().slice(0, 10);
}

/** JST の 0:00 からの分 */
export function jstMinutes(nowMs: number): number {
	const j = new Date(nowMs + JST_OFFSET_MS);
	return j.getUTCHours() * 60 + j.getUTCMinutes();
}

/** "YYYY-MM-DD" に n 日を足す */
export function addDaysStr(date: string, n: number): string {
	const [y, m, d] = date.split("-").map(Number);
	return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** 曜日（0=日） */
export function dowOf(date: string): number {
	const [y, m, d] = date.split("-").map(Number);
	return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

const toMin = (hm: string) => {
	const [h, m] = hm.split(":").map(Number);
	return h * 60 + m;
};

/** その日の日の出・日の入り（JST の分）。koyomi.ts の計算。 */
export function sunMinutes(date: string): { rise: number; set: number } | null {
	const s = getSunTimes(parseLocalDate(date));
	return s ? { rise: toMin(s.rise), set: toMin(s.set) } : null;
}

/** 日の入りから日の出までなら true（アイコンの月・カメラの最初のタブに使う） */
export function isDark(nowMs: number): boolean {
	const sun = sunMinutes(jstDate(nowMs));
	if (!sun) return false;
	const t = jstMinutes(nowMs);
	return t >= sun.set || t < sun.rise;
}

export type DayFrame = {
	frame: NowJson;
	/** 枠の日付（"YYYY-MM-DD"） */
	date: string;
	/** 今日から何日後か（0=今日） */
	offset: number;
};

/**
 * 予報の枠のうち、使うもの（最大3つ）。frames（気象庁の2/3枠）が正。無ければ today/tomorrow。
 * 気象庁の予報は朝まで前の日の夕方のものが続くので、並び順でなく日付で「何日後か」を決め、
 * 今日より前の日付の枠は使わない。日付が無い枠は、残った並びの順（1つ目が今日）。
 */
export function dayFrames(forecast: NowJson | null, today: string): DayFrame[] {
	const raw: NowJson[] = Array.isArray(forecast?.frames)
		? forecast.frames
		: [forecast?.today, forecast?.tomorrow];
	const dated = (f: NowJson) => /^\d{4}-\d\d-\d\d$/.test(String(f.date ?? ""));
	return raw
		.filter((f) => f && !(dated(f) && f.date < today))
		.slice(0, 3)
		.map((frame, i) => {
			if (!dated(frame))
				return { frame, date: addDaysStr(today, i), offset: i };
			const days = Date.parse(frame.date) - Date.parse(today);
			return { frame, date: frame.date, offset: days / 86_400_000 };
		});
}

/**
 * 場面を決める。上から順に当てはめる。
 * 1. 今の天気（受付の icon_key）が now_snow → 雪。now_rain / now_thunder → 雨
 * 2. 今日の日付の予報の枠（dayFrames の offset 0。無ければ当てはめない）の pop が 50 以上のときだけ、
 *    icon_key が jma_4xx → 雪。jma_3xx → 雨
 *    （pop が 50 未満・無いときは当てはめず 3 へ）
 * 3. 日の入りの60分前〜30分後 → 夕方
 * 4. 日の入りの30分後〜日の出 → 夜
 * 5. 今の天気が now_clear / now_partly → 晴れの昼。それ以外 → くもりの昼
 */
export function decideScene(
	current: NowJson | null,
	forecast: NowJson | null,
	nowMs: number,
): NowScene {
	const nowKey: string = current?.stations?.uketsuke?.icon_key ?? "";
	if (nowKey === "now_snow") return "snow";
	if (nowKey === "now_rain" || nowKey === "now_thunder") return "rain";

	const f0 = dayFrames(forecast, jstDate(nowMs)).find(
		(d) => d.offset === 0,
	)?.frame;
	const fKey: string = f0?.icon_key ?? "";
	// 予報の雪・雨は、降水確率が数値で 50 以上のときだけ（雨が上がったあとも雨の画面のままにしない）
	const pop = typeof f0?.pop === "number" ? f0.pop : null;
	if (pop !== null && pop >= 50) {
		if (/^jma_4\d\d$/.test(fKey)) return "snow";
		if (/^jma_3\d\d$/.test(fKey)) return "rain";
	}

	const sun = sunMinutes(jstDate(nowMs));
	if (sun) {
		const t = jstMinutes(nowMs);
		if (t >= sun.set - 60 && t < sun.set + 30) return "dusk";
		if (t >= sun.set + 30 || t < sun.rise) return "night";
	}
	return nowKey === "now_clear" || nowKey === "now_partly" ? "sunny" : "cloudy";
}

export function paletteOf(scene: NowScene): NowPalette {
	return scene === "snow" ? "yuki" : scene === "rain" ? "ame" : "yoru";
}

/** 11/20〜3/10（両端を含む）。写真の上の一言・「寒い森の」お楽しみを出す時期 */
export function isWinterSeason(date: string): boolean {
	const md = date.slice(5); // "MM-DD"
	return md >= "11-20" || md <= "03-10";
}

/** 写真の上の一言（11/20〜3/10 だけ出す） */
export const CATCHPHRASE: Record<NowScene, string> = {
	sunny: "晴れた冬の森は、遠くまで見えます",
	cloudy: "くもりの日は、火の色がよく見えます",
	dusk: "日が沈む前に、火を起こす",
	night: "冷えた夜ほど、焚き火があったかい",
	rain: "タープをたたく、雨の音を聞く日",
	snow: "雪の森は、しんと静かです",
};

/** 警報か特別警報が出ているか（出ている間は写真の上の一言・お楽しみ・おすすめのプランを出さない） */
export function hasSevereWarning(warning: NowJson | null): boolean {
	const list: NowJson[] = Array.isArray(warning?.warnings)
		? warning.warnings
		: [];
	return list.some((w) => w?.level === "warning" || w?.level === "emergency");
}

/** お楽しみの組。11/20〜3/10 の外では雨の場面の「雨の森の」だけ */
export type FunSet = "cold" | "rain" | "snow";
export function funSetOf(scene: NowScene, date: string): FunSet | null {
	if (scene === "rain") return "rain";
	if (!isWinterSeason(date)) return null;
	return scene === "snow" ? "snow" : "cold";
}

/** おすすめのプランの組。晴れの昼・くもりの昼・夕方・夜は「寒い日に」（季節では隠さない） */
export function planSetOf(scene: NowScene): FunSet {
	return scene === "rain" ? "rain" : scene === "snow" ? "snow" : "cold";
}

/** 写真を JST の日付で順番に選ぶ（同じ日は同じ写真）。返すのは並びの番号 */
export function photoIndex(count: number, date: string): number {
	if (count <= 1) return 0;
	const [y, m, d] = date.split("-").map(Number);
	const days = Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
	return ((days % count) + count) % count;
}

/** 明日以降でいちばん近い土曜（"YYYY-MM-DD"） */
export function nextSaturday(today: string): string {
	let d = addDaysStr(today, 1);
	while (dowOf(d) !== 6) d = addDaysStr(d, 1);
	return d;
}
