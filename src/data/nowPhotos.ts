// /now/ の一番上の写真の代わり。ふだんは App の公開 API の写真を出す（lib/nowPhotoBook.ts）。
// 使っている一覧でその季節と場面の枠が空・一覧が1つも無い・写真が読み込めないときに、ここの写真を出す。
// 6つの場面ごとに何枚でも並べられる。出す1枚は JST の日付で順番に選ぶ
// （同じ日は同じ写真・lib/nowScene.ts の photoIndex）。写真を足すときは、src/assets/images/ に置いて
// import し、その場面の並びに1行足すだけでよい（ページは書き換えない）。
//   src        写真（src/assets/images/ のもの）
//   alt        写真の説明
//   spPosition スマホ（767px 以下）での切り抜き位置（CSS の object-position）
//   position   PC での切り抜き位置。省略すると spPosition と同じ

import type { ImageMetadata } from "astro";
import dusk from "../assets/images/now_dusk.jpg";
import night from "../assets/images/now_night.jpg";
import sunny from "../assets/images/now_sunny.jpg";
import morning from "../assets/images/seasons_autumn_leaffall.jpg";
import snow from "../assets/images/seasons_winter_snow.jpg";
import rain from "../assets/images/sites_duo_hero.jpg";
import type { NowScene } from "../lib/nowScene";

export type ScenePhoto = {
	src: ImageMetadata;
	alt: string;
	spPosition: string;
	position?: string;
};

export const NOW_SCENE_PHOTOS: Record<NowScene, ScenePhoto[]> = {
	sunny: [
		{
			src: sunny,
			alt: "葉を落とした木々の向こうに広がる、冬の青空と日の光",
			spPosition: "50% 50%",
		},
	],
	cloudy: [
		{
			src: morning,
			alt: "葉が落ちた冬の森と広い空",
			spPosition: "50% 50%",
		},
	],
	dusk: [
		{
			src: dusk,
			alt: "夕日が差し込む冬の林と、落ち葉のサイトに停めた車",
			spPosition: "30% 60%",
		},
	],
	night: [
		{
			src: night,
			alt: "日が暮れた森で、灯りのついた黄色いテント",
			spPosition: "16% 62%",
		},
	],
	rain: [
		{
			src: rain,
			alt: "薄暗い森に張ったタープと、その下でくつろぐ人",
			spPosition: "50% 45%",
		},
	],
	snow: [
		{
			src: snow,
			alt: "雪の積もった森と青空",
			spPosition: "50% 60%",
		},
	],
};
