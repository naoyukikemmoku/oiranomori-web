// /now/ のうち、骨組みごと HTML を組み立てるブロックの描画。
// サーバー（ビルド時の初期HTML）とクライアント（更新時の再描画）が同じ関数を呼ぶ＝表示差分なし。
//
// 対象：写真の上の今の天気 / 今日・あす・あさっての枠 / 注意報・警報の帯 / 週間天気予報 /
//       近くの街の気温 / 暦 / 気温推移の数値表
// 対象外：気温推移の折れ線グラフ本体（SVG はクライアント描画）

import { getKoyomi, getMoonAge, getSunTimes, moonPhaseSvg } from "./koyomi";
import { addDaysStr, dayFrames, dowOf, isDark } from "./nowScene";
import {
	DOW,
	fmtDate,
	fmtDiff,
	isUketsukeDown,
	type NowJson,
	parseLocalDate,
	STALE_WARN_S,
} from "./nowWeather";
import { iconSvg, type SkyIcon, skyIcon } from "./weatherIcon";

// API 由来テキストは必ずここを通す（textContent 相当の無害化）。
export function escapeHtml(s: string): string {
	return String(s)
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#39;");
}

// 天気アイコン（10種・インライン）。label は読み上げ用の名前（まとめる前の天気＝weather_text など）。
// label が無ければ読み上げない（aria-hidden）。icon_key が未知なら空文字（描かない）。
export function iconHtml(
	iconKey: string | null | undefined,
	size: number,
	opts: { night?: boolean; label?: string | null } = {},
): string {
	const svg = iconSvg(skyIcon(iconKey, opts.night ?? false));
	if (!svg) return "";
	const sized = svg.replace(
		/<svg\b([^>]*)>/,
		(_m, attrs) =>
			`<svg${String(attrs).replace(/\s(width|height)="[^"]*"/g, "")} width="${size}" height="${size}" aria-hidden="true" style="display:block;width:100%;height:100%">`,
	);
	const label = opts.label
		? String(opts.label)
				.replace(/[\s　]+/g, " ")
				.trim()
		: "";
	const a11y = label
		? `role="img" aria-label="${escapeHtml(label)}"`
		: `aria-hidden="true"`;
	return `<span class="now-ico" style="width:${size}px;height:${size}px" ${a11y}>${sized}</span>`;
}

// "H:MM"（JST）
export function fmtHm(iso: string | null | undefined): string {
	if (!iso) return "";
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return "";
	const j = new Date(d.getTime() + 9 * 3600_000);
	return `${j.getUTCHours()}:${String(j.getUTCMinutes()).padStart(2, "0")}`;
}

// "M月D日 H:MM"（JST）。天気解説の作った日時。
export function fmtMdHm(iso: string | null | undefined): string {
	if (!iso) return "";
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return "";
	const j = new Date(d.getTime() + 9 * 3600_000);
	return `${j.getUTCMonth() + 1}月${j.getUTCDate()}日 ${fmtHm(iso)}`;
}

// "M月D日（曜）"
export function fmtMdDow(date: string): string {
	const [, m, d] = date.split("-").map(Number);
	return `${m}月${d}日（${DOW[dowOf(date)]}）`;
}

// 気温が無い枠に、アイコンの下に出す語。アイコン（10種）と食い違わないよう、アイコンから決める。
// 10種は天気コードをまとめたものなので、天気の文の頭の語とは合わないことがある
// （例：303「雨　時々　雪」は雪のアイコン、202「くもり　時々　雨」は雨のアイコン）。
// 2つを描くアイコン（part・moonpart・sunrain）は、頭の語がそのどちらかならそれを使う。
const ICON_WORD: Record<SkyIcon, string> = {
	sun: "晴れ",
	moon: "晴れ",
	part: "晴れ",
	moonpart: "晴れ",
	sunrain: "雨",
	cloud: "くもり",
	rain: "雨",
	snow: "雪",
	fog: "霧",
	thunder: "雷",
};
const ICON_WORD_ALT: Partial<Record<SkyIcon, string[]>> = {
	part: ["晴れ", "くもり"],
	moonpart: ["晴れ", "くもり"],
	sunrain: ["晴れ", "雨"],
};
function frameWord(icon: SkyIcon | null, text: unknown): string {
	const head =
		typeof text === "string" ? (text.trim().split(/[\s　]+/)[0] ?? "") : "";
	if (!icon) return head;
	return ICON_WORD_ALT[icon]?.includes(head) ? head : ICON_WORD[icon];
}

// ── 1. 写真の上の今の天気 ─────────────────────────────────────
// 気温は受付の今の値。停止中は今の「センサー一時停止中」の扱い（アメダスで代用しない）。
export function heroNowHtml(current: NowJson | null, nowMs: number): string {
	const uk = current?.stations?.uketsuke ?? null;
	const am = current?.stations?.amedas_karasuyama ?? null;
	const tokyo = current?.stations?.amedas_tokyo ?? null;
	const down = isUketsukeDown(uk);

	const icon = iconHtml(uk?.icon_key, 92, {
		night: isDark(nowMs),
		label: uk?.weather?.text ?? null,
	});

	const lines: string[] = [];
	let temp: string;
	if (!down) {
		temp = `<p class="now-temp">${escapeHtml(uk.temp_c.toFixed(1))}<span class="now-temp-unit">℃</span></p>`;
		const hm = fmtHm(uk.observed_at);
		if (hm) {
			const stale = uk.age_seconds != null && uk.age_seconds > STALE_WARN_S;
			lines.push(
				`<span${stale ? ' class="now-stale"' : ""}>${escapeHtml(hm)}、森の受付で測った気温です。</span>`,
			);
		}
		// 東京との比較（整数）
		if (typeof tokyo?.temp_c === "number") {
			const t = Math.round(tokyo.temp_c);
			const f = Math.round(uk.temp_c);
			if (uk.temp_c < 0 && tokyo.temp_c >= 0) {
				lines.push(`<span>東京は${t}℃。こっちは、もう氷点下です。</span>`);
			} else if (t !== f) {
				lines.push(
					`<span>東京は${t}℃。森のほうが${Math.abs(t - f)}℃${f < t ? "低い" : "高い"}です。</span>`,
				);
			}
		}
	} else {
		temp = `<p class="now-down">センサー一時停止中（復旧作業中）</p>`;
	}
	if (typeof am?.wind_speed_mps === "number") {
		lines.push(
			`<span>風は${escapeHtml(am.wind_speed_mps.toFixed(1))}m/s（那須烏山アメダス）</span>`,
		);
	}

	return (
		`${icon}${temp}` +
		(lines.length ? `<p class="now-lines">${lines.join("<br>")}</p>` : "")
	);
}

// ── 今日（今夜）・あす・あさっての枠 ────────────────────────────
// 今夜の枠で天気コードが「〜のち〜」のときは、後半の天気を出す（夜に残るのは後半なので）。
// icon_key はまとめたあとのコードなので、そこに出てくるものだけ。表に無いコードは今のまま。
const TONIGHT_LATER: Record<string, string> = {
	jma_110: "jma_200",
	jma_111: "jma_200",
	jma_112: "jma_300",
	jma_113: "jma_300",
	jma_115: "jma_400",
	jma_210: "jma_100",
	jma_211: "jma_100",
	jma_212: "jma_300",
	jma_213: "jma_300",
	jma_215: "jma_400",
	jma_311: "jma_100",
	jma_313: "jma_200",
	jma_314: "jma_400",
	jma_411: "jma_100",
	jma_413: "jma_200",
	jma_414: "jma_300",
};

// 枠の選び方と「何日後か」は日付で決める（dayFrames）。無い値は出さない。
export function framesHtml(forecast: NowJson | null, today: string): string {
	return dayFrames(forecast, today)
		.map(({ frame: f, offset }) => {
			const tonight = offset === 0 && f.kind === "tonight";
			const [, , d] = String(f.date ?? "")
				.split("-")
				.map(Number);
			const label =
				offset === 0
					? tonight
						? "今夜"
						: "今日"
					: [["", "あす", "あさって"][offset], d ? `${d}日` : ""]
							.filter(Boolean)
							.join(" ");
			// アイコンと文字に使うコード（今夜の「〜のち〜」は後半）。読み上げは元の天気の文のまま
			const key: string | null | undefined = tonight
				? (TONIGHT_LATER[f.icon_key] ?? f.icon_key)
				: f.icon_key;
			const icon = iconHtml(key, 60, {
				night: tonight,
				label: f.weather_text ?? null,
			});
			const temps: string[] = [];
			if (f.temp_max != null)
				temps.push(
					`<span class="now-hi">${escapeHtml(String(f.temp_max))}℃</span>`,
				);
			if (f.temp_min != null)
				temps.push(
					`<span class="now-lo">${escapeHtml(String(f.temp_min))}℃</span>`,
				);
			const main = temps.length
				? temps.join(" ")
				: `<span>${escapeHtml(frameWord(skyIcon(key, tonight), f.weather_text))}</span>`;
			const pop =
				f.pop != null
					? `<p class="now-frame-pop">降水 ${escapeHtml(String(f.pop))}%</p>`
					: "";
			return (
				`<div class="now-frame">` +
				`<p class="now-frame-label">${escapeHtml(label)}</p>` +
				`<div class="now-frame-icon">${icon}</div>` +
				`<p class="now-frame-main">${main}</p>${pop}</div>`
			);
		})
		.join("");
}

// ── 2. 注意報・警報の帯 ───────────────────────────────────────
// 同じ段階のものは1本の帯にまとめて「、」でつなぐ。重いものを上に。添える一言は決めたものだけ。
const LEVELS = [
	{ level: "emergency", cls: "now-band now-band--emergency" },
	{ level: "warning", cls: "now-band now-band--warning" },
	{ level: "advisory", cls: "now-band now-band--advisory" },
] as const;

// 段階の正規化（emergency・warning 以外は注意報として扱う＝前の warningsHtml と同じ）
const levelOf = (w: NowJson): string =>
	w?.level === "emergency" || w?.level === "warning" ? w.level : "advisory";

function bandNote(level: string, names: string[]): string {
	if (level === "emergency") return "いますぐ、身の安全を守ってください。";
	if (level === "warning" && names.includes("大雨警報"))
		return "川や崖のそばには近づかないでください。";
	if (level === "advisory" && names.includes("濃霧注意報"))
		return "夜と朝の運転は、ゆっくりで。";
	return "";
}

export function bandsHtml(warning: NowJson | null): string {
	if (!warning) {
		return `<p class="now-band-fail">警報・注意報の取得に失敗しました。</p>`;
	}
	const list: NowJson[] = Array.isArray(warning.warnings)
		? warning.warnings
		: [];
	if (list.length === 0) return "";
	return LEVELS.map(({ level, cls }) => {
		const names = list
			.filter((w) => levelOf(w) === level)
			.map((w) => String(w.name ?? w.text ?? `コード ${w.code ?? "—"}`));
		if (names.length === 0) return "";
		const uniq = [...new Set(names)];
		const head = `${uniq.join("、")}が出ています`;
		const note = bandNote(level, uniq);
		if (level === "advisory") {
			return `<p class="${cls}">${escapeHtml(head)}${note ? `。${escapeHtml(note)}` : ""}</p>`;
		}
		return `<div class="${cls}" role="alert"><strong>${escapeHtml(head)}</strong>${note ? escapeHtml(note) : ""}</div>`;
	}).join("");
}

// ── 5. 週間天気予報（明日から7日分）──────────────────────────────
// weekly の値が無い日は、同じ日付の frames の値で補う。それも無ければ「—」。
export function weekHtml(forecast: NowJson | null, today: string): string {
	const weekly: NowJson[] = Array.isArray(forecast?.weekly)
		? forecast.weekly
		: [];
	const frames: NowJson[] = Array.isArray(forecast?.frames)
		? forecast.frames
		: [];
	const byDate = (arr: NowJson[], date: string) =>
		arr.find((x) => x?.date === date) ?? null;
	const pick = (w: NowJson | null, f: NowJson | null, k: string) =>
		w?.[k] ?? f?.[k] ?? null;

	let out = "";
	for (let i = 1; i <= 7; i++) {
		const date = addDaysStr(today, i);
		const w = byDate(weekly, date);
		const f = byDate(frames, date);
		const dow = dowOf(date);
		const iconKey = w?.icon_key ?? f?.icon_key ?? null;
		const label = (w?.icon_key ? w?.weather_text : f?.weather_text) ?? null;
		const max = pick(w, f, "temp_max");
		const min = pick(w, f, "temp_min");
		const pop = pick(w, f, "pop");
		const icon = iconHtml(iconKey, 66, { label });
		out +=
			`<div class="now-day${dow === 0 || dow === 6 ? " now-day--weekend" : ""}">` +
			`<p class="now-day-d">${Number(date.slice(8))}</p>` +
			`<p class="now-day-w">${DOW[dow]}</p>` +
			`<div class="now-day-icon">${icon || '<span aria-hidden="true">—</span>'}</div>` +
			`<p class="now-day-hi">${max != null ? `${escapeHtml(String(max))}℃` : "—"}</p>` +
			`<p class="now-day-lo">${min != null ? `${escapeHtml(String(min))}℃` : "—"}</p>` +
			`<p class="now-day-pop">${pop != null ? `${escapeHtml(String(pop))}%` : "—"}</p>` +
			`</div>`;
	}
	return out;
}

// ── 近くの街の気温（東京・埼玉・宇都宮）────────────────────────
const CITY_ORDER = [
	{ key: "amedas_tokyo", label: "東京" },
	{ key: "amedas_saitama", label: "埼玉" },
	{ key: "amedas_utsunomiya", label: "宇都宮" },
];

export function citiesHtml(current: NowJson | null): string {
	const baseTemp = current?.stations?.uketsuke?.temp_c ?? null;
	let out = "";
	for (const { key, label } of CITY_ORDER) {
		const st = current?.stations?.[key];
		const name = escapeHtml(st?.label ?? label);
		const icon = st?.icon_key
			? iconHtml(st.icon_key, 66, { label: st?.weather?.text ?? null })
			: "";
		const temp =
			st?.temp_c != null
				? `${st.temp_c.toFixed(1)}<span class="text-[13px] text-[color:var(--ui-sub)]"> ℃</span>`
				: `<span class="text-[color:var(--ui-line-field)]">—</span>`;
		const diff =
			st?.temp_c != null && baseTemp != null
				? `<p class="mt-1 text-[13px] text-[color:var(--ui-sub)]">おいらの森比 ${escapeHtml(fmtDiff(st.temp_c - baseTemp))}℃</p>`
				: "";
		out +=
			`<div class="text-center">` +
			`<p class="text-[13px] text-[color:var(--ui-sub)]">${name}</p>` +
			`<div class="my-2 flex h-16 items-center justify-center">${icon}</div>` +
			`<p class="text-2xl font-semibold text-[color:var(--ui-ink)]">${temp}</p>` +
			`${diff}</div>`;
	}
	return out;
}

// ── 日の出・日の入りと暦（今日・あす・あさって）・週間の月齢 ──────────
export function koyomiHtml(today: string): string {
	const days = [0, 1, 2].map((i) => addDaysStr(today, i));
	const names = ["今日", "あす", "あさって"];
	const cards = days
		.map((date, i) => {
			const d = parseLocalDate(date);
			const sun = getSunTimes(d);
			const k = getKoyomi(d);
			return (
				`<div>` +
				`<p class="font-semibold text-[color:var(--ui-ink)]">${names[i]} ${escapeHtml(fmtDate(date))}</p>` +
				(sun
					? `<p class="mt-1">日の出 ${escapeHtml(sun.rise)} ／ 日の入 ${escapeHtml(sun.set)}</p>`
					: "") +
				`<p class="mt-0.5">二十四節気：${escapeHtml(k.solarTerm)}</p>` +
				`<p class="mt-0.5">七十二候：${escapeHtml(k.ko.name)}（${escapeHtml(k.ko.yomi)}）</p>` +
				`</div>`
			);
		})
		.join("");
	const moons = [1, 2, 3, 4, 5, 6, 7]
		.map((i) => {
			const date = addDaysStr(today, i);
			const age = getMoonAge(parseLocalDate(date));
			return `<li class="flex items-center gap-1.5">${escapeHtml(fmtDate(date))} ${moonPhaseSvg(age, 14)}<span>月齢${age.toFixed(0)}</span></li>`;
		})
		.join("");
	return (
		`<div class="grid gap-5 sm:grid-cols-3">${cards}</div>` +
		`<p class="mt-6 font-semibold text-[color:var(--ui-ink)]">週間の月齢</p>` +
		`<ul class="mt-2 flex flex-wrap gap-x-6 gap-y-2">${moons}</ul>`
	);
}

// ── 気温推移の数値表 ───────────────────────────────────────────
// グラフ（SVG）はクライアント描画のままなので、JS無効・クローラーには
// 同じ数値をテーブルで届ける。グラフの代替テキストとして機能させる。
export function trendTableHtml(timeseries: NowJson | null): string {
	const reception: NowJson[] = Array.isArray(timeseries?.series?.reception)
		? timeseries.series.reception
		: [];
	const amedas: NowJson[] = Array.isArray(timeseries?.series?.amedas)
		? timeseries.series.amedas
		: [];
	if (reception.length === 0 && amedas.length === 0) return "";

	// 日付 union（昇順）をキーに、受付棟とアメダスを突き合わせる
	const byDateReception = new Map<string, NowJson>(
		reception.map((p) => [p.date, p]),
	);
	const byDateAmedas = new Map<string, NowJson>(amedas.map((p) => [p.date, p]));
	const dates = Array.from(
		new Set([...reception, ...amedas].map((p) => p.date)),
	).sort();

	const num = (v: unknown): string =>
		typeof v === "number" && !Number.isNaN(v) ? `${v.toFixed(1)}℃` : "—";

	const rows = dates
		.map((d) => {
			const r = byDateReception.get(d);
			const a = byDateAmedas.get(d);
			return (
				`<tr class="border-b border-[color:var(--ui-line-soft)]">` +
				`<th scope="row" class="whitespace-nowrap py-1.5 pr-4 text-left font-normal text-[color:var(--ui-sub)]">${escapeHtml(fmtDate(d))}</th>` +
				`<td class="py-1.5 pr-4 text-right tabular-nums">${num(r?.temp_c)}</td>` +
				`<td class="py-1.5 pr-4 text-right tabular-nums">${num(a?.temp_max)}</td>` +
				`<td class="py-1.5 pr-4 text-right tabular-nums">${num(a?.temp_avg ?? a?.temp_c)}</td>` +
				`<td class="py-1.5 text-right tabular-nums">${num(a?.temp_min)}</td>` +
				`</tr>`
			);
		})
		.join("");

	return (
		`<table class="w-full min-w-[30rem] text-[13px]">` +
		`<caption class="sr-only">おいらの森の日平均気温と、那須烏山アメダスの日最高・日平均・日最低気温</caption>` +
		`<thead><tr class="border-b border-[color:var(--ui-line-field)] text-[color:var(--ui-sub)]">` +
		`<th scope="col" class="py-1.5 pr-4 text-left font-normal">日付</th>` +
		`<th scope="col" class="py-1.5 pr-4 text-right font-normal">おいらの森</th>` +
		`<th scope="col" class="py-1.5 pr-4 text-right font-normal">烏山 最高</th>` +
		`<th scope="col" class="py-1.5 pr-4 text-right font-normal">烏山 平均</th>` +
		`<th scope="col" class="py-1.5 text-right font-normal">烏山 最低</th>` +
		`</tr></thead><tbody>${rows}</tbody></table>`
	);
}
