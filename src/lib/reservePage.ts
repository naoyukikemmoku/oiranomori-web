// 予約ページ（/reserve/）の画面の動き。条件・日付・口の呼び出しは reserve.ts。
// 骨組み（タブ・条件の欄・送りのボタン・表の置き場・枠の dialog）は src/pages/reserve/index.astro、
// 見た目はすべて src/styles/global.css の ui- の部品（使い方は docs/tone_guide.md §12）。

import {
	PROX_DAYCAMP_URL,
	PROX_DEEP_RESERVE_URL,
	PROX_SEARCH_URL,
} from "../config/nav";
import {
	ApiError,
	addDays,
	type Cell,
	CHILD_KEYS,
	type Conditions,
	childCount,
	clampNights,
	DAYS,
	dayNo,
	defaultFrom,
	fetchPlans,
	fetchQuote,
	fetchTentName,
	fetchTents,
	isAdultOnly,
	jpDate,
	lastFrom,
	md,
	nightsRange,
	type People,
	type PeopleKey,
	type Plan,
	peopleMax,
	type Quote,
	type QuoteRoom,
	type Room,
	readConditions,
	readTab,
	type Style,
	type Tab,
	type TentFit,
	type TentList,
	tentTitle,
	today,
	toUtc,
	wd,
	weekday,
	writeConditions,
	yen,
	ym,
} from "./reserve";
import { UI_ICONS } from "./uiIcons";

/** 条件を続けて変えたとき、止まってから1回だけ呼ぶまでの間（ms） */
const QUOTE_WAIT_MS = 400;
const SEARCH_WAIT_MS = 600;
/** 口のキャッシュと同じ。戻ったときに、これより古い表は読み直す */
const FRESH_MS = 60_000;
/** 名前がまだ分からないテントの、仮の呼び方 */
const UNKNOWN_TENT = "選んだテント";
const NO_TENT = "指定なし";
/** 条件と位置を覚える sessionStorage の名前の頭。index.astro の頭のスクリプトもこれを使う */
export const SAVE_PREFIX = "reserve-page:";
const LINE_URL = "https://line.me/R/ti/p/@oiranomori";

// 絵は src/lib/uiIcons.ts（標準の形のページと同じ絵を使う）
const ICONS = UI_ICONS;
/** 目印の絵。index.astro の骨組みもこれを使う */
export const icon = (name: keyof typeof ICONS, cls = ""): string =>
	`<svg class="${cls}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${ICONS[name]}"/></svg>`;

const esc = (v: unknown): string =>
	String(v ?? "").replace(
		/[&<>"']/g,
		(c) =>
			({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
				c
			] as string,
	);

const el = <T extends HTMLElement = HTMLElement>(id: string): T => {
	const found = document.getElementById(id);
	if (!found) throw new Error(`#${id} が無い`);
	return found as T;
};

/** 土日と祝日の列に付ける印（色は global.css）。祝日は、土曜と重なる日も日曜と同じ */
const dayClass = (d: string, holiday = false): string =>
	holiday ? "is-sun" : ({ 0: "is-sun", 6: "is-sat" }[weekday(d)] ?? "");

type Selected = { room: QuoteRoom; cell: Cell };
type Saved = {
	/** 条件（writeConditions の形） */
	conditions: string;
	/** 選んでいたタブ（プランの一覧が読めないとき、予約先のリンクを合わせる） */
	tab: Tab | null;
	/** 画面の上端から表までの距離（表より上の高さは、字の読み込みなどで変わるため） */
	y: number;
	x: number;
	datePicked: boolean;
	tentName: string | null;
};

const TAB_LABEL: Record<Tab, string> = {
	light: "ライトフォレスト",
	deep: "ディープフォレスト",
	daytrip: "日帰り",
};
/**
 * 欄に入る短い名前。口の short_name が無いプランは、名前から作る。「【車の横付けOK】オートサイト｜選べる4つの広さ」→「オートサイト」。
 * 残りがタブの名前と同じか空なら【】の中を使う（「【野営っぽくキャンプ】ライトフォレスト」）。
 * 全部の名前は、選ぶ枠と確認の枠に出す
 */
const shortName = (plan: Plan): string => {
	if (plan.short_name) return plan.short_name;
	const rest = plan.name
		.replace(/【[^】]*】/g, "")
		.split("｜")[0]
		.trim();
	if (rest && rest !== TAB_LABEL[plan.tab]) return rest;
	return plan.name.match(/【([^】]+)】/)?.[1] ?? plan.name;
};
const FALLBACK_URL: Record<Tab, string> = {
	light: PROX_SEARCH_URL,
	deep: PROX_DEEP_RESERVE_URL,
	daytrip: PROX_DAYCAMP_URL,
};

const stay = (c: Conditions) => (c.nights === 0 ? "日帰り" : `${c.nights}泊`);
const guests = (p: People) =>
	childCount(p)
		? `大人${p.adults}・子ども${childCount(p)}`
		: `大人${p.adults}名`;

// ---- 表の組み立て（ビルドのときに焼き込む表も、同じ関数で作る） ----

function roomHtml(
	plan: Plan,
	id: number,
	name: string,
	fit: TentFit | null,
	off = false,
): string {
	const room = plan.rooms.find((r) => r.room_id === id);
	const photo = (room?.photos[0] ?? plan.photos[0])?.thumb;
	const img = photo
		? `<img src="${esc(photo)}" alt="" width="480" height="320" loading="lazy" decoding="async">`
		: "";
	const mark = fit?.label
		? `<em class="is-${esc(fit.mark)}">${esc(fit.label)}${fit.note ? `<small>${esc(fit.note)}</small>` : ""}</em>`
		: "";
	const narrow =
		fit?.mark === "narrow"
			? '<small class="ui-table__why">このテントには小さいサイトです</small>'
			: "";
	return `<th scope="row"><button type="button" class="ui-table__item" data-do="room" data-id="${id}"${off ? " disabled" : ""}>${img}<span>${mark}<b>${esc(name)}${icon("info", "ui-table__info")}</b>${narrow}</span></button></th>`;
}

/** 金額がまだ無い行。off は、押せる中身がまだ無いとき（焼き込んだ表） */
const blankRows = (plan: Plan, off = false): string =>
	plan.rooms
		.map(
			(r) =>
				`<tr>${roomHtml(plan, r.room_id, r.name, null, off)}${'<td class="ui-table__off ui-table__blank"><span></span></td>'.repeat(DAYS)}</tr>`,
		)
		.join("");

const headHtml = (from: string, isHoliday: (d: string) => boolean): string =>
	Array.from({ length: DAYS }, (_, i) => addDays(from, i))
		.map(
			(d) =>
				`<th scope="col" class="${dayClass(d, isHoliday(d))}">${md(d)}<span${isHoliday(d) ? ' class="ui-table__holiday"' : ""}>(${wd(d, isHoliday(d))})</span></th>`,
		)
		.join("");

const tableHtml = (
	plan: Plan,
	c: Conditions,
	head: string,
	rows: string,
): string =>
	`<div class="ui-table-scroll" tabindex="0" role="group" aria-label="空き状況と料金の表"><table class="ui-table"><caption class="sr-only">${esc(plan.name)}の空き状況と料金</caption><thead><tr><th scope="col" class="ui-table__corner">${c.people.adults + childCount(c.people)}名・${stay(c)} 合計<small>税込・追加料別</small></th>${head}</tr></thead><tbody>${rows}</tbody></table></div>`;

/**
 * ビルドのときに index.astro が焼き込む、最初の条件の欄と表。日付・金額・空きは1日のうちに変わるので入れない
 * （日付の頭は、開いたときに renderBoard が入れる）
 */
export function firstView(plans: Plan[]) {
	const c = readConditions("", plans);
	const plan = plans.find((p) => p.plan_id === c.plan) ?? plans[0];
	return {
		plan,
		fields: {
			plan: shortName(plan),
			people: guests(c.people),
			nights: stay(c),
			tent: NO_TENT,
		},
		table: tableHtml(
			plan,
			c,
			'<th scope="col"></th>'.repeat(DAYS),
			blankRows(plan, true),
		),
	};
}

export function initReservePage(): void {
	const sheet = el<HTMLDialogElement>("rsv-sheet");
	const board = el("rsv-board");

	let plans: Plan[] = [];
	let cond: Conditions | null = null;
	let quote: Quote | null = null;
	let failed = false;
	let loadedAt = 0;
	let seq = 0;
	let timer = 0;
	let running: AbortController | null = null;

	let styles: Style[] = [];
	let tentName: string | null = null;
	/** 口から読んだ日の祝日（true・false・null）。読んだことのない日は入っていない */
	const holidays = new Map<string, boolean | null>();
	/** 祝日だけを口に聞いている最中の、先頭の日 */
	let askingFrom = "";
	/** お客さんが自分で日付を選んだか（相談の文に日付を入れるのは、選んだときだけ） */
	let datePicked = false;

	// 枠の中で使うもの
	let draft: People | null = null;
	let month = "";
	let selected: Selected | null = null;
	let pendingPlan: Plan | null = null;
	let searchSeq = 0;
	let searchTimer = 0;
	let searching: AbortController | null = null;

	// ---- 前に見ていた条件と位置 ----
	// 条件は URL に書かない（書き換えるたびに GA4 の閲覧数が増えるため）。同じタブの間だけブラウザに覚え、
	// 戻る・進む・読み直しで開いたときに使う。リンクから新しく開いたときは URL の引数を読む

	// 同じタブで何度か開いても混ざらないよう、履歴の1件ごとに印を付けて、覚える場所を分ける。
	// URL は渡さない（変わらない）ので、GA4 の閲覧数は増えない
	const mark: string =
		history.state?.reservePage ?? Math.random().toString(36).slice(2);
	history.replaceState({ ...history.state, reservePage: mark }, "");
	const saveKey = `${SAVE_PREFIX}${mark}`;

	function readSaved(): Saved | null {
		try {
			return JSON.parse(sessionStorage.getItem(saveKey) ?? "null");
		} catch {
			return null;
		}
	}
	function save(): void {
		if (!cond) return;
		const saved: Saved = {
			conditions: writeConditions(cond),
			tab: current()?.plan.tab ?? null,
			y: board.getBoundingClientRect().top,
			x: board.querySelector(".ui-table-scroll")?.scrollLeft ?? 0,
			datePicked,
			tentName,
		};
		try {
			sessionStorage.setItem(saveKey, JSON.stringify(saved));
		} catch {
			// 書けない設定のブラウザでは、条件と位置を戻さないだけ
		}
	}
	const nav = performance.getEntriesByType("navigation")[0] as
		| PerformanceNavigationTiming
		| undefined;
	const saved =
		nav?.type === "back_forward" || nav?.type === "reload" ? readSaved() : null;
	let restore = saved;
	// ブラウザの位置戻しは、表が出る前に動いてこちらの位置合わせとぶつかるので、このページでは使わない
	history.scrollRestoration = "manual";
	// 読み込みを待つ間にお客さんが動かしたら、位置は戻さない
	let moved = false;
	for (const type of ["wheel", "touchstart", "keydown", "pointerdown"]) {
		window.addEventListener(
			type,
			() => {
				moved = true;
				restore = null;
			},
			{ passive: true, once: true },
		);
	}

	// ---- 今の条件 ----

	const planOf = (id: number) => plans.find((p) => p.plan_id === id);
	const current = (): { c: Conditions; plan: Plan } | null => {
		const plan = cond ? planOf(cond.plan) : undefined;
		return cond && plan ? { c: cond, plan } : null;
	};
	const childLabel = (plan: Plan, key: PeopleKey) =>
		plan.rooms[0]?.children.find((c) => c.key === key)?.label ?? "";
	const peopleList = (plan: Plan, p: People, unit: string) => [
		`大人${p.adults}${unit}`,
		...CHILD_KEYS.filter((k) => p[k] > 0).map(
			(k) => `${childLabel(plan, k)}${p[k]}${unit}`,
		),
	];
	const tentLabel = (c: Conditions): string | null => {
		if (c.style) {
			return styles.find((s) => s.key === c.style)?.label ?? "選んだスタイル";
		}
		return c.tent ? (tentName ?? UNKNOWN_TENT) : null;
	};
	const isHoliday = (d: string): boolean => holidays.get(d) === true;
	function keepHolidays(q: Quote): void {
		for (const r of q.rooms) {
			for (const d of r.days) holidays.set(d.date, d.is_holiday ?? null);
		}
	}
	const field = (tab: Tab) => (tab === "deep" ? "deep" : "light");

	/** 口が読めないときの、今の予約先へのリンク */
	const fallbackLink = (tab: Tab) =>
		`<a class="ui-link" href="${esc(FALLBACK_URL[tab])}" target="_blank" rel="noopener noreferrer" data-cta="reserve" data-cta-place="reserve-error" data-cta-field="${field(tab)}">予約画面を開く<span aria-hidden="true">&nbsp;↗</span></a>`;

	/** 条件を変える。ブラウザに覚え、前の金額をすぐ消して、止まってから読む */
	function change(patch: Partial<Conditions>): void {
		if (!cond) return;
		cond = { ...cond, ...patch };
		save();
		renderConditions();
		load(QUOTE_WAIT_MS);
	}
	function setPlan(plan: Plan, people?: People): void {
		if (!cond) return;
		change({
			plan: plan.plan_id,
			nights: clampNights(plan, cond.nights),
			people: people ?? cond.people,
		});
	}
	/** 子どもを受けないプランへ移るときだけ、人数が変わることを先に確かめる */
	function goPlan(plan: Plan): void {
		if (!cond) return;
		const max = peopleMax(plan).adults;
		if (
			isAdultOnly(plan) &&
			(childCount(cond.people) > 0 || cond.people.adults > max)
		) {
			pendingPlan = plan;
			confirmAdults(plan, Math.min(cond.people.adults, max));
			return;
		}
		sheet.close();
		setPlan(plan);
	}

	// ---- 読む ----

	function load(wait: number): void {
		const mine = ++seq;
		clearTimeout(timer);
		running?.abort();
		quote = null;
		failed = false;
		renderBoard();
		timer = window.setTimeout(() => run(mine), wait);
	}

	async function run(mine: number): Promise<void> {
		const ctrl = new AbortController();
		running = ctrl;
		try {
			if (plans.length === 0) {
				const list = await fetchPlans();
				if (mine !== seq) return;
				plans = list;
				cond = readConditions(
					cond ? writeConditions(cond) : (saved?.conditions ?? location.search),
					plans,
				);
				renderConditions();
				renderBoard();
				loadStyles();
			}
			if (!cond) return;
			if (cond.from < today()) cond = { ...cond, from: today() }; // 日付をまたいで開いたままのとき
			loadTentName();
			const result = await fetchQuote(cond, ctrl.signal);
			if (mine !== seq) return;
			quote = result;
			keepHolidays(result);
			loadedAt = Date.now();
			renderBoard();
			restorePosition();
		} catch (e) {
			if (mine !== seq) return;
			if (e instanceof ApiError && cond && (cond.tent || cond.style)) {
				// 口に無くなったテント・スタイルは、指定を外して読み直す
				if (
					e.code === "tent_not_found" ||
					e.field === "tent" ||
					e.field === "style"
				) {
					dropTent();
					return;
				}
			}
			if (e instanceof ApiError && e.code === "plan_not_found") plans = [];
			failed = true;
			renderBoard();
		}
	}

	function dropTent(): void {
		tentName = null;
		fixMessage("");
		change({ tent: null, style: null });
	}

	const tentSentence = (name: string) => `テントは「${name}」です。`;
	/** 名前が届く前に開いた相談の文を直す。お客さんが書き直した所は変えない */
	function fixMessage(sentence: string): void {
		const box = document.getElementById("rsv-message");
		if (!(box instanceof HTMLTextAreaElement)) return;
		const old = tentSentence(UNKNOWN_TENT);
		if (box.value.includes(old)) {
			box.value = box.value.replace(old, () => sentence);
		}
	}

	/** 引数のテントの名前を出すために読む（読めなくても表は出し、次に表を読むときにもう一度読む） */
	async function loadTentName(): Promise<void> {
		const id = cond?.tent;
		if (!id || tentName) return;
		// 待つ間に、お客さんがほかのテントを選ぶことがある
		const waiting = () => cond?.tent === id && !tentName;
		try {
			const name = await fetchTentName(id);
			if (!waiting()) return;
			tentName = name;
			save();
			renderConditions();
			fixMessage(tentSentence(name));
		} catch (e) {
			if (!waiting()) return;
			if (e instanceof ApiError && e.code === "tent_not_found") dropTent();
		}
	}

	/** 引数の設営スタイルの名前を出すために読む（読めなくても表は出す） */
	async function loadStyles(): Promise<void> {
		if (!cond?.style || styles.length > 0) return;
		try {
			styles = (await fetchTents("", null)).styles;
			renderConditions();
		} catch {
			// 名前の代わりに「選んだスタイル」と出たままにする
		}
	}

	function restorePosition(): void {
		if (!restore) return;
		const { x, y } = restore;
		restore = null;
		const box = board.querySelector(".ui-table-scroll");
		if (box) box.scrollLeft = x;
		const align = () =>
			window.scrollBy({
				top: board.getBoundingClientRect().top - y,
				behavior: "instant",
			});
		align();
		// 字が後から読み込まれて上の高さが変わったら、もう一度合わせる（その間にお客さんが動かしたらやめる）
		document.fonts.ready.then(() => {
			if (!moved) align();
		});
	}

	// ---- 条件の欄 ----

	function renderConditions(): void {
		const now = current();
		if (!now) return;
		const { c, plan } = now;
		const inTab = plans.filter((p) => p.tab === plan.tab);
		for (const b of document.querySelectorAll<HTMLButtonElement>(
			"[data-rsv-tab]",
		)) {
			b.disabled = !plans.some((p) => p.tab === b.dataset.rsvTab);
			b.setAttribute("aria-pressed", String(b.dataset.rsvTab === plan.tab));
		}
		for (const h of document.querySelectorAll<HTMLElement>("[data-rsv-hero]")) {
			h.hidden = h.dataset.rsvHero !== plan.tab;
		}
		const set = (id: string, value: string, locked = false) => {
			const b = el<HTMLButtonElement>(id);
			b.disabled = locked;
			b.querySelector("b")?.replaceChildren(value);
		};
		el("rsv-plan").hidden = inTab.length < 2;
		set("rsv-plan", shortName(plan));
		set("rsv-people", guests(c.people));
		const [min, max] = nightsRange(plan);
		set("rsv-nights", stay(c), min === max);
		const mark = el("rsv-nights").querySelector("svg");
		if (mark) mark.outerHTML = icon(c.nights === 0 ? "sun" : "moon", "ui-icon");
		set("rsv-tent", tentLabel(c) ?? NO_TENT);
		// プランを選べるタブでは、説明は選ぶ枠に並べて出す。表を最初の画面に入れるため、ここには出さない
		el("rsv-lead").textContent = inTab.length < 2 ? (plan.lead ?? "") : "";
	}

	// ---- 表 ----

	function renderBoard(): void {
		const now = current();
		const from = now?.c.from ?? defaultFrom();
		el("rsv-month").querySelector("b")?.replaceChildren(ym(from));
		el<HTMLButtonElement>("rsv-month").disabled = !now;
		el<HTMLButtonElement>("rsv-prev").disabled = !now || from <= today();
		el<HTMLButtonElement>("rsv-next").disabled =
			!now || addDays(from, DAYS) > lastFrom();
		board.setAttribute("aria-busy", String(!quote && !failed));

		// 最初の HTML に焼き込んだ欄と表（data-rsv-first）。data-rsv-other があるときは、
		// 初期と違う条件で開いたので CSS が隠している（印は index.astro の頭のスクリプトが付ける）
		const root = document.documentElement;
		if (failed) {
			// プランが読めなかったら、焼き込んだ欄も「…」に戻す
			if (plans.length === 0) root.dataset.rsvOther = "";
			const tab =
				now?.plan.tab ?? saved?.tab ?? readTab(location.search) ?? "light";
			board.innerHTML = `<div class="ui-error" role="alert"><p>うまく読み込めませんでした。少し待ってから読み直せます。</p><div><button type="button" class="ui-btn" data-do="retry">もう一度読み込む</button>${fallbackLink(tab)}</div></div>`;
			return;
		}
		if (!now) {
			const head = board.querySelector("[data-rsv-first] thead tr");
			if (head && root.dataset.rsvOther === undefined) {
				while (head.children.length > 1) head.lastElementChild?.remove();
				head.insertAdjacentHTML("beforeend", headHtml(from, isHoliday));
				return;
			}
			board.innerHTML =
				'<p class="ui-wait">空き状況と料金を読み込んでいます…</p>';
			return;
		}
		const x = board.querySelector(".ui-table-scroll")?.scrollLeft ?? 0;
		const { c, plan } = now;
		const rows = quote
			? quote.rooms.map((r, i) => rowHtml(plan, r, i)).join("")
			: blankRows(plan);
		const other = quote?.tent_plan;
		const guide =
			other && planOf(other.plan_id)
				? `<button type="button" class="ui-guide" data-do="tent-plan" data-id="${other.plan_id}">このテントに合うサイトは、${esc(other.name)}にあります</button>`
				: "";
		board.innerHTML = `${guide}${tableHtml(plan, c, headHtml(c.from, isHoliday), rows)}`;
		const box = board.querySelector(".ui-table-scroll");
		if (box) box.scrollLeft = x;
	}

	function rowHtml(plan: Plan, r: QuoteRoom, i: number): string {
		const fit = r.tent_fit ?? null;
		// 広さ不足の行は、空いている日もこの言葉だけを出して押せなくする
		const narrow = fit?.mark === "narrow" ? fit.label || "広さ不足" : null;
		const cls = narrow
			? "is-narrow"
			: fit?.mark === "recommended"
				? "is-recommended"
				: "";
		const first = r.days[0];
		// 7日とも同じ理由で選べない部屋は、1つにまとめて理由まで出す
		const same =
			first?.reason &&
			!canOpen(first) &&
			r.days.every((d) => d.state === first.state && d.reason === first.reason);
		const cells = same
			? `<td colspan="${r.days.length}" class="ui-table__off ui-table__same"><span>${esc(first.label)}<small>${esc(first.reason)}</small></span></td>`
			: r.days.map((d, k) => cellHtml(plan, r, d, i, k, narrow)).join("");
		return `<tr class="${cls}">${roomHtml(plan, r.room_id, r.name, fit)}${cells}</tr>`;
	}

	/** 押せるマスか（空きあり・残りわずかは金額があるとき、空きが分からないときはいつも） */
	const canOpen = (d: Cell): boolean =>
		/^https:\/\//.test(d.url ?? "") &&
		(d.state === "unknown" ||
			((d.state === "available" || d.state === "few") && d.total !== null));

	function cellHtml(
		plan: Plan,
		r: QuoteRoom,
		d: Cell,
		i: number,
		k: number,
		narrow: string | null,
	): string {
		const sign =
			d.state === "available" || d.state === "few" || d.state === "full"
				? icon(d.state, `ui-sign is-${d.state}`)
				: "";
		const price = d.total === null ? "" : `<b>${yen(d.total)}</b>`;
		if (canOpen(d)) {
			if (narrow)
				return `<td class="ui-table__off"><span>${esc(narrow)}</span></td>`;
			const body =
				d.state === "unknown"
					? `${price}<small>${esc(d.label)}</small>`
					: sign + price;
			const name = `${jpDate(d.date, isHoliday(d.date))} ${r.name} ${d.total === null ? "" : `${d.total}円 `}${d.label}`;
			return `<td class="${dayClass(d.date, isHoliday(d.date))}"><button type="button" class="ui-table__pick" data-do="select" data-row="${i}" data-col="${k}" aria-label="${esc(name)}" data-cta="reserve-price" data-cta-place="reserve-table" data-cta-field="${field(plan.tab)}" data-cta-target="${plan.plan_id}/${r.room_id}">${body}</button></td>`;
		}
		const why = d.reason
			? `<span class="sr-only">（${esc(d.reason)}）</span>`
			: "";
		return `<td class="ui-table__off"${d.reason ? ` title="${esc(d.reason)}"` : ""}><span>${sign}${esc(d.label)}${why}</span></td>`;
	}

	// ---- 枠 ----

	function show(title: string, body: string, keepScroll = false): void {
		const y = keepScroll ? sheet.scrollTop : 0;
		sheet.innerHTML = `<div class="ui-sheet__cap"><h2 id="rsv-sheet-title">${esc(title)}</h2><button type="button" class="ui-round" data-do="close" aria-label="閉じる">${icon("full")}</button></div><div class="ui-sheet__body">${body}</div>`;
		if (!sheet.open) sheet.showModal();
		sheet.scrollTop = y;
	}
	const choice = (
		action: string,
		id: string | number,
		label: string,
		sub: string | null,
		on: boolean,
	) =>
		`<button type="button" class="ui-choice" data-do="${action}" data-id="${esc(id)}" aria-pressed="${on}"><span>${esc(label)}${sub ? `<small>${esc(sub)}</small>` : ""}</span>${on ? icon("check") : ""}</button>`;

	function planSheet(): void {
		const now = current();
		if (!now) return;
		show(
			"プラン",
			plans
				.filter((p) => p.tab === now.plan.tab)
				.map((p) =>
					choice("set-plan", p.plan_id, p.name, p.lead, p === now.plan),
				)
				.join(""),
		);
	}

	function nightsSheet(): void {
		const now = current();
		if (!now) return;
		const [min, max] = nightsRange(now.plan);
		show(
			"泊数を選ぶ",
			Array.from({ length: max - min + 1 }, (_, i) => min + i)
				.map((n) => choice("set-nights", n, `${n}泊`, null, n === now.c.nights))
				.join(""),
		);
	}

	function peopleSheet(redraw = false): void {
		const now = current();
		if (!now || !draft) return;
		const max = peopleMax(now.plan);
		const age = now.plan.min_age;
		const rows: [PeopleKey, string, string | null][] = [
			["adults", "大人", age ? `${age}歳以上` : null],
			...CHILD_KEYS.filter((k) => max[k] > 0).map(
				(k): [PeopleKey, string, null] => [k, childLabel(now.plan, k), null],
			),
		];
		const people = draft;
		show(
			"ご利用人数",
			`${rows
				.map(([key, label, sub]) => {
					const n = people[key];
					const step = (by: number, off: boolean) =>
						`<button type="button" class="ui-round" data-do="step" data-id="${key}" data-by="${by}" aria-label="${label}を${by > 0 ? "増やす" : "減らす"}"${off ? " disabled" : ""}>${icon(by > 0 ? "plus" : "minus")}</button>`;
					return `<div class="ui-step"><span>${label}${sub ? `<small>${sub}</small>` : ""}</span>${step(-1, n <= (key === "adults" ? 1 : 0))}<output aria-live="polite">${n}</output>${step(1, n >= max[key])}</div>`;
				})
				.join(
					"",
				)}<button type="button" class="ui-btn" data-do="set-people">この人数で料金を見る</button>`,
			redraw,
		);
	}

	function confirmAdults(plan: Plan, adults: number): void {
		const age = plan.min_age ? `${plan.min_age}歳以上の方、` : "大人の方、";
		show(
			`${TAB_LABEL[plan.tab]}の人数`,
			`<p>${age}1組${peopleMax(plan).adults}名までのプランです。人数を大人${adults}名に変えて、料金を表示します。</p><button type="button" class="ui-btn" data-do="set-adults" data-id="${adults}">大人${adults}名で料金を見る</button><button type="button" class="ui-link" data-do="close">今の条件に戻る</button>`,
		);
	}

	function dateSheet(redraw = false): void {
		const now = current();
		if (!now) return;
		const count = new Date(
			Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0),
		).getUTCDate();
		const days = Array.from({ length: count }, (_, i) => addDays(month, i))
			.map((d) => {
				const off = d < today() || d > lastFrom();
				return `<button type="button" class="${dayClass(d)}" data-do="set-date" data-id="${d}" aria-label="${jpDate(d)}" aria-pressed="${d === now.c.from}"${off ? " disabled" : ""}>${dayNo(d)}</button>`;
			})
			.join("");
		const move = (by: number, off: boolean) =>
			`<button type="button" class="ui-round" data-do="month" data-by="${by}" aria-label="${by > 0 ? "翌月" : "前月"}"${off ? " disabled" : ""}>${icon(by > 0 ? "right" : "left")}</button>`;
		show(
			"表示する日付を選ぶ",
			`<div class="ui-months">${move(-1, month <= today())}<b aria-live="polite">${ym(month)}</b>${move(1, addDays(month, count) > lastFrom())}</div><div class="ui-days">${[..."日月火水木金土"].map((d) => `<span>${d}</span>`).join("")}${"<i></i>".repeat(weekday(month))}${days}</div><p class="ui-meta">選んだ日からの空き状況と料金を表示します。</p>`,
			redraw,
		);
	}

	function moveMonth(by: number): void {
		const d = new Date(toUtc(month));
		d.setUTCMonth(d.getUTCMonth() + by);
		month = d.toISOString().slice(0, 10);
	}

	function roomSheet(id: number): void {
		const room = current()?.plan.rooms.find((r: Room) => r.room_id === id);
		if (!room) return;
		const photos = room.photos
			.map(
				(p, i) =>
					`<img src="${esc(p.url)}" alt="${esc(p.title || `${room.name}の写真${i + 1}`)}" width="1600" height="1067"${i ? ' loading="lazy"' : ""} decoding="async">`,
			)
			.join("");
		show(
			room.name,
			`${photos ? `<div class="ui-photos" tabindex="0" role="group" aria-label="${esc(room.name)}の写真">${photos}</div>${room.photos.length > 1 ? `<p class="ui-meta">写真は${room.photos.length}枚あります。横に送ってご覧いただけます。</p>` : ""}` : ""}<h3>${esc(room.long_name)}</h3>${room.description ? `<p class="ui-text">${esc(room.description)}</p>` : ""}<button type="button" class="ui-btn-line" data-do="close">料金表に戻る</button>`,
		);
	}

	/** 枠の日付。後から祝日と分かったら、字だけを書き足す（fillHolidays） */
	const dateHtml = (d: string): string =>
		`<span data-date="${d}">${jpDate(d, isHoliday(d))}</span>`;

	/** 確認の枠には、表の7日より後の日（泊まりの続き・出発の日）も出る。その日の祝日だけを口に聞く */
	async function fillHolidays(): Promise<void> {
		const dates = () => [...sheet.querySelectorAll<HTMLElement>("[data-date]")];
		if (!cond || dates().every((s) => holidays.has(s.dataset.date ?? ""))) {
			return;
		}
		const from = addDays(cond.from, DAYS);
		if (askingFrom === from) return; // 聞いている間に開き直したとき。届いたら今の枠に書き足す
		askingFrom = from;
		try {
			keepHolidays(await fetchQuote({ ...cond, from }, null));
			for (const s of dates()) {
				const d = s.dataset.date ?? "";
				s.textContent = jpDate(d, isHoliday(d));
			}
		} catch {
			// 読めないときは、曜日だけのままにする（次に枠を開いたときに、もう一度聞く）
		} finally {
			if (askingFrom === from) askingFrom = "";
		}
	}

	function reviewSheet(): void {
		const now = current();
		if (!now || !selected) return;
		const { c, plan } = now;
		const { room, cell } = selected;
		const info = plan.rooms.find((r) => r.room_id === room.room_id);
		const photo = (info?.photos[0] ?? plan.photos[0])?.url;
		const year = `${cell.date.slice(0, 4)}年`;
		const when =
			c.nights === 0
				? `${year}${dateHtml(cell.date)}${plan.checkin_from && plan.checkout ? ` ${plan.checkin_from}〜${plan.checkout}` : ""}`
				: `${year}${dateHtml(cell.date)}〜${dateHtml(addDays(cell.date, c.nights))}`;
		const nights = (cell.nights ?? [])
			.map((n) => {
				const parts = [
					["大人", n.adults],
					["7人目以降の大人", n.extra_adults],
					["子ども", n.children],
				].filter(([, v]) => Number(v) > 0);
				const detail =
					parts.length > 1
						? `<small>${parts.map(([l, v]) => `${l} ${yen(Number(v))}`).join("・")}</small>`
						: "";
				return `<div><dt>${dateHtml(n.date)}${detail}</dt><dd>${yen(n.amount)}</dd></div>`;
			})
			.join("");
		const notes = [
			cell.state === "unknown" ? "空きは予約画面で確かめます" : "",
			c.people.adults >= 7 ? "7人目以降は、予約画面では別の欄に入ります" : "",
		]
			.filter(Boolean)
			.map((t) => `<p class="ui-note">${t}</p>`)
			.join("");
		const check =
			room.tent_fit?.mark === "check"
				? '<div class="ui-note"><p>このテントには小さめかもしれません。写真と広さで確かめられます。</p><button type="button" class="ui-link" data-do="consult-room">LINEでAIおいらに相談</button></div>'
				: "";
		show(
			"予約内容の確認",
			`${photo ? `<img class="ui-photo" src="${esc(photo)}" alt="" width="1600" height="1067">` : ""}<h3>${esc(room.name)}</h3><p class="ui-text">${esc(plan.name)}<br>${when}<br>${stay(c)}　${peopleList(plan, c.people, "名").join("・")}</p>${check}${nights ? `<dl class="ui-bill">${nights}</dl>` : ""}${cell.total === null ? "" : `<p class="ui-total"><span>合計（税込）</span><strong>${yen(cell.total)}</strong></p>`}<p class="ui-meta">追加の車・レンタル・薪などのオプションは、このあとの予約手続きの中で選べます。</p>${notes}<p class="ui-meta">この時点では、まだ予約は確定していません。</p><a class="ui-btn" href="${esc(cell.url)}" data-do="proceed" data-cta="reserve" data-cta-place="reserve-page" data-cta-field="${field(plan.tab)}" data-cta-target="${plan.plan_id}/${room.room_id}">この内容で予約手続きへ</a><button type="button" class="ui-link" data-do="close">ほかの日・サイトを見る</button>`,
		);
		void fillHolidays();
	}

	// ---- テントの枠 ----

	function tentSheet(): void {
		const now = current();
		if (!now) return;
		show(
			"テントで広さを選ぶ",
			`<label class="ui-meta" for="rsv-find">テントの名前で探す</label><input id="rsv-find" class="ui-input" type="search" maxlength="50" autocomplete="off" enterkeyhint="search"><p class="ui-text">張り綱やタープの分の広さも要ります。</p><div id="rsv-tents" aria-live="polite"></div><h3>設営スタイルから選ぶ</h3><div id="rsv-styles"></div>${now.c.tent || now.c.style ? '<button type="button" class="ui-link" data-do="clear-tent">テントの指定を外す</button>' : ""}`,
		);
		const input = el<HTMLInputElement>("rsv-find");
		const onType = () => findTents(input.value.trim(), SEARCH_WAIT_MS);
		input.addEventListener("input", (e) => {
			if (!(e as InputEvent).isComposing) onType();
		});
		input.addEventListener("compositionend", onType);
		if (styles.length > 0) drawStyles();
		else findTents("", 0);
	}
	function drawStyles(): void {
		const box = document.getElementById("rsv-styles");
		if (!box) return;
		box.innerHTML = styles
			.map((s) =>
				choice("set-style", s.key, s.label, null, cond?.style === s.key),
			)
			.join("");
	}
	function findTents(q: string, wait: number): void {
		const mine = ++searchSeq;
		clearTimeout(searchTimer);
		searching?.abort();
		const box = document.getElementById("rsv-tents");
		if (!box) return;
		box.innerHTML = "";
		// 1文字では口が何も返さないので呼ばない（設営スタイルがまだ無いときだけ、空の語で呼ぶ）
		if (q.length < 2 && styles.length > 0) return;
		searchTimer = window.setTimeout(async () => {
			const ctrl = new AbortController();
			searching = ctrl;
			let list: TentList;
			try {
				list = await fetchTents(q, ctrl.signal);
			} catch {
				if (mine === searchSeq && box.isConnected) {
					box.innerHTML = `<p class="ui-text">うまく読み込めませんでした。少し待ってから読み直せます。</p><button type="button" class="ui-btn-line" data-do="find-again">もう一度読み込む</button>${fallbackLink(current()?.plan.tab ?? "light")}`;
				}
				return;
			}
			styles = list.styles;
			if (mine !== searchSeq || !box.isConnected) return;
			drawStyles();
			if (q.length < 2) return;
			box.innerHTML =
				list.tents
					.map((t) =>
						choice(
							"set-tent",
							t.tent_id,
							tentTitle(t),
							null,
							cond?.tent === t.tent_id,
						),
					)
					.join("") ||
				'<p class="ui-text">このテントは一覧にありませんでした。設営スタイルからも選べます。</p>';
		}, wait);
	}

	// ---- AIおいらへの相談 ----

	function consultSheet(picked: Selected | null): void {
		const now = current();
		if (!now) return;
		const { c, plan } = now;
		const date = picked?.cell.date ?? (datePicked ? c.from : null);
		const people = peopleList(plan, c.people, "人").join("、");
		const start = date
			? `${jpDate(date)}${c.nights === 0 ? "に" : "から"}`
			: "";
		const tent = tentLabel(c);
		const text = `${start}${c.nights === 0 ? "日帰り" : stay(c)}、${people}で、${c.nights === 0 ? "日帰りのプラン" : TAB_LABEL[plan.tab]}を利用したいです。${tent ? tentSentence(tent) : ""}${picked ? `${picked.room.name}に張れますか？` : "おすすめのサイトはありますか？"}`;
		show(
			"LINEでAIおいらに相談",
			`<label class="ui-meta" for="rsv-message">相談の文（書き直せます）</label><textarea id="rsv-message" class="ui-input" rows="5">${esc(text)}</textarea><button type="button" class="ui-btn-line" data-do="copy">相談文をコピー</button><a class="ui-btn" href="${LINE_URL}" target="_blank" rel="noopener noreferrer">公式LINEを開く</a><p class="ui-meta">文は自動では送られません。LINEのトークに貼り付けて送れます。</p>`,
		);
	}
	async function copyMessage(button: HTMLElement): Promise<void> {
		const box = el<HTMLTextAreaElement>("rsv-message");
		try {
			await navigator.clipboard.writeText(box.value);
			button.textContent = "コピーしました";
		} catch {
			box.focus();
			box.select();
			button.textContent = "文を選びました。長押しでコピーできます";
		}
	}

	// ---- 操作 ----

	const actions: Record<string, (b: HTMLElement, id: string) => void> = {
		close: () => sheet.close(),
		retry: () => load(0),
		plan: planSheet,
		people: () => {
			if (cond) draft = { ...cond.people };
			peopleSheet();
		},
		nights: nightsSheet,
		tent: tentSheet,
		date: () => {
			if (cond) month = `${cond.from.slice(0, 7)}-01`;
			dateSheet();
		},
		consult: () => consultSheet(null),
		"consult-room": () => consultSheet(selected),
		copy: (b) => void copyMessage(b),
		tab: (b) => {
			const plan = plans.find((p) => p.tab === b.dataset.rsvTab);
			if (plan && plan.tab !== current()?.plan.tab) goPlan(plan);
		},
		"set-plan": (_, id) => {
			const plan = planOf(Number(id));
			if (plan) goPlan(plan);
		},
		"tent-plan": (_, id) => {
			const plan = planOf(Number(id));
			if (plan) goPlan(plan);
		},
		"set-adults": (_, id) => {
			sheet.close();
			if (!pendingPlan) return;
			const none = Object.fromEntries(CHILD_KEYS.map((k) => [k, 0]));
			setPlan(pendingPlan, { ...none, adults: Number(id) } as People);
			pendingPlan = null;
		},
		"set-nights": (_, id) => {
			sheet.close();
			change({ nights: Number(id) });
		},
		step: (b, id) => {
			if (!draft) return;
			const key = id as PeopleKey;
			const by = Number(b.dataset.by);
			draft = { ...draft, [key]: draft[key] + by };
			peopleSheet(true);
			// 描き直すと選んでいたボタンが消えるので、同じボタン（押せなくなったら反対側）を選び直す
			const buttons = [
				...sheet.querySelectorAll<HTMLButtonElement>(
					`[data-do="step"][data-id="${key}"]`,
				),
			].filter((x) => !x.disabled);
			(buttons.find((x) => x.dataset.by === String(by)) ?? buttons[0])?.focus();
		},
		"set-people": () => {
			sheet.close();
			if (draft) change({ people: draft });
		},
		month: (b) => {
			const by = Number(b.dataset.by);
			moveMonth(by);
			dateSheet(true);
			sheet
				.querySelector<HTMLButtonElement>(`[data-do="month"][data-by="${by}"]`)
				?.focus();
		},
		"set-date": (_, id) => {
			sheet.close();
			datePicked = true;
			change({ from: id });
		},
		prev: () => moveWeek(-DAYS),
		next: () => moveWeek(DAYS),
		room: (_, id) => roomSheet(Number(id)),
		select: (b) => {
			const room = quote?.rooms[Number(b.dataset.row)];
			const cell = room?.days[Number(b.dataset.col)];
			if (!room || !cell) return;
			selected = { room, cell };
			reviewSheet();
		},
		// リンクそのものはブラウザに任せる。戻ったときのために、条件と位置を覚えてから移る
		proceed: save,
		"set-tent": (b, id) => {
			sheet.close();
			tentName = b.textContent;
			change({ tent: Number(id), style: null });
		},
		"set-style": (_, id) => {
			sheet.close();
			tentName = null;
			change({ tent: null, style: id });
		},
		"clear-tent": () => {
			sheet.close();
			tentName = null;
			change({ tent: null, style: null });
		},
		"find-again": () =>
			findTents(el<HTMLInputElement>("rsv-find").value.trim(), 0),
	};

	function moveWeek(by: number): void {
		if (!cond) return;
		const to = addDays(cond.from, by);
		datePicked = false; // 週を送っただけの日付は、選んだ日ではない
		change({ from: to < today() ? today() : to });
	}

	document.addEventListener("click", (e) => {
		if (!(e.target instanceof Element)) return;
		if (e.target === sheet) {
			sheet.close(); // 枠の外を押したとき
			return;
		}
		const b = e.target.closest<HTMLElement>("[data-do]");
		if (b) actions[b.dataset.do ?? ""]?.(b, b.dataset.id ?? "");
	});
	sheet.addEventListener("close", () => {
		if (sheet.open) return; // 閉じた知らせは遅れて届く。もう次の枠を開いていれば何もしない
		clearTimeout(searchTimer);
		searching?.abort();
		searchSeq++;
	});

	window.addEventListener("pagehide", save);
	window.addEventListener("pageshow", (e) => {
		if (!e.persisted) return;
		if (sheet.open) sheet.close();
		if (!failed && Date.now() - loadedAt > FRESH_MS) load(0);
	});

	// ---- 始める ----

	// 日付の入ったリンクから開いたときは、その日付を選んだものとして扱う
	datePicked = saved
		? saved.datePicked
		: new URLSearchParams(location.search).has("from");
	tentName = saved?.tentName ?? null;
	load(0);
}
