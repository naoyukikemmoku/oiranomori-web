// /now/ の天気アイコン（自作の10種・インライン方式）。API が返す icon_key（"jma_201" / "now_cloudy"）を
// 10種のどれかにまとめ、HP 同梱の SVG 文字列を引く。SVG はビルド時に raw 文字列で取り込みバンドルへ同梱し、
// 呼び出し側で innerHTML としてインライン展開する。
//
// 雲の色は SVG の中で var(--cld) を使う。展開先の祖先に --cld を置けば、地の色に合わせて変わる
// （値は場面ごとの色の組・spec §4 の /now/）。雲以外（太陽・月・雨・雪・雷）の色は SVG に固定。
// ヘッダーの天気アイコンはこれを使わない（OpenWeather の画像のまま）。

const modules = import.meta.glob("../icons/weather/*.svg", {
	query: "?raw",
	import: "default",
	eager: true,
}) as Record<string, string>;

const ICONS: Record<string, string> = {};
for (const [path, raw] of Object.entries(modules)) {
	const key = path.split("/").pop()?.replace(".svg", "") ?? ""; // 例: sun / moonpart
	ICONS[key] = raw;
}

export type SkyIcon =
	| "sun"
	| "moon"
	| "part"
	| "moonpart"
	| "sunrain"
	| "cloud"
	| "rain"
	| "snow"
	| "fog"
	| "thunder";

// 気象庁の天気コード → 10種。表に無いコードは百の位で丸める（1=晴れ・2=くもり・3=雨・4=雪）。
const JMA: Record<string, SkyIcon> = {
	"100": "sun",
	"101": "part",
	"110": "part",
	"201": "part",
	"210": "part",
	"102": "sunrain",
	"112": "sunrain",
	"311": "sunrain",
	"200": "cloud",
	"202": "rain",
	"212": "rain",
	"300": "rain",
	"301": "rain",
	"302": "rain",
	"308": "rain",
	"313": "rain",
	"303": "snow",
	"314": "snow",
	"104": "snow",
	"115": "snow",
	"204": "snow",
	"215": "snow",
};

const NOW: Record<string, SkyIcon> = {
	now_clear: "sun",
	now_partly: "part",
	now_cloudy: "cloud",
	now_rain: "rain",
	now_snow: "snow",
	now_fog: "fog",
	now_thunder: "thunder",
};

/** icon_key → 10種の名前。night=true なら sun→moon・part→moonpart。未知は null（描かない）。 */
export function skyIcon(
	iconKey: string | null | undefined,
	night = false,
): SkyIcon | null {
	if (!iconKey) return null;
	let icon: SkyIcon | null = null;
	if (iconKey.startsWith("jma_")) {
		const code = iconKey.slice(4);
		icon = JMA[code] ?? null;
		if (!icon) {
			const h = code.slice(0, 1);
			icon =
				h === "1"
					? "sun"
					: h === "2"
						? "cloud"
						: h === "3"
							? "rain"
							: h === "4"
								? "snow"
								: null;
		}
	} else {
		icon = NOW[iconKey] ?? null;
	}
	if (night && icon === "sun") return "moon";
	if (night && icon === "part") return "moonpart";
	return icon;
}

/** 10種の名前 → インライン用 SVG 文字列。 */
export function iconSvg(icon: SkyIcon | null): string | null {
	if (!icon) return null;
	return ICONS[icon] ?? null;
}
