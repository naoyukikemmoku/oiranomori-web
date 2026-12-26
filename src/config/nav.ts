export type NavItem = {
	label: string;
	href: string;
	desc?: string;
};

// 上部のフィールド切替。tagline は名前に添える一言（spec §10.4 の第一案）。
export const topSwitch = [
	{ label: "ライトフォレスト", tagline: "林間キャンプ場", href: "/" },
	{ label: "ディープフォレスト", tagline: "大人だけの野営地", href: "/deep/" },
] as const;

export const floatingNav: NavItem[] = [
	{ label: "利用案内", href: "/light-guide/" },
];

// ───────────────────────────────────────────────────────────────
//  予約導線（proX）の単一ソース
//
//  planlist/ は日付未指定の初期表示で「プラン一覧(0)」になるため、
//  主要導線には使わない。日付・人数から入れる search/ を既定とする。
//  ※ これは初期表示の挙動であり、在庫ゼロを意味しない。
//    在庫の有無は実ブラウザの表示を正とする。
//  ※ plan/<id>/ 形式は 404 を返すため使用しない。
// ───────────────────────────────────────────────────────────────
const PROX_BASE = "https://www.489pro-x.com/ja/s/oiranomori";

/** 全体検索（日付・人数を入力できる入口）。グローバルな「予約する」はここへ。 */
export const PROX_SEARCH_URL = `${PROX_BASE}/search/`;

/** 全プラン一覧。初期表示が0件になるため主要CTAでは使わない（補助導線のみ）。 */
export const PROX_PLANLIST_URL = `${PROX_BASE}/planlist/`;

/**
 * ディープフォレスト専用プラン（plans=9）の予約URL。
 *
 * 実ブラウザで部屋リストまで到達することを確認済みの確定URL。
 * show=room（部屋リスト直行）であり、proxPlanUrl() が生成する
 * show=plan とは別物。Deep のCTAは必ずこの定数を使うこと。
 * クエリは実URLのまま保持する（順序・値を変更しない）。
 */
export const PROX_DEEP_RESERVE_URL = `${PROX_BASE}/search/?nights=1&r_num=1&num=1&plans=9&show=room&isPriceTotalPerson=false&nights_unspecified=1`;

/** ディープフォレストの予約CTA文言（全ページ統一）。 */
export const DEEP_RESERVE_LABEL = "ディープフォレストの空きを確認する";

// ───────────────────────────────────────────────────────────────
//  ライトのページとディープのページの一覧
//
//  上部のフィールド切替（Header）は、ライトの一覧にあるページで「ライトフォレスト」を、
//  ディープの一覧にあるページで「ディープフォレスト」を選んだ状態にする。
//  片方の森だけのページはその森を選んだ状態にし、両方の森に共通のページ
//  （/forest-day/・/firewood/・/residents/・/faq/・/reservation-guide/ など）は
//  どちらの一覧にも入れず、どちらも選ばない（spec §14.1 の「今どちらの森を見ているか」）。
//  パスは末尾の / まで書く。
// ───────────────────────────────────────────────────────────────

/** ライトのページ。上部の切替で「ライトフォレスト」を選んだ状態にする。 */
export const LIGHT_PAGE_PATHS = [
	"/",
	"/stay-light/",
	"/light-guide/",
	"/lightforest-map/",
	"/seasons/",
	"/sites/",
	"/sites/solo/",
	"/sites/duo/",
	"/sites/family/",
	"/sites/group/",
	"/sites/dogrun/",
];

/**
 * ディープのページ。上部の切替で「ディープフォレスト」を選んだ状態にし、
 * 固定の「予約する」（ReserveCTA）の行き先を PROX_DEEP_RESERVE_URL にする。
 */
export const DEEP_PAGE_PATHS = ["/deep/", "/deep-guide/", "/stay-deep/"];

/** 会員・予約確認まわり（補助導線）。予約の主導線は PROX_SEARCH_URL。 */
export const PROX_MEMBER_SIGNUP_URL = `${PROX_BASE}/member/input/`;
export const PROX_MEMBER_LOGIN_URL = `${PROX_BASE}/member/login/`;
export const PROX_BOOKING_LOOKUP_URL = `${PROX_BASE}/booking/login/`;

/** おいらの森の会員ページ（OirasApp）。ヘッダー・メニュー・フッターの会員の入口。同じタブで開く。 */
export const APP_MEMBER_URL = "https://oiranomori.com/app/member/";

/** 外部予約サイト。公式（PROX）が主導線で、こちらは補助。 */
export const RAKUTEN_CAMP_URL =
	"https://camp.travel.rakuten.co.jp/properties/836";
export const NAPPU_CAMP_URL = "https://www.nap-camp.com/tochigi/16990";

/** 外部予約サイトで予約した方の、予約の確認・キャンセル（未ログインならログイン画面が出る）。 */
export const RAKUTEN_BOOKING_URL = "https://camp.travel.rakuten.co.jp/travels";
export const NAPPU_BOOKING_URL =
	"https://www.nap-camp.com/identity/users/reservations";

/**
 * 日帰りデイキャンプの予約URL。日帰り（nights=0）の条件で検索を開く。
 * 日帰りのプラン（plans=14）を proxPlanUrl(14) で開くと「1泊」の条件のまま
 * 検索して0件になるため、日帰りには proxPlanUrl(14) を使わず必ずこの定数を使う。
 */
export const PROX_DAYCAMP_URL = `${PROX_BASE}/search/?path=daycamp&nights=0`;

/**
 * 日付つきの全体検索（その日から1泊の空き）。date は "YYYY-MM-DD"。
 * 検索画面で日付を選んだときの URL（dt=YYYYMMDD・nights）と同じ形。開くとその日〜翌日の条件で検索した状態になる
 * （2026-12-25 に実ブラウザで確認）。/now/ の週間天気予報の「〇日（土）の空きを見る」が使う。
 */
export function proxSearchDateUrl(date: string): string {
	return `${PROX_SEARCH_URL}?dt=${date.replaceAll("-", "")}&nights=1`;
}

/** プラン個別への着地URLを組み立てる（show=plan 形式）。Deep と日帰り（PROX_DAYCAMP_URL）には使わない。 */
export function proxPlanUrl(id: number | string): string {
	return `${PROX_BASE}/search/?plans=${id}&show=plan`;
}

export const reserveCta = {
	label: "予約する",
	href: PROX_SEARCH_URL,
};

// ナビ一元化：Footer / HamburgerMenu が参照する単一ソース。
//   active  未指定=true（false で disabled 描画／既存の準備中表示）
//   menu    未指定=true（false の項目はフッターのみ。ハンバーガーには出さない）
//   external 未指定=false
export type SiteNavItem = {
	label: string;
	href: string;
	external?: boolean;
	active?: boolean;
	menu?: boolean;
};

export type SiteNavGroup = {
	title: string;
	items: SiteNavItem[];
};

export const siteNav: SiteNavGroup[] = [
	{
		title: "予約・会員",
		items: [
			{
				label: "予約する",
				href: PROX_SEARCH_URL,
				external: true,
			},
			{ label: "予約ガイド", href: "/reservation-guide/" },
			{
				label: "ご予約確認",
				href: "https://www.489pro-x.com/ja/s/oiranomori/booking/login/",
				external: true,
				menu: false,
			},
			// 会員の入口は App の会員ページ（中にログインと proX の新規登録への導線がある）。同じタブで開く
			{ label: "会員ページ", href: APP_MEMBER_URL },
			{ label: "滞在中の方のポータル", href: "/s/portal" },
			{ label: "ポータルページの使い方", href: "/portal-guide/" },
			{ label: "キャンセルポリシー", href: "/policy/#cancel", menu: false },
		],
	},
	// キャンプのページは spec §14.2 のページの役割で2つに分ける：
	// 選ぶページ（キャンプ場を選ぶ）と、泊まると決めた人が読む利用案内（泊まる前に読む）。
	{
		title: "キャンプ場を選ぶ",
		items: [
			// /sites/ はライトフォレスト専用ハブ。Deep を選べる誤解を避けるため
			// ラベルに必ず「ライト」を明示する（Deep 用の同種リンクは作らない）。
			{ label: "ライトのサイト・区画を選ぶ", href: "/sites/" },
			// ライト／ディープは別商品として対で並べる。
			{ label: "ライトフォレストで過ごす一泊", href: "/stay-light/" },
			{ label: "ディープフォレストで過ごす一泊", href: "/stay-deep/" },
			{ label: "場内マップ（ライト）", href: "/lightforest-map/" },
			{ label: "おいらの森の四季", href: "/seasons/" },
			{ label: "おいらの薪", href: "/firewood/" },
		],
	},
	{
		title: "泊まる前に読む",
		items: [
			{ label: "ライトフォレスト 利用案内", href: "/light-guide/" },
			{ label: "ディープフォレスト 利用案内", href: "/deep-guide/" },
			{ label: "レンタル", href: "/rental/" },
			{ label: "売店", href: "/shop/" },
			{ label: "年間パスポート・回数券", href: "/passport/" },
			{ label: "よくある質問（FAQ）", href: "/faq/" },
		],
	},
	{
		title: "おいらの森",
		items: [
			{ label: "アクセス", href: "/access/" },
			{ label: "周辺案内", href: "/map/" },
			{ label: "天気・気温", href: "/now/" },
			{ label: "今日のおいらの森", href: "/forest-daily/" },
			{ label: "お知らせ", href: "/news/" },
			{ label: "お問い合わせ", href: "/contact/" },
		],
	},
	{
		title: "おいらと森と",
		items: [
			{ label: "森の住人", href: "/residents/" },
			{ label: "オイラーズ", href: "/oiras/" },
			{ label: "何もしない贅沢", href: "/forest-day/" },
			{ label: "おいらの愛用品", href: "/favorites/" },
			{
				label: "The 森 Chronicles",
				href: "https://note.com/oiranomori/m/m820d8cac57a3",
				external: true,
			},
			{ label: "メディア・ロケ地", href: "/media/" },
			{ label: "運営会社・関連組織", href: "/about/" },
			{ label: "利用規約", href: "/policy/#terms", menu: false },
			{ label: "プライバシーポリシー", href: "/policy/#privacy", menu: false },
		],
	},
];
