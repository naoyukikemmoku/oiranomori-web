// 場内マップ（ライトフォレスト・/lightforest-map/）の材料＝OirasApp の「場内マップの公開の版」。
// ビルドのときにだけ読む（ブラウザでは読まない）。読めない・形が外れたら throw してビルドを止める
// （空や古い形で公開しない。Cloudflare Pages は前に成功したビルドを出し続ける）。
// 取り決めの正本は OirasApp 側：docs/spec_camp.md §5-X「場内マップの公開の版」・docs/spec_hp.md §1-B。
// 1回のビルドで読むのは1回だけ（場内マップのページと /build.json の campmap_version が同じ版を指すように）。

export const CAMPMAP_VERSION_URL =
	"https://oiranomori.com/app/camp/api/campmap_version.php";

// 読む中身の形（schema）。App が形を変えたら番号が変わる＝ここも合わせて直すまでビルドを止める
const SCHEMA = 1;

// 区画の数の下限。今は 46。空や途中で切れた版を出さないための歯止め（App 側でも確かめている）
const MIN_SITES = 30;

// 場内の範囲（WGS84）。App の確かめ（経度 140.060〜140.075・緯度 36.635〜36.645）と同じ
const LAT_MIN = 36.635;
const LAT_MAX = 36.645;
const LNG_MIN = 140.06;
const LNG_MAX = 140.075;

// 版に入っていてはいけないキー（料金・内向きのメモ）。入っていたらビルドを止める
const FORBIDDEN_KEYS =
	/^(notes?|price|prices|fee|fees|amount|charge|charges|rate|rates)$/i;

export type CampMapSiteType = {
	code: string;
	label: string;
	text: string | null;
	guide_guests_min: number | null;
	guide_guests_max: number | null;
};

export type CampMapSite = {
	site_no: string;
	name: string;
	type: string;
	one_line: string | null;
	area_sqm: number | null;
	usable_area_sqm: number | null;
	parking: string | null;
	carside_tarp: string | null;
	peg: string | null;
	drainage: string | null;
	popularity: string | null;
	photos: string[];
	lat: number;
	lng: number;
};

export type CampMapFacility = {
	id: string;
	name: string;
	type: string;
	description: string | null;
	photos: string[];
	lat: number;
	lng: number;
};

export type CampMap = {
	version: number;
	createdAt: string;
	siteTypes: CampMapSiteType[];
	sites: CampMapSite[];
	facilities: CampMapFacility[];
};

class CampMapError extends Error {}

function fail(msg: string): never {
	throw new CampMapError(
		`[campmap] 場内マップの公開の版が読めないので、ビルドを止めます：${msg}（${CAMPMAP_VERSION_URL}）`,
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

function numOrNull(
	o: Obj,
	k: string,
	where: string,
	opt: { int?: boolean; min?: number } = {},
): number | null {
	if (!(k in o)) fail(`${where} に ${k} が無い`);
	const v = o[k];
	if (v === null) return null;
	if (typeof v !== "number" || !Number.isFinite(v))
		fail(`${where} の ${k} が数でも null でもない`);
	if (opt.int && !Number.isInteger(v)) fail(`${where} の ${k} が整数でない`);
	if (opt.min !== undefined && v < opt.min)
		fail(`${where} の ${k} が ${opt.min} より小さい`);
	return v;
}

function photos(o: Obj, where: string): string[] {
	const v = o.photos;
	if (!Array.isArray(v)) fail(`${where} の photos が配列でない`);
	return v.map((p, i) => {
		if (typeof p !== "string" || !/^https:\/\/\S+$/.test(p))
			fail(`${where} の photos[${i}] が https の URL でない`);
		return p;
	});
}

function point(o: Obj, where: string): { lat: number; lng: number } {
	const lat = o.lat;
	const lng = o.lng;
	if (typeof lat !== "number" || typeof lng !== "number")
		fail(`${where} の lat・lng が数でない`);
	if (lat < LAT_MIN || lat > LAT_MAX || lng < LNG_MIN || lng > LNG_MAX)
		fail(`${where} の位置（${lat}, ${lng}）が場内の範囲の外`);
	return { lat, lng };
}

function findForbidden(v: unknown, path: string): void {
	if (Array.isArray(v)) {
		for (const [i, x] of v.entries()) findForbidden(x, `${path}[${i}]`);
		return;
	}
	if (!isObj(v)) return;
	for (const [k, x] of Object.entries(v)) {
		if (FORBIDDEN_KEYS.test(k))
			fail(`${path}.${k} がある（料金・内向きのメモは出さない）`);
		findForbidden(x, `${path}.${k}`);
	}
}

/** 公開の口の応答（JSON を解いたもの）を確かめて、ページで使う形にする。外れたら throw */
export function parseCampMap(body: unknown): CampMap {
	if (!isObj(body)) fail("応答が JSON のオブジェクトでない");
	if (body.ok !== true)
		fail(`ok が true でない（error: ${String(body.error ?? "なし")}）`);
	if (body.kind !== "campmap")
		fail(`kind が campmap でない（${String(body.kind)}）`);
	if (body.schema !== SCHEMA)
		fail(
			`schema が ${SCHEMA} でない（${String(body.schema)}）＝HP 側を新しい形に合わせるまで止める`,
		);
	const version = body.version;
	if (typeof version !== "number" || !Number.isInteger(version) || version < 1)
		fail("version が 1 以上の整数でない");
	const createdAt = typeof body.created_at === "string" ? body.created_at : "";
	const data = body.data;
	if (!isObj(data)) fail("data がオブジェクトでない");
	findForbidden(data, "data");

	const rawTypes = data.site_types;
	const rawSites = data.sites;
	const rawFacilities = data.facilities;
	if (!Array.isArray(rawTypes) || rawTypes.length === 0)
		fail("site_types が空か配列でない");
	if (!Array.isArray(rawSites)) fail("sites が配列でない");
	if (rawSites.length < MIN_SITES)
		fail(`区画が ${rawSites.length} しかない（${MIN_SITES} 未満）`);
	if (!Array.isArray(rawFacilities)) fail("facilities が配列でない");

	const siteTypes: CampMapSiteType[] = rawTypes.map((t, i) => {
		const w = `site_types[${i}]`;
		if (!isObj(t)) fail(`${w} がオブジェクトでない`);
		const min = numOrNull(t, "guide_guests_min", w, { int: true, min: 1 });
		const max = numOrNull(t, "guide_guests_max", w, { int: true, min: 1 });
		if (min !== null && max !== null && min > max)
			fail(`${w} の目安の人数の下限が上限より大きい`);
		return {
			code: str(t, "code", w),
			label: str(t, "label", w),
			text: strOrNull(t, "text", w),
			guide_guests_min: min,
			guide_guests_max: max,
		};
	});
	const codes = new Set(siteTypes.map((t) => t.code));
	if (codes.size !== siteTypes.length)
		fail("site_types の code が重なっている");

	const seenSite = new Set<string>();
	const sites: CampMapSite[] = rawSites.map((s, i) => {
		const w = `sites[${i}]`;
		if (!isObj(s)) fail(`${w} がオブジェクトでない`);
		const site_no = str(s, "site_no", w);
		if (seenSite.has(site_no)) fail(`区画の番号 ${site_no} が重なっている`);
		seenSite.add(site_no);
		const type = str(s, "type", w);
		if (!codes.has(type))
			fail(`${w}（${site_no}）の区分 ${type} が site_types に無い`);
		return {
			site_no,
			name: str(s, "name", w),
			type,
			one_line: strOrNull(s, "one_line", w),
			area_sqm: numOrNull(s, "area_sqm", w, { min: 0 }),
			usable_area_sqm: numOrNull(s, "usable_area_sqm", w, { min: 0 }),
			parking: strOrNull(s, "parking", w),
			carside_tarp: strOrNull(s, "carside_tarp", w),
			peg: strOrNull(s, "peg", w),
			drainage: strOrNull(s, "drainage", w),
			popularity: strOrNull(s, "popularity", w),
			photos: photos(s, w),
			...point(s, w),
		};
	});

	const seenFacility = new Set<string>();
	const facilities: CampMapFacility[] = rawFacilities.map((f, i) => {
		const w = `facilities[${i}]`;
		if (!isObj(f)) fail(`${w} がオブジェクトでない`);
		const id = str(f, "id", w);
		if (seenFacility.has(id)) fail(`施設の id ${id} が重なっている`);
		seenFacility.add(id);
		return {
			id,
			name: str(f, "name", w),
			type: str(f, "type", w),
			description: strOrNull(f, "description", w),
			photos: photos(f, w),
			...point(f, w),
		};
	});

	return { version, createdAt, siteTypes, sites, facilities };
}

async function fetchOnce(): Promise<unknown> {
	const r = await fetch(CAMPMAP_VERSION_URL, {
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

async function fetchCampMap(): Promise<CampMap> {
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
		return parseCampMap(body);
	}
	fail(`${waits.length} 回読んで読めなかった（${last}）`);
}

/** 区分の目安の人数を「目安 1〜2名」の形にする（上限・定員に読める書き方はしない）。無ければ null */
export function guestGuideLabel(t: CampMapSiteType): string | null {
	const { guide_guests_min: min, guide_guests_max: max } = t;
	if (min !== null && max !== null)
		return min === max ? `目安 ${min}名` : `目安 ${min}〜${max}名`;
	if (min !== null) return `目安 ${min}名〜`;
	if (max !== null) return `目安 〜${max}名`;
	return null;
}

/** ドッグランを除く区画の数（オート＝区分のコードの最後が A／区画サイト＝それ以外）と、全体の数 */
export function siteCounts(m: CampMap): {
	auto: number;
	kukaku: number;
	dogrun: number;
	total: number;
} {
	const isDogrun = (type: string) => type === "Dogrun-A";
	const dogrun = m.sites.filter((s) => isDogrun(s.type)).length;
	const auto = m.sites.filter(
		(s) => !isDogrun(s.type) && /-A$/.test(s.type),
	).length;
	return {
		auto,
		kukaku: m.sites.length - auto - dogrun,
		dogrun,
		total: m.sites.length,
	};
}

let loading: Promise<CampMap> | null = null;

/** ビルドの中で1回だけ読む（2回目からは同じ結果を返す） */
export function loadCampMap(): Promise<CampMap> {
	if (!loading) loading = fetchCampMap();
	return loading;
}
