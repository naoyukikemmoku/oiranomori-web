// 予約の入口の検証。依存なし（Node 標準のみ）。
//   実行: node scripts/check-reserve-links.mjs
//   前提: `npm run build` 済み（dist/ の出力を検査する）
//
// 検証内容
//   1. 予約を始めるために proX へ直に出るリンクが無いこと（残してよいものは ALLOWED。_redirects も見る）
//   2. すべてのページのフッターに「予約する」→ /reserve/ があること（言葉と行き先をそろえる）
//   3. data-cta="reserve" のリンクは /reserve/ へ同じタブで開くこと
//   4. ディープのページの予約CTA（固定の「予約する」を含む）が、ディープのタブで開くこと・文言が統一されていること
//   5. サイトマップに /reserve/ があること

import fs from "node:fs";
import path from "node:path";

const DIST = path.resolve(import.meta.dirname, "..", "dist");
const PROX = "https://www.489pro-x.com/ja/s/oiranomori/";
const DEEP_URL = "/reserve/?tab=deep";
const DEEP_LABEL = "ディープフォレストの空きを確認する";

/** proX のまま残すリンク（ページ → 行き先）。"*" は全ページ */
const ALLOWED = {
	"*": ["booking/login/"], // 予約の確認
	"/reservation-guide/": ["member/input/", "member/login/"], // 会員登録・ログイン
	"/policy/": [""], // 特定商取引法の表示の「予約サイト ProX」
	"/reserve/": ["search/"], // JavaScript が無いときの予約先
};

const errors = [];
const decode = (s) => s.replaceAll("&amp;", "&").replaceAll("&#38;", "&");
const attr = (tag, name) => {
	const m = tag.match(new RegExp(`\\s${name}="([^"]*)"`));
	return m ? decode(m[1]) : null;
};

const pages = fs.existsSync(DIST)
	? fs
			.readdirSync(DIST, { recursive: true })
			.map((f) => f.replaceAll("\\", "/"))
			.filter((f) => f.endsWith(".html"))
	: [];
if (pages.length === 0) errors.push("dist が無い（先に npm run build）");

let reserveLinks = 0;
for (const file of pages) {
	const page = `/${file.replace(/index\.html$/, "")}`;
	const html = fs.readFileSync(path.join(DIST, file), "utf8");
	const links = [...html.matchAll(/<a\b[^>]*>/g)].map((m) => m[0]);

	// 1
	const allowed = [...ALLOWED["*"], ...(ALLOWED[page] ?? [])];
	for (const tag of links) {
		const href = attr(tag, "href") ?? "";
		if (!href.includes("489pro-x.com")) continue;
		if (!allowed.some((a) => href === PROX + a)) {
			errors.push(`${page}: proX へ直に出るリンク → ${href}`);
		}
	}

	// 2
	const footer = html.slice(html.lastIndexOf("<footer"));
	const item = footer.match(
		/<a\b[^>]*data-cta-place="footer"[^>]*>([\s\S]*?)<\/a>/,
	);
	const label = item?.[1].replace(/<[^>]*>/g, "").trim();
	if (attr(item?.[0] ?? "", "href") !== "/reserve/" || label !== "予約する") {
		errors.push(`${page}: フッターに「予約する」→ /reserve/ がない`);
	}

	// 3
	const ctas = links.filter((t) => attr(t, "data-cta") === "reserve");
	reserveLinks += ctas.length;
	for (const tag of ctas) {
		const href = attr(tag, "href") ?? "";
		if (!/^\/reserve\/(\?|$)/.test(href)) {
			errors.push(`${page}: 予約CTA が /reserve/ でない → ${href}`);
		}
		if (attr(tag, "target")) {
			errors.push(`${page}: 予約CTA が別のタブで開く → ${href}`);
		}
	}

	// 4
	if (["/deep/", "/deep-guide/", "/stay-deep/"].includes(page)) {
		const deep = ctas.filter((t) => attr(t, "data-cta-field") === "deep");
		if (!deep.some((t) => attr(t, "data-cta-place") === "sticky")) {
			errors.push(`${page}: 固定の「予約する」がディープの予約CTAでない`);
		}
		for (const tag of deep) {
			if (attr(tag, "href") !== DEEP_URL) {
				errors.push(`${page}: ディープの予約CTA → ${attr(tag, "href")}`);
			}
		}
		if (!html.includes(DEEP_LABEL)) {
			errors.push(`${page}: CTA文言「${DEEP_LABEL}」がない`);
		}
	}
}

if (pages.length > 0) {
	const redirects = fs.readFileSync(path.join(DIST, "_redirects"), "utf8");
	for (const line of redirects.split(/\r?\n/)) {
		if (!line.startsWith("#") && line.includes("489pro-x.com")) {
			errors.push(`_redirects: proX への転送 → ${line}`);
		}
	}
	// 5
	const sitemap = fs.readFileSync(path.join(DIST, "sitemap-0.xml"), "utf8");
	if (!sitemap.includes("<loc>https://oiranomori.jp/reserve/</loc>")) {
		errors.push("サイトマップに /reserve/ がない");
	}
}

if (errors.length) {
	for (const e of errors) console.error(`ERROR ${e}`);
	console.error(`\n✗ 予約の入口: ${errors.length} 件の問題`);
	process.exit(1);
}
console.log(
	`✓ 予約の入口OK（${pages.length} ページ・予約CTA ${reserveLinks} 件）`,
);
