import type { APIRoute } from "astro";
import { loadCampMap } from "../lib/campMap";

// 版の札。ビルドのたびに1回だけ書き出す（静的）。
// OirasApp が1時間おきにこれを見て、変わっていたら HP の本文を読み直す（docs/spec.md §8）。
// commit は Cloudflare Pages のビルド環境変数、ローカルでは "local"。
// built_at はビルドごとに必ず変わる（microCMS の更新で同じコミットのまま走るビルドでも変わる）。
// campmap_version はこのビルドが読んだ場内マップの公開の版の番号（/lightforest-map/ と同じ1回の読み取り）。
// OirasApp はこれで「HP に出ている版」を確かめる。読めなければビルドが止まる（src/lib/campMap.ts）。
export const GET: APIRoute = async () => {
	const campMap = await loadCampMap();
	const body = {
		commit: process.env.CF_PAGES_COMMIT_SHA || "local",
		built_at: new Date().toISOString(),
		campmap_version: campMap.version,
	};
	return new Response(JSON.stringify(body), {
		headers: { "Content-Type": "application/json; charset=utf-8" },
	});
};
