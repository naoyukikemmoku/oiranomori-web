// /now/ の「おすすめのプラン」。寒い日・雨の日・雪の日の3組（並び・写真・プラン名・一言はモックのまま）。
// 晴れの昼・くもりの昼・夕方・夜は「寒い日に」の組を出す（lib/nowScene.ts の planSetOf）。
// ページはこのデータを読むだけ。あとでビルドのときに外から流し込む形に替える予定（今は固定）。
//   planId  ProX のプラン ID。金額は data/planPrices.ts の PLAN_PRICES から出す。行き先はトップのプラン一覧と同じ
//           （日帰り＝14 は PROX_DAYCAMP_URL、ほかは proxPlanUrl）
//   name    プラン名。配列の切れ目でだけ改行する
//   img     写真。src/assets/images/ のもの、または public/images/lp/ の名前（"/images/lp/plan-dogrun" の形。
//           -1200 と avif・webp がそろっているもの）
//   note    一言

import type { ImageMetadata } from "astro";
import daycamp from "../assets/images/now_plan_daycamp.jpg";
import standard from "../assets/images/now_plan_standard.jpg";
import train from "../assets/images/now_plan_train.jpg";
import yaei from "../assets/images/now_plan_yaei.jpg";
import type { FunSet } from "../lib/nowScene";

export type NowPlan = {
	planId: number;
	name: string[];
	img: ImageMetadata | string;
	alt: string;
	note: string;
};

export type NowPlanSet = { heading: string; plans: NowPlan[] };

const DOGRUN_IMG = "/images/lp/plan-dogrun";

export const NOW_PLANS: Record<FunSet, NowPlanSet> = {
	cold: {
		heading: "寒い日に、おすすめのプラン",
		plans: [
			{
				planId: 14,
				name: ["日帰りデイキャンプ"],
				img: daycamp,
				alt: "夕暮れの森の焚き火台と薪",
				note: "泊まらずに、昼間の焚き火だけ。9:00〜18:00",
			},
			{
				planId: 4,
				name: ["スタンダード・", "オートサイト"],
				img: standard,
				alt: "落ち葉の森に張ったテント",
				note: "毛布も薪も、車に積んだまま横に置けます。",
			},
			{
				planId: 6,
				name: ["野営っぽく", "キャンプ"],
				img: yaei,
				alt: "冬の森に張った小さなテント",
				note: "車は入れません。静かな冬の林で、焚き火を。",
			},
			{
				planId: 7,
				name: ["貸切", "ドッグランサイト"],
				img: DOGRUN_IMG,
				alt: "笑っている犬",
				note: "柵の中を貸し切りです。犬は寒くても元気です。",
			},
		],
	},
	rain: {
		heading: "雨の日に、おすすめのプラン",
		plans: [
			{
				planId: 4,
				name: ["スタンダード・", "オートサイト"],
				img: standard,
				alt: "落ち葉の森に張ったテント",
				note: "雨の日も、車のすぐ横で荷物を下ろせます。",
			},
			{
				planId: 23,
				name: ["電車キャンパー", "歓迎"],
				img: train,
				alt: "電車から荷物を持って降りるキャンパー",
				note: "雨の中、重い荷物を背負って歩かなくても大丈夫。鴻野山駅まで無料でお迎えに行きます。",
			},
			{
				planId: 14,
				name: ["日帰りデイキャンプ"],
				img: daycamp,
				alt: "夕暮れの森の焚き火台と薪",
				note: "雨がやんだら、半日だけでも。9:00〜18:00",
			},
		],
	},
	snow: {
		heading: "雪の日に、おすすめのプラン",
		plans: [
			{
				planId: 14,
				name: ["日帰りデイキャンプ"],
				img: daycamp,
				alt: "夕暮れの森の焚き火台と薪",
				note: "朝9時から入れます。雪の残る午前中にどうぞ。",
			},
			{
				planId: 4,
				name: ["スタンダード・", "オートサイト"],
				img: standard,
				alt: "落ち葉の森に張ったテント",
				note: "寒くなったら、横に置いた車で暖まれます。",
			},
			{
				planId: 7,
				name: ["貸切", "ドッグランサイト"],
				img: DOGRUN_IMG,
				alt: "笑っている犬",
				note: "柵の中を貸し切りです。犬と雪の上を走れます。",
			},
			{
				planId: 23,
				name: ["電車キャンパー", "歓迎"],
				img: train,
				alt: "電車から荷物を持って降りるキャンパー",
				note: "雪道の運転が心配な日は、電車で。駅から無料で送迎します。",
			},
		],
	},
};

/** プランの一覧の下の注記（3組とも同じ） */
export const NOW_PLANS_NOTE =
	"料金は、人数の料金とサイトの料金の合計です。日帰りは1人の料金だけです。";
