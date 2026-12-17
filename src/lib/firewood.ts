// こだわりの薪販売（/firewood/）の値段の材料＝OirasApp の商品マスタの「版」（src/lib/shopItems.ts と同じ版）。
// 品名・値段・単位は版から入れる。ページに手で書くのは、item_id ごとの長さ・★・説明の文と、小割りの「透明袋」だけ。
// 決まり（2026-12-17 ナオ決定・docs/spec.md §4 の /firewood/ の行）：
// - 薪の種類の札は、版の薪の品（firewood true）のうち単位が「袋」の品だけ。手書きの表に無い袋の品は名前と値段だけの札にする。
//   袋でない品（今は 75 プレミア薪・77 スウェーデントーチ製作費）は札に出さず、ビルドのログに出す。版に無い札は出さない（止めない）。
// - 「薪の買い方」01 量り売りは 64・65、03 ネット売りの「¥◯ 〜」は 66〜72 の一番安い値段（73 小割り針葉樹は入れない）。
//   ある品だけで出し、01 または 03 の値段が1つも無ければビルドを止める。
// - 64〜73 が版にあって値段が空か 0、または単位が 64・65＝kg／66〜73＝袋 と違えばビルドを止める。

import type { ShopItem, ShopItems } from "./shopItems";

/** 01 セルフ量り売り（ご宿泊の方・ご宿泊以外の方） */
export const BULK_IDS = [64, 65] as const;
/** 03 樹種別ネット売りの「¥◯ 〜」を作る品（66〜72。73 小割り針葉樹は入れない） */
export const NET_IDS = [66, 67, 68, 69, 70, 71, 72] as const;
/** 66〜72 と 73 小割り針葉樹（単位が袋でなければビルドを止める） */
const BAG_IDS = [...NET_IDS, 73];
/** 値段が空か 0 ならビルドを止める品 */
const CHECKED_IDS = [...BULK_IDS, ...BAG_IDS];
/** スウェーデントーチの切り込み（FAQ の「薪代＋¥◯」） */
export const TORCH_ID = 77;

const BAG = "袋";
const KG = "kg";

export type FirewoodCard<H> = {
	itemId: number;
	name: string;
	/** 「¥1,100 / 1袋」 */
	price: string;
	/** 手書きの表の中身。手書きの表に無い袋の品は null（名前と値段だけの札） */
	hand: H | null;
};

export type FirewoodPage<H> = {
	cards: FirewoodCard<H>[];
	/** 01 の値段の行（版の name と「¥100 / kg」） */
	bulk: { name: string; price: string }[];
	/** 03 の「¥770 〜」 */
	netFrom: string;
	/** 77 の値段。版に無い・値段が無いときは null（FAQ の値段の括弧を出さない） */
	torchPrice: number | null;
	/** ビルドのログに出す文 */
	notes: string[];
};

function fail(msg: string): never {
	throw new Error(
		`[firewood] 薪の値段が版から作れないので、ビルドを止めます：${msg}`,
	);
}

const yen = (n: number) => `¥${n.toLocaleString("ja-JP")}`;

/**
 * 版と手書きの表（item_id → 中身。並びは札の並び）から、/firewood/ の値段の部分を作る。
 * 外れたら throw してビルドを止める。止めない外れは notes に入れる。
 */
export function buildFirewood<H>(
	shop: ShopItems,
	hand: ReadonlyArray<readonly [number, H]>,
): FirewoodPage<H> {
	const notes: string[] = [];
	const fw = shop.items.filter((it) => it.firewood);
	const byId = new Map<number, ShopItem>(fw.map((it) => [it.itemId, it]));

	for (const id of CHECKED_IDS) {
		const it = byId.get(id);
		if (it && (it.price === null || it.price <= 0))
			fail(`item_id ${id}（${it.name}）の値段が空か 0`);
	}
	for (const id of BAG_IDS) {
		const it = byId.get(id);
		if (it && it.unitName !== BAG)
			fail(
				`item_id ${id}（${it.name}）の単位が袋でない（${it.unitName ?? "なし"}）`,
			);
	}

	const isBag = (it: ShopItem) => it.unitName === BAG;
	const bagPrice = (it: ShopItem): number => {
		if (it.price === null || it.price <= 0)
			fail(`袋の品 item_id ${it.itemId}（${it.name}）の値段が空か 0`);
		return it.price;
	};
	const card = (it: ShopItem, h: H | null): FirewoodCard<H> => ({
		itemId: it.itemId,
		name: it.name,
		price: `${yen(bagPrice(it))} / 1${BAG}`,
		hand: h,
	});

	// 札：手書きの表の並び → 手書きの表に無い袋の品（版の並び）
	const handIds = new Set(hand.map(([id]) => id));
	const cards: FirewoodCard<H>[] = [];
	for (const [id, h] of hand) {
		const it = byId.get(id);
		if (!it) {
			notes.push(`item_id ${id} は版の薪の品に無いので、札を出さない`);
			continue;
		}
		if (!isBag(it)) {
			notes.push(
				`item_id ${id}（${it.name}）は単位が「${it.unitName ?? "なし"}」で袋でないので、札を出さない`,
			);
			continue;
		}
		cards.push(card(it, h));
	}
	for (const it of fw) {
		if (handIds.has(it.itemId)) continue;
		if (isBag(it)) {
			notes.push(
				`item_id ${it.itemId}（${it.name}）は手書きの表に無い袋の品なので、名前と値段だけの札を出す`,
			);
			cards.push(card(it, null));
		} else if (!(BULK_IDS as readonly number[]).includes(it.itemId)) {
			notes.push(
				`item_id ${it.itemId}（${it.name}）は単位が「${it.unitName ?? "なし"}」で袋でないので、札を出さない`,
			);
		}
	}

	// 01 セルフ量り売り
	const bulk: FirewoodPage<H>["bulk"] = [];
	for (const id of BULK_IDS) {
		const it = byId.get(id);
		if (!it) {
			notes.push(
				`item_id ${id} は版の薪の品に無いので、01 の値段の行を出さない`,
			);
			continue;
		}
		if (it.unitName !== KG)
			fail(
				`item_id ${id}（${it.name}）の単位が kg でない（${it.unitName ?? "なし"}）`,
			);
		bulk.push({ name: it.name, price: `${yen(it.price as number)} / ${KG}` });
	}
	if (bulk.length === 0) fail("01 量り売りの値段（64・65）が1つも無い");

	// 03 樹種別ネット売り（札に出る 66〜72 の一番安い値段）
	const netPrices = cards
		.filter((c) => (NET_IDS as readonly number[]).includes(c.itemId))
		.map((c) => byId.get(c.itemId)?.price as number);
	if (netPrices.length === 0)
		fail("03 ネット売りの値段（66〜72 の袋の品）が1つも無い");
	const netFrom = `${yen(Math.min(...netPrices))} 〜`;

	// FAQ のスウェーデントーチ（77）
	const torch = shop.items.find((it) => it.itemId === TORCH_ID);
	let torchPrice: number | null = null;
	if (torch && torch.price !== null && torch.price > 0)
		torchPrice = torch.price;
	else
		notes.push(
			`item_id ${TORCH_ID} の値段が版に無いので、FAQ のスウェーデントーチの値段を出さない`,
		);

	return { cards, bulk, netFrom, torchPrice, notes };
}
