// おいらの話：/favorites/brushcutter/ の原稿（ナオの原稿。文を書き換えない）。
// 品は番号（favorite_id）で呼ぶ。品名・メーカー・型番・紹介文・購入先は、ビルドのときに
// App の「HP に出す版」から差し込む（src/lib/favorites.ts の resolveStories）。
// 版に無い番号を呼ぶとビルドが止まる。
// 話を足すときは、このフォルダに <英字の名前>.ts を置く（URL は /favorites/<英字の名前>/）。

import type { FavoriteStoryDraft } from "../../lib/favorites";

const story: FavoriteStoryDraft = {
	title: "刈払機は2台。先っぽは、場所と草で付け替える。",
	lead: "山林の篠刈り、田畑の畦、キャンプサイトの整備、砂利道まで。共立の刈払機2台に、刃とナイロンコードを付け替えて回している。おいらの使い分けを、良いところも困るところも書いておく。",
	published: "2026-12-08",
	updated: "2026-12-08",
	blocks: [
		{
			kind: "table",
			heading: "おいらの使い分け",
			columns: ["山林", "農地（畦・畝）", "キャンプサイト", "砂利道・構造物"],
			rows: [
				{
					label: "機械",
					cells: ["SRE3200", "SRE2740 ロング", "―", "どっちでも（気分）"],
				},
				{
					label: "主役",
					cells: [
						"シュレッダー 355mm",
						"チップソー",
						"ナイロンコード（落ち葉も飛ばせる）",
						"ナイロンコード＋自動送りヘッド",
					],
				},
				{
					label: "脇役",
					cells: [
						"ナイロン（春先のササ）",
						"ナイロン（畦を削らない）",
						"古いチップソー（ササ用）",
						"―",
					],
				},
			],
		},
		{ kind: "items", heading: "機械：共立の2台", items: [71, 72] },
		{ kind: "items", heading: "刃とコード", items: [73, 74, 75] },
		{
			kind: "items",
			heading: "自動送りヘッドの比べ",
			lead: "砂利道や舗装路、構造物のまわりで使う。どちらもナイロンコードを自動で送り出すヘッドで、切れ味は使うコード次第。",
			items: [76, 77],
		},
	],
};

export default story;
