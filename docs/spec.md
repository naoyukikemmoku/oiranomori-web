# 里山パークおいらの森 — サイト仕様書

最終更新：2027年1月2日

---

## 目次

1. [サイト基本情報](#1-サイト基本情報)
2. [技術スタックと環境](#2-技術スタックと環境)
3. [レイアウト構成](#3-レイアウト構成)
4. [ページ一覧](#4-ページ一覧)
5. [データ構造](#5-データ構造)
6. [JSON-LD 実装状況](#6-json-ld-実装状況)
7. [リダイレクト](#7-リダイレクト)
8. [ビルド・デプロイ](#8-ビルドデプロイ)
9. [予約システム表記ルール](#9-予約システム表記ルール)
10. [未対応・作業待ちコンテンツ](#10-未対応作業待ちコンテンツ)
11. [サービス方針・運用上の注意事項](#11-サービス方針運用上の注意事項)
12. [OirasApp バックエンド連携](#12-oirasapp-バックエンド連携)
13. [`/sites/`（区画紹介）アーキテクチャ](#13-sites区画紹介アーキテクチャ)
14. [ページの役割と条件の正本](#14-ページの役割と条件の正本)

---

## 1. サイト基本情報

### 名称・ドメイン

| 項目 | 内容 |
|---|---|
| 正式名称 | 里山パークおいらの森 |
| 英語名 | Satoyama Park Oira no Mori |
| ドメイン | oiranomori.jp |

**改称の事実**：2026年 HP リニューアルに伴い、「フォレストパーク おいらの森」から「里山パークおいらの森」へ改称。旧称の残存を発見した場合は修正対象とする。

### 連絡先

| 項目 | 内容 |
|---|---|
| 電話 | 050-3647-1047 |
| メール | oira@oiranomori.jp |
| 住所 | 栃木県那須烏山市福岡1047 |
| 郵便番号 | 321-0525 |

### 運営会社

**株式会社 橋本商事**（Operating Company）

| 項目 | 内容 |
|---|---|
| 代表取締役 | 橋本佳子 |
| 設立 | 2020年（令和2年）6月15日 |
| 所在地 | 栃木県那須烏山市福岡1047 |
| 取引銀行 | 栃木銀行 |
| ウェブサイト | https://hashimoto1047.co.jp |

### 関連法人・団体

**株式会社 やつだファーム**（Related Company）

| 項目 | 内容 |
|---|---|
| 代表取締役 | 橋本佳子 |
| 事業 | 農業（かぼちゃ・サトイモ等） |
| 所在地 | 栃木県那須烏山市福岡34-1 |
| 登記 | 2025年12月 |
| ウェブサイト | https://yatsudafarm.co.jp |
| Instagram | https://www.instagram.com/minami.satoyama/ |

**やつびと百年の森**（Related Organization）

| 項目 | 内容 |
|---|---|
| 形態 | 任意団体 |
| 設立 | 2025年 |
| 所在地 | 栃木県那須烏山市福岡1047（株式会社橋本商事と同住所） |
| 活動 | 里山景観の保全・林業 |
| ウェブサイト | https://yatsubito100.jp |

### SNS アカウント

全サービスで `@oiranomori` に統一。

| サービス | URL |
|---|---|
| note | https://note.com/oiranomori |
| Instagram | https://instagram.com/oiranomori |
| Facebook | https://facebook.com/oiranomori |
| X（旧Twitter） | https://x.com/oiranomori |

---

## 2. 技術スタックと環境

### フレームワーク・主要ライブラリ（package.json 実測値）

| パッケージ | バージョン | 区分 |
|---|---|---|
| astro | ^5.16.11 | 本番依存 |
| microcms-js-sdk | ^3.2.0 | 本番依存 |
| @tailwindcss/vite | ^4.1.18 | 本番依存 |
| @astrojs/sitemap | ^3.7.0 | 開発依存 |
| astro-robots-txt | ^1.0.0 | 開発依存 |
| @biomejs/biome | ^2.3.11 | 開発依存 |
| sharp | ^0.34.5 | 開発依存 |
| tailwindcss | ^4.1.18 | 開発依存 |
| postcss | ^8.5.6 | 開発依存 |
| autoprefixer | ^10.4.23 | 開発依存 |

`daisyui ^5.5.14` が devDependencies に存在するが、CLAUDE.md の禁忌事項により使用禁止。ビルドには影響しない。

### 補助 API

| API | 認証 | 用途 | 使用箇所 |
|---|---|---|---|
| Google Maps JavaScript API | `PUBLIC_GMAPS_API_KEY` | 周辺案内 | `src/pages/map/index.astro` |

OirasApp 公開 API 群（混雑・気象アドバイザリ等）は §12 参照。

ヘッダーの天気・気温は、OirasApp の `current.php`（`https://oiranomori.com/app/weather/api/public/current.php`）から取る（§12.1 #2）。

ヘッダーの天気アイコンは、`current.php` が返す OpenWeather のアイコンコード（`weather.icon`。例：`04d`）から、OpenWeather のアイコン画像（`https://openweathermap.org/img/wn/{icon}@2x.png`）を表示している。Google Maps の Advanced Markers 対応のためには `PUBLIC_GMAPS_MAP_ID` も必要（未設定時はコンソール警告を出力）。

### リンター / フォーマッター

**Biome**（@biomejs/biome ^2.3.11）。コミット前に必ず通す。

### 計測

| ツール | 測定 ID / 状態 |
|---|---|
| GA4 | `G-74NDHG8YJ7` |
| Google Search Console | 使用中（ナオ管理） |
| Cloudflare Web Analytics | 未実装 |

GA4 タグは `src/layouts/BaseLayout.astro` に直書き。全ページに適用される。

#### CTAクリック計測（GA4）

data-cta 属性を持つ要素（リンクと、/reserve/ の金額のボタン）のクリックで、GA4にイベントを送る。
- data-cta="reserve" で、リンク先が予約ページ（`/reserve/`）のもの（入口）：reserve_entry_click
- data-cta="reserve" で、それ以外（proX へ出るもの）：reserve_cta_click
- それ以外の data-cta：internal_cta_click

送信項目：
- cta：data-cta の値
- place：押された場所。data-cta-place の値（menu / footer / calendar / sticky / guide-main / content。予約ページの中は reserve-table / reserve-page / reserve-error）。無い場合は content
- field：data-cta-field の値（light / deep）。行き先がどちらかに限られるリンクだけに付く。無い場合は空
- target：data-cta-target の値。無い場合はリンク先（href）
- page_path：押されたページのパス

予約ページ（/reserve/）：金額を押した＝cta `reserve-price`・place `reserve-table`（internal_cta_click）、予約手続きへ進んだ＝cta `reserve`・place `reserve-page`（reserve_cta_click）。target は App のプランと部屋の番号（`54/1103` の形）だけで、日付・人数・相談の文は送らない。読めないときの予約先のリンクは place `reserve-error`。reserve_cta_click は proX へ出たときだけで、入口を予約ページに集める前（各ページから proX へ直に出ていた頃）と同じ意味。JavaScript が無いときの予約先は数えられない。トップの表のマスの target には日付を入れない（`/reserve/`・`/reserve/?plan=56`）。

GA4側では cta・place・field・target をカスタムディメンションに登録済み。reserve_cta_click と、ProXの予約完了画面（/oiranomori/completed/）の表示から作った booking_complete をキーイベントにしている。

### 環境変数一覧

| 変数名 | 用途 | 使用箇所 |
|---|---|---|
| `MICROCMS_SERVICE_DOMAIN` | microCMS サービスドメイン | `src/lib/microcms.ts` |
| `MICROCMS_API_KEY` | microCMS API キー | `src/lib/microcms.ts` |
| `PUBLIC_GMAPS_API_KEY` | Google Maps API キー | `src/pages/map/index.astro`、`astro.config.mjs`（`__GMAPS_API_KEY__` として define） |
| `PUBLIC_GMAPS_MAP_ID` | Google Maps マップ ID（Advanced Markers 用） | `src/pages/map/index.astro` |

`.env` は Git 管理外。

---

## 3. レイアウト構成

### レイアウト階層

```
BaseLayout
├── PageLayout       （コンテンツページ用）
├── LpLayout         （LP・全幅レイアウト用）
└── FavoritesLayout  （おいらの愛用品 /favorites/ 以下用）
```

### BaseLayout（`src/layouts/BaseLayout.astro`）

全レイアウトの基底。`<html>` から `<body>` 全体を管理する。

**Props**

| Prop | 型 | デフォルト値 | 用途 |
|---|---|---|---|
| `title` | string | `"おいらの森"` | `<title>` および OGP |
| `description` | string | （キャンプ場説明文） | `meta description` および OGP |
| `noindex` | boolean | `false` | `true` のとき `noindex,nofollow` を付与 |
| `ogImage` | string | `"https://oiranomori.jp/images/lp/hero.jpg"` | OG 画像 URL |
| `lastUpdated` | string | undefined | Footer に最終更新日として渡す |

**組み込み機能**

- Google Fonts（Noto Serif JP: 400/500/600）の読み込み
- OGP タグ一式（og:type, og:title, og:description, og:image, og:site_name, og:locale）
- Twitter Card（`summary_large_image`、`@twitter:site` = `@oiranomori`）
- canonical リンク（`Astro.url.href` を自己参照）
- BreadcrumbList JSON-LD の自動生成（パス階層から動的生成、トップページは生成しない）
- GA4 タグ（gtag.js）
- `<slot name="head" />` — ページ固有の JSON-LD 等を受け付けるスロット

### PageLayout（`src/layouts/PageLayout.astro`）

一般コンテンツページ用。BaseLayout をラップし、以下を追加する。

- Header、FloatingNav、ReserveCTA を自動インクルード
- メインコンテナ: `mx-auto max-w-6xl px-4 pb-10 pt-[calc(var(--header-offset)+1.25rem)]`
- オプション `heading` prop を渡すと `<h1>` を自動生成
- オプション `bleed` prop：本文の中で全幅の写真（`.full-bleed`）を使うページは必ず渡す（`/seasons/`・`/sites/`・`/deep-guide/`）。`<main>` の外側に画面の幅を測る枠（`.bleed-frame`）が付き、768px 以上で写真が、スクロールバーを除いた画面の左右の端にちょうど届く

### LpLayout（`src/layouts/LpLayout.astro`）

LP・全幅レイアウト用。BaseLayout をラップし、以下を追加する。

- Header、FloatingNav、ReserveCTA を自動インクルード
- メインコンテナ: `pt-[var(--header-offset)]`（左右・下のパディングなし）

### FavoritesLayout（`src/layouts/FavoritesLayout.astro`）

おいらの愛用品（`/favorites/` とその下の1品・話のページ・§4）用。BaseLayout をラップし、以下を追加する。

- Header、FloatingNav を自動インクルード。画面下に固定の「予約する」（ReserveCTA）は出さない（読み物のページ。`/forest-day/` と同じ扱い）
- メインコンテナは PageLayout と同じ
- 本文の下に「このページはアフィリエイトプログラムを利用しています。」を置く

### 共通コンポーネント一覧（`src/components/`）

| ファイル | 役割 |
|---|---|
| `Header.astro` | スティッキーヘッダー。ロゴ、ライト/ディープ切替（PC はロゴと同じ段の中央、スマホはその下の段に横幅いっぱい）、天気・気温の表示（OirasApp の `current.php`・§12.1 #2）、ハンバーガーメニュー呼び出し。スクロールダウンで自動非表示。切替の名前には一言を添える（ライトフォレスト「林間キャンプ場」・ディープフォレスト「大人だけの野営地」。文言は `src/config/nav.ts` の `topSwitch`）。一言は名前より小さい字で、リンクの中に入れる。PC は名前と同じ行に並べ、ヘッダーの高さを変えない（1024px 未満は入りきらないので画面からは隠し、読み上げには残す）。スマホは名前の下の2行目に出し、その分だけヘッダーが高くなるので `--header-height`（`src/styles/global.css`）を合わせる。読み上げでは「ライトフォレスト 林間キャンプ場」のように続けて読まれる。切替でどちらの森を選んだ状態にするかは、`src/config/nav.ts` のページの一覧で決める：ライトの一覧（`LIGHT_PAGE_PATHS`：`/`・`/stay-light/`・`/light-guide/`・`/lightforest-map/`・`/seasons/`・`/sites/` と `/sites/` 配下の客層ページ）では「ライトフォレスト」、ディープの一覧（`DEEP_PAGE_PATHS`：`/deep/`・`/deep-guide/`・`/stay-deep/`）では「ディープフォレスト」。片方の森だけのページはその森を選んだ状態にし、両方の森に共通のページ（`/forest-day/`・`/firewood/`・`/residents/`・`/faq/`・`/reservation-guide/` など）はどちらの一覧にも入れず、どちらも選ばない（§14.1 の「今どちらの森を見ているか」）。 |
| `HamburgerMenu.astro` | 右スライドアウトのサイドメニュー。5グループのナビゲーション（項目は `src/config/nav.ts` の `siteNav`。`menu: false` の項目はフッターだけに出す）。オーバーレイクリック・ESC キーで閉じる。 |
| `FloatingNav.astro` | 右端の縦タブ。5つの決まったタブ（ライト `/`・L利用案内 `/light-guide/`・ディープ `/deep/`・D利用案内 `/deep-guide/`・天気 `/now/`）で、今いるページのタブを選んだ状態にする。768px 以上では、画面の右端の上下の真ん中にいつも出す。767px 以下では、ヘッダーの下から画面下の「予約する」の上までの間の上下の真ん中に置き（入りきらない低い画面では、ヘッダーの下に付けて下へはみ出させる）、スクロールに合わせて出し入れする：ページを開いたときは出ている。下へ 40px 動かすと右へ滑って消え、上へ 40px 動かすとページの途中でも出る。ページの先頭と最後で引っぱったときの戻り（iPhone のバウンド）は数えない。消えている間は押せず、キーボードでも選べない（キーボードで縦タブに移ったときは出す）。「動きを減らす」設定の端末では、滑らせずにそのまま出し入れする。メニューを開いている間は切り替えない。767px 以下では本文の右の余白を広げないので、出ている間は本文に重なる。動きは `src/lib/floatingReveal.ts`、置き方と滑らせ方は `src/styles/global.css`。 |
| `ReserveCTA.astro` | 画面下部固定の予約 CTA ボタン。予約ページ（`/reserve/`。ディープのページでは `/reserve/?tab=deep`）へリンク。`/reserve/` には出さない。このボタンがあるページは、フッターの最後の行がボタンに隠れないよう、フッターの下に余白を足す（`src/styles/global.css`）。767px 以下では、縦タブ（`FloatingNav.astro`）と一緒にスクロールに合わせて出し入れし、下へ滑って消える（決まりは `FloatingNav.astro` の行と同じ）。768px 以上ではいつも出す。 |
| `OshiraseList.astro` | microCMS から取得したお知らせを表示。ホームでは最新3件。日付・カテゴリバッジ・タイトル・サブタイトルを表示。 |
| `SeasonSlider.astro` | 4枚の森の四季画像カルーセル。6秒間隔で自動回転。前後ボタンとプログレスバーあり。各スライドから `/seasons/` の該当の季節（`#spring`・`#summer`・`#autumn`・`#winter`）へリンクする。写真と下の進み具合の線は全幅。768px 以上では、見出しと季節のキャプションの左端を、トップのほかの段の本文（§4.1 の枠の左端＋2.5rem）にそろえる。字は文字の影で読めるようにし、写真を全幅の帯で暗くしない（全幅の重ねは、どの幅でも下側の薄いものだけ）。 |
| `Footer.astro` | 5グループのナビゲーション（`siteNav` の全項目。PC は1行に横並び、スマホは2列） + SNS リンク + コピーライト。`lastUpdated` prop を受け取り表示。 |
| `LiveCam.astro` | ライブカメラの枠（`#livecam`）。`/camera/` の今日のタブで使う。`/now/` はこの部品を使わず、同じ id の枠を自分で置いて `src/lib/livecam.ts` の動きをそのまま使う（§12.3）。動きは `src/lib/livecam.ts`（読み込みは使う側のページが呼ぶ）。見出しと外側の class だけ props で変えられる。1ページに1つ（§12.3）。 |

### フッターナビゲーション構成（5グループ）

キャンプのページは §14.2 のページの役割で「キャンプ場を選ぶ」（選ぶページ）と「泊まる前に読む」（利用案内）に分ける。メニューも同じ構成。

| グループ | 主な項目 |
|---|---|
| 予約・会員 | 予約する（`/reserve/`。メニューとフッターで同じ言葉）、予約ガイド、ご予約確認（外部）、会員ページ（App・同じタブ）、滞在中の方のポータル（`/s/portal`）、ポータルページの使い方（`/portal-guide/`）、キャンセルポリシー |
| キャンプ場を選ぶ | ライトのサイト・区画を選ぶ、ライトフォレストで過ごす一泊、ディープフォレストで過ごす一泊、場内マップ（ライト）、おいらの森の四季、おいらの薪 |
| 泊まる前に読む | ライトフォレスト 利用案内、ディープフォレスト 利用案内、レンタル、売店、年間パスポート・回数券、よくある質問（FAQ） |
| おいらの森 | アクセス、周辺案内、天気・気温、今日のおいらの森、お知らせ、お問い合わせ |
| おいらと森と | 森の住人、オイラーズ、何もしない贅沢（/forest-day/）、おいらの愛用品（/favorites/）、The 森 Chronicles（外部: note.com）、メディア・ロケ地、運営会社・関連組織、利用規約、プライバシーポリシー |

---

## 4. ページ一覧

### トップ

| URL | レイアウト | 内容 |
|---|---|---|
| `/` | LpLayout | メインLP。下記 §4.1 参照。 |

#### 4.1 トップ LP セクション構成（`src/pages/index.astro`）

ライトフォレストのトップ（§14.1）。「この森に泊まりたいか」と「どのサイトで、いくらか」に答える順に並べる。ディープを紹介する段は置かない。書き方は §14.3（選ぶページに例外・禁止事項・細かい価格を書かない）。暗い写真の上に白い字を載せるのは、最初の写真のほかは 2・3・4 の段だけ。夜の写真は 4 の段だけ。

枠の最大幅は、最初の写真（1 の段）のほかは 1152px で、画面の幅 1600px 以上では 1280px に広げる（中の文章の幅は変えない。トップだけの決まりで、ほかのページの枠は変えない）。

| No. | セクション | id / eyebrow | 概要 |
|---|---|---|---|
| 1 | 最初の写真 | `id="top"` | キャッチ・本文・森の住人（`/residents/`）へのリンク。Scroll は 2 の段へ |
| 2 | ライトの森の様子 | `id="light-forest"` / eyebrow: `LIGHT FOREST` | 林間の写真に白い字。整えすぎない森、夏の木陰と冬の風よけ、ハンモック。`/forest-day/` へリンク |
| 3 | 四季 | SeasonSlider コンポーネント（`id="season"`） | 4枚のスライド。各スライドから `/seasons/` の該当の季節へ。下の帯から `/seasons/` へ |
| 4 | ライトの一泊 | `id="bonfire"` / eyebrow: `A NIGHT IN THE LIGHT FOREST` | 焚き火の夜の写真に白い字。`/stay-light/` へ案内する |
| 5 | サイトを選ぶ | `id="sites"` / eyebrow: `SITES` | 人数・過ごし方から `/sites/` と客層の5ページ（solo・duo・family・group・dogrun）へ。写真は付けない。料金は「人数の料金とサイトの料金の合計」の1行と `/reservation-guide/#price` へのリンクだけで、金額は書かない |
| 6 | プラン一覧 | `id="plans"` / eyebrow: `PLAN` | プランごとのカード（予約ページを、そのプランを選んだ状態で開く。§9）。プラン名・価格・単位は写真に重ねず、写真の下の明るい地に書く。価格は `src/data/planPrices.ts`。チェックイン・チェックアウトの時刻は一覧の上に一度だけ書く。768px 以上は3列で、プラン名の途中の改行（スマホの2列用）を効かせず、同じ段のカードの料金と「予約する」の高さをそろえる。野営っぽくキャンプの写真は仮（もとの写真が夜のため、`/sites/` の昼の写真を使っている） |
| 7 | 混み具合カレンダー | CongestionMatrix コンポーネント | congestion.php（§12.1 #9）を表示されたときに読み、今日から60日を表にする。行は「ライトフォレスト」、その下にサイト区分ごとの行、「ドッグラン」の順。ライトフォレストと区分の行は、App の label をそのまま記号と色にする（○ゆったり過ごせる・◇ほどよくにぎわう・△にぎわっている・×満・休 休み。段の判定は HP でしない。対応は §12.1 #9）。区分の行は低い行に小さな記号で控えめに出し、残数の数字は出さない。ドッグランは ○空き・×満・休 休み。凡例は ○◇△×休 の順に上の言葉。マウスを乗せたときの文と読み上げは「<行の名前> <月/日>：<言葉>」の形で、残数と App の label（混雑・混雑気味など）は出さない。区分の名前・並び・数は App の応答のまま出し、HP に書かない。応答に無いエリアの行は出さない（`light` が無ければドッグランだけ・`types` が無ければライトフォレストの行だけ）。「ライトフォレスト」と「ドッグラン」の行のマスは、その日を先頭にした予約ページへのリンク（ドッグランはそのプラン。休みとデータの無い日は押せない）。サイト区分のマスは、どのプランの部屋かを応答が持たないので押せない。読めないときと表の下から予約ページへ案内 |
| 8 | おいらの森の、ここがいい | `id="good-to-know"` / eyebrow: `OIRA NO MORI` | 写真を使わない帯。おいらの森のよいところを、1項目1行とリンクで伝える（管理人が家族で隣に住む・女性のソロキャンプ歓迎／アーリーチェックイン無料・朝9時から／水洗トイレ／通年営業・冬キャンプ・年越しキャンプ／林業家おいらの薪・生ビールの量り売り／温泉とスーパーまで車で10分ほど／クマの生息域から離れた里山）。例外・細かい条件はリンク先（§14.4 の正本ページ）にだけ書く |
| 9 | 今日のおいらの森・天気・お知らせ | `id="forest-daily-widget"`・`id="forest-now"`・`id="news"` | 最後に置く。今日のおいらの森は最新1件と一覧へのリンク（取得できないときは段ごと隠す）。天気は `/now/` へ案内。お知らせは OshiraseList コンポーネント（最新3件） |

### ライトフォレスト系

| URL | レイアウト | 内容 |
|---|---|---|
| `/light-guide/` | PageLayout | ライトフォレスト 利用案内 |
| `/lightforest-map/` | BaseLayout 直接使用 | 場内マップ（ライト）。材料は OirasApp の「場内マップの公開の版」をビルドのときに読んで HTML に書く（§12.1 #14・読めなければビルドを止める・ブラウザでは App を読まない）。地図の上に短い案内（「番号を押すと、その区画の情報が見られます。」・PC は「クリックすると」。2行目に前からの「予約ではサイズを選びます。区画は、当日着いた順に選べます。」〔/sites/ と同じ文・2026-12-07 ナオ＝外さずに並べて残す〕）と凡例（区画の丸の色＝区分ごと・施設の印）を常に出す。区画の印は区分ごとの色の丸に番号、押すと枠（名前・写真〔あれば〕・区分・区分の文・区画の一言・広さ・有効面積・目安の人数・駐車・カーサイドタープ・ペグ・水はけ・人気度、値の無い項目は出さない）。施設の枠は名前・写真（あれば）・説明（あれば）。地図の下に区画の一覧を本文として出す：区分ごとの短い説明、区分と「車の横付けができる」（区分の A）の絞り込み、表（番号・区分・広さ・目安の人数・駐車・カーサイドタープ・ペグ・水はけ・人気度、見出しで並べ替え、スマホは番号の列を固定して横にずらす）。行を押すと区分の文と区画の一言が開く（閉じていても HTML に文字として入れ、`hidden` 属性は使わない＝AIおいらの本文の取り出しが `hidden` を捨てるため）。区画ごとに `#site-<番号>` の印があり、その URL で開くと表のその区画へ移って行を開く（proX の部屋からのリンク先）。料金と内向きのメモ（notes）は出さない。背景はジオリファした絵の地図のタイル（`public/lightmap/`）と地理院タイル |
| `/seasons/` | PageLayout | おいらの森の四季。ライトフォレストの春夏秋冬を「春の森」`#spring`・「夏の森」`#summer`・「秋の森」`#autumn`・「冬の森」`#winter` の順に並べ、泊まりたい季節を選べるようにする（ディープフォレストの内容は書かない）。各セクションは大きな写真1枚で始まり、その下に写真と短い文章のカードが並ぶ（枚数は季節ごとに違う）。虫・生き物の時期の正本（§14.4）。行事（お花見会・筍掘り・年越しのキャンプファイヤー）は「毎年やっている」と書かず、これまでの記録と「人が集まる年に開き、開く年はお知らせで案内する」を組みにして `/news/` へリンクする。禁止事項・例外・細かい価格は書かず、利用案内へリンクする（§14.3）。トップの四季スライダー（SeasonSlider）の各スライドから該当の季節へリンクする |

### ディープフォレスト系

| URL | レイアウト | 内容 |
|---|---|---|
| `/deep/` | LpLayout | ディープフォレスト LP。写真の上の大きな見出しは文節で折り返す。1280px 以上では「樹齢80年以上のスギ・ヒノキが創り出す、」／「圧倒的な静寂と闇。」を2行、「深い森へ、踏み込む準備はできたか。」を1行で見せる（締めの見出しは、768px 以上で1行に入らない幅では「深い森へ、」の後で折る） |
| `/deep-guide/` | PageLayout | ディープフォレスト 利用案内 |

### 施設・サービス系

| URL | レイアウト | 内容 |
|---|---|---|
| `/map/` | BaseLayout（直接使用） | 周辺案内（Google Maps Advanced Markers + spots.json） |
| `/firewood/` | LpLayout | こだわりの薪販売。薪の品の名前・値段・単位は、ビルドのときに App の商品マスタの版（`shop_items.php`・§12.1 #15・/shop/ と同じ1回の読み取り）から入れる（`src/lib/firewood.ts`。ページに品名や金額を書かない）。薪の種類の札は、版の薪の品（`firewood` true）のうち単位が「袋」の品だけ：品名＝版の `name`（袋の色と重さは品名に入る）、値段＝「¥{price} / 1袋」。手で書くのは item_id ごとの札の上の小さな行（長さ。小割り針葉樹〔73〕は「透明袋」）・★の4項目・説明の文で、並びも手書きの表の順。手書きの表に無い袋の品は名前と値段だけの札にする。袋でない品（今は 75 プレミア薪・77 スウェーデントーチ製作費）と、版に無い手書きの品は札を出さず、ビルドのログ（`[firewood]`）に出す。「薪の買い方」の 01 セルフ量り売りの値段は 64・65 の2行（版の `name` と「¥{price} / kg」・端数の文は手書き）、03 樹種別ネット売りの「¥◯ 〜」は版にある 66〜72 の袋の品の一番安い値段（73 小割り針葉樹は入れない）。どちらもある品だけで出し、01 または 03 の値段が1つも無ければビルドを止める。64〜73 が版にあって値段が空か 0、または単位が 64・65＝kg／66〜73＝袋 と違うときもビルドを止める。FAQ のスウェーデントーチの「薪代＋¥◯」は 77 の値段（版に無い・値段が無いときは括弧ごと出さない）。JSON-LD（`ItemList`）は樹種の名前だけで値段を持たない（2026-12-17 ナオ決定） |
| `/rental/` | PageLayout | レンタル品一覧。品の名前・値段・説明は、ビルドのときに App の商品マスタの版のレンタル品（`rental_items.php`・§12.1 #16。売店と同じ版）から入れて HTML に書く（`src/lib/rentalItems.ts`。ページに品名や金額を書かない・ブラウザでは読まない）。読めなければビルドを止める。品は版の `groups` を見出しに（文字は版のまま・絵文字や手の対応表を持たない）、その中を `position` の順に並べ、1品ごとに名前・値段・説明（あれば名前の下に小さく・改行を保つ）。値段は `charge` で書き分ける（`per_night`＝「¥2,700 / 1泊」・`per_stay`＝「¥500 / 1回の滞在」）。値段の無い品（価格指定）は App のポータルと同じく出さず、ビルドのログ（`[rental]`）に出す。`rental_furniture.jpg` は「レンタルアイテム」の見出しの下、`rental_winter.jpg` は見出し「薪ストーブ」の下（版にその見出しが無ければ出さない）。JSON-LD（`ItemList`）は出す品の名前だけで値段を持たない。お申し込みはポータル（［レンタルを申し込む］・「ポータルページ」は `/portal-guide/` へのリンク）、ディープフォレストではポータルからのお申し込みとテントのレンタルは無い。返却は使う最後の夜の翌朝11:00まで（日帰りは17:00まで）にライトフォレストの受付へ（2026-12-19 ナオ） |
| `/shop/` | PageLayout | 売店案内。品の名前・値段・単位はビルドのときに App の商品マスタの版（`shop_items.php`・§12.1 #15）から入れて HTML に書く（ブラウザでは読まない）。読めなければビルドを止める。品は版の `categories` を見出しに `position` の順で並べ、薪（`firewood`）は値段を出さず `/firewood/` へリンク、値段の無い品は「時価」。量り売り（`#bulk`）は単位が g・kg・ml・L で薪でない品。`selfreg` が true の品（セルフレジで買える品）は、品名の後ろに小さな緑の文字で「セルフレジ」と出す（薪の行はリンクの後ろ・枠と背景なし・色は `--light-accent-hover`＝白地で 4.5:1 以上。2026-12-18 ナオ）。`/portal-guide/#selfreg` から、セルフレジで買える品はこの印で案内する |
| `/passport/` | PageLayout | 年間パスポート・回数券 |

### 案内・サポート系

| URL | レイアウト | 内容 |
|---|---|---|
| `/access/` | LpLayout | アクセス |
| `/faq/` | PageLayout | よくある質問（「団体・撮影・貸し切りは可能ですか？」は、撮影・ロケを `/media/#location`、団体貸し切りを `/sites/group/#charter` へ案内） |
| `/reservation-guide/` | PageLayout | 予約ガイド |
| `/reserve/` | BaseLayout（直接使用） | 予約ページ（空き状況・料金・予約）。§4.2。予約を始めるリンクは、すべてここへ向ける（§9）。サイトマップに載せる |
| `/policy/` | PageLayout | ご利用のルール（利用規約・プライバシーポリシー・キャンセルポリシー・特定商取引法に基づく表示） |
| `/contact/` | BaseLayout（直接使用） | お問い合わせフォーム |
| `/contact/thanks/` | BaseLayout（直接使用） | お問い合わせ完了（noindex） |

#### 4.2 予約ページ（`/reserve/`）

日程・人数・泊数・お持ちのテント（任意）から、部屋 × 開始日7日ぶんの税込合計と空きを表で出し、金額を押すと確認の枠を1回出してから、条件の入った予約画面を同じタブで開く。骨組みは `src/pages/reserve/index.astro`、見た目は `src/styles/global.css` の `ui-` の部品（使い方は tone_guide §12。ページの中には書かない）、画面の動きは `src/lib/reservePage.ts`、条件・日付・口の呼び出しは `src/lib/reserve.ts`。

- プランと部屋の名前・説明・写真・上限・金額・空き・テントの判定は、App の口（§12.1 #18〜#20）の値だけを使い、HP に書かない。リポの写真を使うのは最初の写真（タブごと）だけ
- 最初の HTML に焼き込むもの（検索エンジンに中身を見せるため。2026-12-28 ナオ決定）：ビルドのときに口（§12.1 #18）から読み（`src/lib/reservePlans.ts`）、①条件の欄の初期値 ②ライトの最初のプランの、金額が空欄の表（部屋の名前と1枚目の小さい写真。画面と同じ `src/lib/reservePage.ts` の関数で作る）③全プランの名前と短い説明（`lead`）、全部屋（同じ部屋は1回だけ）の名前・長い名前・説明（`hidden` の中の文。画面には出さない。選ぶ枠と部屋の枠に出る文と同じもの）を入れる。検索向けだけの文は足さない
- 焼き込まないもの：日付・金額・空きの状態（1日のうちに変わるため）と、③の写真。表の日付の頭は、開いたときにスクリプトが入れる
- 開いた後は、焼き込んだ値を使わず、口から読んだ値で描き直す。焼き込んだ表の部屋のボタンは、描き直すまで押せない。初期と違う条件で開いたとき（引数・戻る・読み直し）は、本文が描かれる前に `<html>` に `data-rsv-other` を付けて、焼き込んだ欄と表（`data-rsv-first`）を隠し、「空き状況と料金を読み込んでいます…」を出す（別のプランの表を一瞬も見せない）。最初のプランの読み込みに失敗したときも、同じ印で欄を「…」に戻す
- 固定の「予約する」（ReserveCTA）と縦タブ（FloatingNav）は出さない（条件の入らない予約先と並ぶ・スマホで右端の金額に重なる）
- タブはライトフォレスト・ディープフォレスト・日帰り。プランが1つのタブではプランの選択を出さず、代わりに口の説明（`lead`）を欄の下に出す。選べるタブでは、説明は選ぶ枠に並べる。欄に出すプランの名前は口の `short_name`、null なら口の名前から【】と「｜」より後ろを除いた短い形（残りがタブの名前と同じか空なら【】の中）で、全部の名前は選ぶ枠と確認の枠に出す。初期はライトの最初のプラン・大人2名・1泊・今日から（日本時間の12時からは明日から）
- 人数は5区分。子どもは区分ごとに、選んでいるプランの部屋の `children[].max` のうち、いちばん大きい数まで選べる。どの部屋でも 0 の区分（ディープの子どもなど）は、行ごと出さない（タブでは分けず、口の値で決める）。そのプランへ移るときに子どもがいる・大人が上限を超えていれば、人数が変わることを枠で確かめる。ほかのプランの間では人数を変えず、超えた部屋は口の理由を表に出す
- 泊数は1〜7泊。日帰りは選ばせない
- 押せるマスは、空きあり・残りわずか・空きが分からない（unknown）だけ。テントが広さ不足の行は、空いている日も印と金額を出さず「広さ不足」の言葉だけを出し、押せない（満室などの日はその理由を出す）。空きの数は出さない
- 祝日と振替休日（口の `is_holiday` が true の日）の列は、日曜と同じ色にする（土曜と重なる日も）。null と false は曜日だけで決める。表の頭は「1/11(月・祝)」、確認の枠の日付とマスの読み上げは「1月11日（月・祝）」。確認の枠に、表の7日より後のまだ読んでいない日が出るときは、枠を開いたときに次の7日を口に聞き、日付の字だけを書き足す（読めなければ曜日だけ）。日付を選ぶカレンダーは土日の色だけ
- 引数の `tent` でテントの名前が分からないときは、口から名前を読んで、欄と相談の文に出す。無い番号・隠したテント（404 `tent_not_found`）は指定を外し、表は指定なしで出す。通信の失敗のときは「選んだテント」と出し、次に表を読むときにもう一度読む
- 確認の枠の進むボタンのすぐ上に「この時点では、まだ予約は確定していません。」と書く（表の下の案内文には書かない）
- 開くときの条件を URL の引数で受ける：`tab`（light・deep・daytrip。そのタブの最初のプラン。`plan` があれば `plan` が先）・`plan`・`from`・`nights`・`adults`・`high_school`・`junior_high`・`elementary`・`preschool`・`tent`（テントの番号）か `style`（設営スタイル）。口の引数と同じ名前で、ほかのページから条件付きで開ける。おかしな値はその項目だけ初期値になる
- 開いた後は URL を書き換えない（書き換えると GA4 の閲覧数が増えるため）。選んでいる条件・タブ・表の位置・テントの名前は sessionStorage に、履歴の1件ごとに分けて覚える（同じタブの間だけ）。使うのは、戻る・進む・読み直しで開いたときだけで、リンクから新しく開いたときは URL の引数を読む
- 表のすぐ下に「予約の流れ・変更・キャンセルは予約ガイドへ」（`/reservation-guide/`）。予約ガイドの予約を始めるボタンも `/reserve/` へ向ける
- 追加の車・レンタル・薪などのオプションは、このページでは選ばせない（予約番号と結び付かないため）。確認の枠に、予約手続きの中で選べることを書く
- 読めないときは、金額と印を出さずに、読み直すボタンと proX の予約先（選んでいるタブに合わせる）へのリンクを出す

### コンテンツ・関係者系

| URL | レイアウト | 内容 |
|---|---|---|
| `/about/` | PageLayout | 運営会社・関連組織 |
| `/residents/` | BaseLayout（直接使用） | 森の住人（おいら・おかみの紹介） |
| `/oiras/` | LpLayout | OIRAS（ボランティア・活動参加者向け） |
| `/now/` | BaseLayout（直接使用） | 那須烏山市・おいらの森の天気。上から：①写真と今の天気（場面ごとの写真・受付の気温・東京との差・風・今日／今夜・あす・あさって）②注意報・警報の帯（台風の1行を含む）③おいらの天気解説 ④今日のおいらの森（場内カメラ `#livecam`・最新の記事・`/camera/` へのリンク）⑤週間天気予報（あすから7日・週間天気解説・近い土曜の空きを見るボタン）⑥もっと詳しい天気（開け閉めする5項目）⑦お楽しみ ⑧おすすめのプラン ⑨ディープフォレストへ ⑩出典。場面と書き方は §12.5 |
| `/camera/` | BaseLayout（直接使用） | 場内カメラの記録。場内カメラの写真とタイムラプスを6つのタブで見せる（§12.4） |
| `/media/` | PageLayout | メディア掲載・ロケ地。ロケ地・撮影利用（撮れる景色 `#location`・受け入れ条件・設備・アクセス・撮影までの流れ・問い合わせ時に伝える項目）とメディア掲載実績。団体貸し切りの案内は `/sites/group/#charter` へ移設 |
| `/forest-day/` | BaseLayout（直接使用） | 何もしない贅沢を森の中で。日帰りで森で過ごす時間を伝える読み物。料金と予約導線は最後の節「森へ行ってみる」だけに置き、画面下に固定の「予約する」（ReserveCTA）を出さないため PageLayout を使わず Header・FloatingNav を直接組む |
| `/favorites/` | FavoritesLayout | おいらの愛用品の入口。英字の小見出し `OIRA'S FAVORITES`・題「おいらの愛用品」・ひと言、紹介文（ナオの原稿・一字も変えない・空行＝段落・改行＝`<br>`・「道具を探しに来た人が…」の3行は薄い背景の枠）、「おいらの話」（話のページのカード：原稿の中の最初の `[写真N]` の写真〔小さい写し・無ければ出さない〕・題・前置き・含まれる品の分野と品数・「話を読む」。話が増えるとカードが増える）、「愛用品の一覧」（分野ごと。分野の並びは版の `fields` の順・品の無い分野は出さない。カードは顔の写真〔`photo_ids` の1つ目の小さい写し・無ければ出さない〕・品名・メーカー〔空なら出さない〕・紹介文の最初の行〔写真の行は飛ばす・2行で切る〕で、1品のページへ） |
| `/favorites/[favorite_id]/` | FavoritesLayout | 1品（版の品ごとに自動で出す）。分野・状態（使用中／引退）、品名、メーカー・型番（空なら出さない）、顔の写真（大きく1枚・先に読む・無ければ出さない）、紹介文（`[写真N]` の行の位置に写真）、公開した記録（日付と文・あれば。文の `[写真N]` の行の位置に写真）、「ほかの写真」（顔にも紹介文と公開した記録の文の中にも使っていない品の写真を小さい写しで並べ、押すと大きく見る・無ければ見出しごと出さない）、購入先のボタン、この品が出てくる話へのリンク、入口へのリンク |
| `/favorites/[英字の名前]/` | FavoritesLayout | おいらの話（今は `/favorites/brushcutter/` の1本）。原稿は `src/data/favorite-stories/<英字の名前>.ts`（ファイルを置くとページと入口のカードが増える）。原稿は品を `favorite_id` で呼び、品名・メーカー・型番・紹介文・購入先のボタンを版から差し込む。原稿の文（前置き・品の節の前置き・文と写真だけの `text` のブロック）には `[写真N]` の行を書け、その位置に写真と説明を出す（品に結びついていない写真も呼べる）。品の欄は品名の左に顔の写真の小さい写しを添え、品の紹介文の中の写真も出す（「ほかの写真」は出さない）。版に無い品の番号・写真の番号を呼んだらビルドを止める。表はスマホ幅では横にスクロールする箱に入れる。最後に入口へのリンク |

おいらの愛用品（`/favorites/` 以下）に共通の決まり：

- 材料は OirasApp の「HP に出す版」（`https://oiranomori.com/app/favorites/api/hp_items.php?format=2`・写真入りの format 2・正本は OirasApp 側 `docs/favorites/favorites_spec.md` §8・§9）。ビルドのときだけ読み（`src/lib/favorites.ts`・1回のビルドで1回・回線や App の一時的な失敗のときは3回まで読む）、ブラウザでは読まない。版が読めない（404 `no_snapshot`・503・500・回線）、format が 2 でない、形が外れた（`photo_count` と `photos` の数が違う・品の `photo_ids` の写真が `photos` に無いか別の品のもの・紹介文や記録の文の `[写真N]` が `photos` に無い など）ときはビルドを止める。手元の試験のときだけ、環境変数 `FAVORITES_API_URL` で読む先を替えられる（Cloudflare Pages には設定しない）。App で版を切り出すと、App がビルドを起こす。
- 購入先のボタンは「<店の名前>で見る」（新しいタブ・`rel="sponsored"`）。Amazon で商品番号があれば `https://www.amazon.co.jp/dp/<商品番号>`、それ以外は `url`。Amazon 以外の店は `url` だけを使い、行き先が決まらない購入先はボタンを出さずにビルドの記録に警告を残す（2026-12-08 ナオ決定）。アフィリエイトの ID はまだ付けない。
- 紹介文と記録の文は改行を保つ（空行＝段落・改行＝`<br>`）。
- 写真の行：紹介文・記録の文（App の版は 2026-12-19 から format 2 の記録の文に写真の行を残す・2026-12-19 ナオ決定）・話の原稿の文で、`[写真12]` だけの1行（前後の空白は可・半角の角かっこと半角の数字だけ・App の決まりと同じ）。行の途中・全角の書き方は文のまま。写真の行は段落を分け、その位置に写真（`<figure>`）と説明（`caption`・写真の下に小さく）を出す。入口のカードの文と meta description では写真の行を飛ばす。
- 写真は版の `url`（見る写し・長辺 1600）と `thumb_url`（小さい写し）をそのまま使う（R2・media.oiranomori.jp）。切り抜かない（写真の比率のまま）。顔と文の中の写真は本文の列の幅いっぱいまで・高さは画面の 8 割まで・左に寄せる。入口のカードはカードの幅。「ほかの写真」は高さをそろえて横に並べ（390px で 96px・768px 以上で 144px）、話の品の欄の顔は幅 64px（768px 以上で 80px）。
- alt は説明、空なら結びつけた品の名前、品に結びついていなければ空。どの写真も `width`・`height` を付ける（読み込みでずれない）。入口のカードと「ほかの写真」と話の品の欄の顔は小さい写し・遅延読み込み。
- 大きく見る（「ほかの写真」）：小さい写しは見る写しへのリンク（名前は「写真を大きく見る（N枚目）：説明」）。JavaScript が動けば `<dialog>` で見る写しと説明を出す（Esc・「閉じる」・写真の外を押すと閉じ、押した写真に戻る）。外のライブラリは使わない。
- 写真の無い品・写真の行の無いページは、写真の無いときの見た目のまま（空の枠や仮置きは出さない）。

### お知らせ系

| URL | レイアウト | 内容 |
|---|---|---|
| `/news/` | BaseLayout（直接使用） | お知らせ一覧（10件/ページ） |
| `/news/[id]/` | BaseLayout（直接使用） | お知らせ詳細 |
| `/news/page/[page]/` | BaseLayout（直接使用） | お知らせ一覧（2ページ目以降） |

---

## 5. データ構造

### spots.json（`src/data/spots.json`）

周辺案内（`/map/`）で使用するスポットデータ。座標系は WGS84。`/map/` が使うのは `home` と周辺のカテゴリ（`food`・`bath`・`shopping`・`sightseeing`・`emergency`）だけで、場内のカテゴリ（`light`・`facility_power`）は使っていない（ファイルには残している）。区画（旧 `auto`・`block`・`solo`）は 2026-12-25 に消した。区画の正本は場内マップの公開の版（§12.1 #14・§13.2）で、場内マップ（`/lightforest-map/`）は spots.json を使わない。

**カテゴリ一覧**

| キー | 内容 |
|---|---|
| `home` | おいらの森本体（1件）|
| `light` | 場内施設（受付・トイレ・洗い場等、4件）|
| `facility_power` | コンセント設置場所（4件）|
| `food` | 周辺飲食店（14件）|
| `bath` | 周辺温泉施設（11件）|
| `shopping` | 周辺買い物施設（20件）|
| `sightseeing` | 周辺観光スポット（13件）|
| `emergency` | 救急病院（1件：那須南病院）|

**スポット共通フィールド**

```
name: string
lat: number
lng: number
comment?: string
size?: string       // サイト系のみ
description?: string
```

### microCMS — oshirase エンドポイント

| 項目 | 内容 |
|---|---|
| エンドポイント名 | `oshirase` |
| SDK クライアント | `src/lib/microcms.ts` |
| ライブラリファイル | `src/lib/oshirase.ts` |

**フィールド定義**（TypeScript 型 `Oshirase`）

| フィールド名 | 型 | 必須 | 備考 |
|---|---|---|---|
| `id` | string | ✓ | microCMS 自動付与 |
| `title` | string | ✓ | 記事タイトル |
| `content` | string | ✓ | 本文（詳細取得時のみ使用）|
| `date` | string | ✓ | 公開日（ソートキー）|
| `category` | string | ✓ | カテゴリ |
| `description` | string | — | サマリー（一覧・ホームで使用）|
| `publishedAt` | string | ✓ | microCMS 自動付与 |

**取得パターン**

| 関数 | limit | offset | fields | 用途 |
|---|---|---|---|---|
| `getOshirase(3)` | 3 | 0 | id, title, description, date, category, publishedAt | ホーム最新3件 |
| `getOshirasePage(page, 10)` | 10 | `(page-1)*10` | 同上 | 一覧ページ（10件/ページ）|
| `getOshiraseDetail(id)` | — | — | 全フィールド | 詳細ページ |

ソート順は `-date`（日付降順）。microCMS 未設定時（`MICROCMS_SERVICE_DOMAIN` または `MICROCMS_API_KEY` が未定義）は `microcms` クライアントが `null` となり、各関数はエラーをスローする。

---

## 6. JSON-LD 実装状況

### 全ページ共通（BaseLayout 自動生成）

| スキーマ | 生成条件 |
|---|---|
| `BreadcrumbList` + `ListItem` | URL にパスセグメントが存在するすべてのページ（トップは生成しない）|

### ページ個別実装

| ページ URL | 実装スキーマ |
|---|---|
| `/` | `LocalBusiness`, `Campground`, `PostalAddress`, `GeoCoordinates`, `OpeningHoursSpecification` |
| `/about/` | `Organization`, `PostalAddress` |
| `/access/` | `Place`, `PostalAddress`, `GeoCoordinates` |
| `/camera/` | `WebPage`, `WebSite` |
| `/contact/` | `ContactPage`, `WebSite`, `Organization`, `PostalAddress` |
| `/deep/` | `TouristAttraction`, `Campground` |
| `/deep-guide/` | `WebPage`, `WebSite` |
| `/faq/` | `FAQPage`, `Question`, `Answer` |
| `/favorites/` | `CollectionPage`, `WebSite`, `ItemList`, `ListItem` |
| `/favorites/[favorite_id]/` | `WebPage`, `WebSite`, `Thing`（値段もレビューも無いので `Product` は使わない） |
| `/favorites/[英字の名前]/` | `Article`, `Person`（おいら）, `Organization`, `WebPage`, `WebSite` |
| `/forest-daily/` | `WebPage`, `WebSite` |
| `/forest-day/` | `WebPage`, `WebSite` |
| `/firewood/` | `ItemList`, `ListItem` |
| `/light-guide/` | `WebPage`, `WebSite` |
| `/lightforest-map/` | `TouristAttraction`, `Place`, `GeoCoordinates`, `PostalAddress`, `AdministrativeArea` |
| `/map/` | `TouristAttraction`, `Place`, `GeoCoordinates`, `PostalAddress`, `AdministrativeArea` |
| `/media/` | `WebPage`, `WebSite`, `ItemList`, `ListItem` |
| `/news/[id]/` | `Article`, `Organization`, `WebPage` |
| `/now/` | `WebPage`, `WebSite` |
| `/oiras/` | `Organization`, `Place`, `PostalAddress` |
| `/passport/` | `ItemList`, `ListItem` |
| `/policy/` | `WebPage`, `WebSite` |
| `/rental/` | `ItemList`, `ListItem` |
| `/reservation-guide/` | `WebPage`, `WebSite`, `HowTo`, `HowToStep` |
| `/residents/` | `Person`（おいら）、`Person`（橋本佳子）、`Organization` |
| `/seasons/` | `WebPage`, `WebSite` |
| `/shop/` | `ItemList`, `ListItem` |
| `/sites/` | `WebPage`, `WebSite` |
| `/sites/dogrun/` | `WebPage`, `WebSite` |
| `/sites/duo/` | `WebPage`, `WebSite` |
| `/sites/family/` | `WebPage`, `WebSite` |
| `/sites/group/` | `WebPage`, `WebSite` |
| `/sites/solo/` | `WebPage`, `WebSite` |
| `/stay-deep/` | `WebPage`, `WebSite` |
| `/stay-light/` | `WebPage`, `WebSite` |

個別 JSON-LD を持たないページ：`/news/`（一覧）、`/contact/thanks/`、404。どれも BaseLayout の `BreadcrumbList` だけを持つ。

---

## 7. リダイレクト

`public/_redirects`（Cloudflare Pages フォーマット）で管理。旧 WordPress サイトの URL 群を新サイトへ 301 転送する。

### グループ概要

| グループ | 対象パターン | 転送先 |
|---|---|---|
| 旧トップ・廃ページ | `/home01/`, `/home-1-2/` | `/` |
| 廃ページ | `/testpage/` | 410 |
| /guide/ 系 | `/guide/lightforest-field/` 等 | 各対応ページ |
| /oiranomori/ 系 | チェックアウト・お問い合わせ | `/s/portal`（ポータル）, `/contact/` |
| 旧チェックアウトフォーム | `/checkout/`, `/checkout/thanks/`（末尾スラッシュ有無とも。フォームは撤去） | `/s/portal`（ポータル） |
| /activities/ 系 | oiras, passport, solo-camp 等 | 各対応ページまたは外部 |
| /information/ 系 | surroundings-maps, staff 等 | 各対応ページ |
| /properties/ 系 | 場内施設・旧タクソノミー | `/map/`, `/deep/` 等 |
| /services/ 系 | 体験系 | `/`（/experience/ 未実装のため） |
| /team/ 系 | スタッフ | `/residents/` |
| /event/ 系 | 過去イベント | `/news/` |
| /category/ 系 | カテゴリアーカイブ | 各対応ページまたは `/news/` |
| /tag/ 系 | タグアーカイブ（新サイトに機能なし） | `/` |
| ブログ記事群 | `/pioneer-diary/*`・`/wildlife-diary/*`・`/agri/*`・`/events-report/*`・`/our-news/*` | `/news/` または note.com（`/todays-oiranomori/*` は転送しない＝404。旧WPの記事は `/forest-daily/` に載せる。`/category/todays-oiranomori/` は `/forest-daily/` へ） |
| サイトマップ転送 | `/sitemap.xml` 等 | `/sitemap-index.xml` |

評価は上から順。具体的なパスをワイルドカードより先に記述する原則。

### 杭QR 転送（/s/*）

杭に印刷する QR の入口。`/s/{code}` を `https://oiranomori.com/app/s/{code}`（App 側案内ページ）へ **302** で転送する（`{code}` はそのまま引き継ぐ。例: `/s/K41`, `/s/K41-49`, `/s/DEEP`）。印刷 URL は変更不可のため .jp を固定入口とし、App の置き場所が変わったら `_redirects` の転送先だけを直す。301 にしない（ブラウザに記憶され転送先変更が効かなくなるため）。

---

## 8. ビルド・デプロイ

### 自動ビルドフロー

1. `main` ブランチへのプッシュ
2. Cloudflare Pages が GitHub リポジトリ（`oiranomori-web`）を検知
3. ビルドコマンド `astro build` を実行
4. 生成された `dist/` を CDN に配信

ビルドは、ビルドのときに読む材料が読めないと止まる（Cloudflare Pages は前に成功したビルドを出し続ける）。止まるのは、お知らせ（microCMS・§5）と場内マップの公開の版（§12.1 #14）と売店の商品マスタの版（§12.1 #15。`/firewood/` の薪の値段が作れないときも止まる・§4 の `/firewood/` の行）と愛用品の HP に出す版（`hp_items.php`・§4 の /favorites/ の共通の決まり）とレンタルの品（`rental_items.php`・§12.1 #16）と予約のプランの一覧（`reserve_plans.php`・§12.1 #18）。OirasApp で場内マップの版を切り出したときと、お知らせを出したときは、それぞれの仕組みがビルドを起こす。

### サイトマップ・robots.txt

| ファイル | 生成ライブラリ | 備考 |
|---|---|---|
| `sitemap.xml` | `@astrojs/sitemap` | ビルド時自動生成 |
| `robots.txt` | `astro-robots-txt` | ビルド時自動生成（デフォルト全許可） |

### 版の札（/build.json）

ビルドのたびに `src/pages/build.json.ts` が `/build.json` を1回だけ静的に書き出す。中身は `{"commit":"<コミットのハッシュ>","built_at":"<ビルド時刻 ISO8601>","campmap_version":<番号>}`。

- `commit`：Cloudflare Pages のビルド環境変数 `CF_PAGES_COMMIT_SHA`。取れない環境（ローカル）では `"local"`
- `built_at`：ビルド時刻（UTC）。git push のビルドでも microCMS の更新で走るビルド（同じコミット）でも必ず変わる
- `campmap_version`：そのビルドが読んだ場内マップの公開の版の番号（§12.1 #14。`/lightforest-map/` と同じ1回の読み取り）。OirasApp のマスタ編集 ＞ 場内マップ（HP）が「HP に出ている版」を確かめるのに使う
- キャッシュさせない：`public/_headers` で `/build.json` に `Cache-Control: no-store`
- 使い手：OirasApp が1時間おきに見て、前回と違えば HP の本文を読み直す（LINE ボットの材料。仕様の正本は OirasApp 側 `docs/spec_camp.md` §6-8）。サイトマップには載らない

### ビルド除外パス（サイトマップ非掲載）

`astro.config.mjs` の `sitemap.filter` に定義。

- `/thanks/` を含むすべてのパス（`/contact/thanks/`）

---

## 9. 予約システム表記ルール

### HP 内統一表記

「**ProX**」に統一する。

### URL・外部リンク

予約を始めるリンクは、すべて予約ページ（`/reserve/`・§4.2）へ同じタブで向ける。行き先は `src/config/nav.ts` に1か所で持ち、`scripts/check-reserve-links.mjs`（`npm test`）が全ページを確かめる。

| 入口 | 行き先 |
|---|---|
| 条件なし（メニュー・フッター・固定の「予約する」など） | `/reserve/` |
| ディープフォレストのページ | `/reserve/?tab=deep` |
| 日帰り（デイキャンプ） | `/reserve/?tab=daytrip` |
| プラン | `/reserve/?plan={App のプラン番号}`。HP のプランの番号（ProX の番号）との対応は `nav.ts` の `RESERVE_PLAN_IDS`（4→54・5→55・6→59・7→56・23→2） |
| 日付 | `/reserve/?from=YYYY-MM-DD`（トップの表のマス・`/now/` の土曜のボタン） |

ProX へ直に出すのは、予約の確認、会員登録・ログイン、予約ページから予約手続きへ進むリンク、予約ページが読めないとき（JavaScript が無いときを含む）の予約先だけ。

proX の「空室待ち」は、2026-12-27 時点で施設の設定がオフ。HP では案内しない。

ProX のベース URL: `https://www.489pro-x.com/ja/s/oiranomori/`

| 用途 | URL |
|---|---|
| 全体の検索（予約ページが読めないとき） | `https://www.489pro-x.com/ja/s/oiranomori/search/` |
| 日帰り（予約ページが読めないとき） | `https://www.489pro-x.com/ja/s/oiranomori/search/?path=daycamp&nights=0`（`src/config/nav.ts` の `PROX_DAYCAMP_URL`。プラン別予約の形（plans=14）は1泊の条件で開き0件になるため使わない） |
| ディープフォレスト（予約ページが読めないとき） | `src/config/nav.ts` の `PROX_DEEP_RESERVE_URL` |
| ご予約確認 | 489pro-x.com の確認ページ |
| 会員ページ | `https://oiranomori.com/app/member/`（OirasApp。中にログインと proX の新規登録への導線がある。ヘッダー・メニュー・フッターから同じタブで開く） |

### 表記禁止

「abi-Booking」は提供側の都合による別名であり、HP には出さない。ヘルプページ等の公式表記も「ProX」。

---

## 10. 未対応・作業待ちコンテンツ

### 10.1 ナオ側で準備中の素材

| ページ | 未完状態 | 補足 |
|---|---|---|
| `/residents/` | おかみ（橋本佳子）パートの体験談テキスト未着。現状は出身・趣味・移住経緯のみの最小プレースホルダー。 | `src/pages/residents/index.astro` のおかみセクション |
| `/residents/` | おいらの Note リンクが `href="#"` のプレースホルダー。「もう少し個人的な話はNoteで」のリンク先 URL が未確定。 | 同上、おいらセクション末尾 |

### 10.2 各ページの写真追加

以下のページに写真コンテンツを追加する。現状はテキスト主体または写真不足の状態。

| ページ | 現状 | 必要対応 |
|---|---|---|
| `/firewood/` | 写真不足 | 薪の質・種類が伝わる写真追加 |
| `/shop/` | 写真不足 | 売店内観・取扱商品の写真追加 |
| `/rental/` | 写真不足 | レンタル品の実物写真追加 |
| `/map/` | 写真不足 | 場内雰囲気が伝わる写真の補強 |

写真素材はナオ側で準備する。実装時はレスポンシブ画像（srcset/sizes）、loading="lazy"、width/height明示、alt属性適切設定を徹底する。

### 10.3 ハンバーガーメニュー2段化（A案）

現状の `HamburgerMenu.astro` は5グループのフラット構成。これを2段階のドリルダウン構造（A案）に再設計する。

**現状（フラット5グループ）**
- 予約・会員
- キャンプ場を選ぶ
- 泊まる前に読む
- おいらの森
- おいらと森と

**A案の方向性**
1段目で大カテゴリを選択し、2段目で詳細項目を表示する2段ナビゲーション。具体的なグルーピング・遷移演出・戻る動作の仕様は別途確定する。

**未確定事項**
- 1段目のカテゴリ分け
- 2段目への遷移アニメーション
- 戻るボタンの配置と挙動
- モバイル/PC両対応の挙動差異

仕様確定後、実装タスクとして降ろす。

### 10.4 HP改修（2026-11）で作業待ちのもの

方針は §14 を参照。

- `/seasons/`（おいらの森の四季）の新設：実装済み（写真は仮）。ページの内容は §4。写真の差し替えは `docs/photo-workflow-handoff.md` の手順で行う。
- 上部のフィールド切替に一言を添える（第一案）：実装済み（スマホでの見え方はナオが実機で確認中）。一言と見せ方は §3 の `Header.astro`。
- ディープフォレストの場内マップは、ディープ利用案内（/deep-guide/）の「場内マップ」の項（#map）に置き、別のページは作らない。App の公開の取り口（https://oiranomori.com/app/camp/api/deepmap.php）から、紙の絵のタイルの設定（map）とその日のテントの位置（tents）を読み、Leaflet で描く。地図の設定値は HP に書き写さず、絵の描き直しは App 側の入れ替えだけで HP にも反映される。出すのは紙の絵とその日のテントだけで、背景の地図（地理院地図など）と現在地は出さない。取り口の設定に地形（relief＝赤色立体に道と文字を重ねた絵。紙の絵と同じ外形で切り抜き）があるときは、「地図／地形」の切り替えを出し、地形を出している間だけ出典を表示する。ディープフォレストの場所は非公開で、受付で案内する（隠し方の程度は「Google マップでは見えず、受付に行かないと場所が分からない程度」）。

---

## 11. サービス方針・運用上の注意事項

### 11.1 直火サービスの取り扱い

| 項目 | 内容 |
|---|---|
| 現状 | 提供継続。Deep＝直火可能エリアで全面可／Light＝指定区画のみ |
| 位置づけ | 通常サービスとして継続。終了・縮小ではない |
| 注意 | 林野火災注意報の発令時は提供不可（現場運用） |

#### コンテンツ・SEO上の取扱い

直火は提供を続けるが、**差別化軸としては使わない**。検索エンジンに「直火キャンプ場」として学習させないことを目的とする。

- **SEO構造タグ（`<title>` / meta description / JSON-LD）に「直火」を入れない**（絶対ライン）。
- 新規ページ・記事・LP・お知らせで直火を差別化軸として打ち出さない・前面に押し出さない・強調しない。
- SEOキーワード戦略でも「直火 キャンプ場」系は狙わない。
- 本文の既存直火記述は残してよい（淡々とした事実として記載。「焚き火へ置換」方針は撤回）。
- FAQ標準回答：「直火できますか？→直火エリアで可能です」。

#### SEO構造タグの直火点検対象

以下のページの `<title>` / meta description / JSON-LD に「直火」が残っていないか点検し、残っていれば構造タグからのみ除去する（本文は残置）。

- `/deep/`（ディープフォレストLP）
- `/deep-guide/`（ディープフォレスト利用案内）
- `/faq/`（よくある質問。FAQPage 構造化データ含む）
- `/media/`（メディア）

点検は順次タスク化する。

### 11.2 売店の量り売り単位

値段の正本は App の版（/shop/ #bulk）。薪の値段も同じ版（/firewood/・§4）。

生ビールは重量(g)での量り売りとする。泡があり容積(ml)を正確に計れないため、秤で重量を計量する。

#### 予防注記

- **ml 表記に変更しないこと（絶対）。** 過去に外部監査で「ml が正しい」とする誤った修正提案が発生した。液体の容積量り売りと誤認した「修正」を防ぐための明記である。
- サーバーのハイボール量り売りは終了（2026-06）。

---

## 12. OirasApp バックエンド連携

HP（oiranomori.jp）は、OirasApp 本体（**別リポ・別ホスティング**、`oiranomori.com/app/` 配下の PHP）の公開 API を主に `/now/`（森のいま）系で消費している。本節は **HP 側の消費仕様**（どこから・いつ・何を取り、どこに表示するか）に限定する。各 API のレスポンススキーマ・契約の正本は **OirasApp リポ側**（同リポの `CLAUDE.md` §4 / `docs/spec_*.md`）にあり、本節はそれを複製しない。

> フィールド名・データ構造の変更は OirasApp 側が一次情報。本節と齟齬が出たら OirasApp 側を正とする。

### 12.1 接続一覧

静的サイト（SSG）で、SSR は使っていない。読むときは4通り（§12.2）：①ブラウザの**クライアント fetch** だけ（下の表の多く）。②ビルド時にも読んで初期 HTML に入れ、ブラウザで最新に上書きする：`/now/`（#1・#3〜#6。`src/lib/nowWeather.ts` の `fetchNowSnapshot`。写真の一覧は #17・`src/lib/nowPhotoBook.ts` の `fetchPhotoBook`）と `/forest-daily/` の一覧（`forest_daily.php`・CLAUDE.md §11）。ビルド時に読めなかった箇所は空にしてビルドを続ける。③**ビルド時だけ**読み、ブラウザでは読まない：場内マップ（#14）・売店の品（#15）・レンタルの品（#16）。読めない・形が外れているときはビルドを止める。④ビルド時に読んで初期 HTML に入れ、読めない・形が外れているときはビルドを止め、ブラウザでも開いたときに読んで描き直す：予約のプランの一覧（#18・`/reserve/`）。認証は全エンドポイントで**不要**（公開 API・APIキーをコードに持たない）。レスポンスは原則 `{ ok: boolean, ... }` 形式で、`ok:false` または取得失敗時は当該セクションのみ縮退（ページ全体は壊さない）。ただしビルド時の #14〜#16・#18 は縮退せずビルドを止める。

| # | エンドポイント | メソッド | 取得タイミング | 呼び出し元ファイル | 主要レスポンスフィールド | HP 側 表示先 |
|---|---|---|---|---|---|---|
| 1 | `https://oiranomori.com/app/weather/api/public/current.php` | GET | クライアント fetch（ページ init 時・「更新」ボタン）。HTTP キャッシュ 60s 想定、追加ポーリングなし | `src/pages/now/index.astro`（API.current） | `ok` / `stations.uketsuke`（`temp_c`・`humidity`・`observed_at`・`age_seconds`・`icon_key`・`weather{code,icon,text,main}`）/ `stations.amedas_karasuyama` | `/now/` の写真の上の今の天気（受付の気温・東京との差・那須烏山アメダスの風）と、もっと詳しい天気の「那須烏山と、近くの街の気温」（受付棟・アメダス・近くの街）。受付の `icon_key` で場面を決める（§12.5） |
| 2 | `https://oiranomori.com/app/weather/api/public/current.php` | GET | クライアント fetch（ヘッダー初期化時）。失敗時は 6時間以内の localStorage フォールバック | `src/components/Header.astro` | `ok` / `stations.uketsuke.temp_c` / `observed_at` / `weather{code,icon,text,main}` | 全ページ共通ヘッダーの気温・天気アイコン表示 |
| 3 | `https://oiranomori.com/app/weather/api/public/forecast.php` | GET | クライアント fetch（init・更新ボタン）。HTTP キャッシュ 300s 想定 | `src/pages/now/index.astro`（API.forecast） | `ok` / `frames[]`（`date`・`kind`・`icon_key`・`pop`・`temp_max`・`temp_min`）/ `today` / `tomorrow`（frames 無時フォールバック）/ `weekly[]` | `/now/` の写真の上の今日／今夜・あす・あさって（`frames`）と、週間天気予報（`weekly`。あすから7日・欠けた値は同じ日付の `frames` で補い、それも無ければ「—」）。`frames` は並び順でなく日付で選び、今日より前の日付の枠は使わない。今日の日付の枠の `icon_key` と `pop`（降水確率が数値で50以上のときだけ予報の雨・雪を使う）で場面を決める（§12.5） |
| 4 | `https://oiranomori.com/app/weather/api/public/warning.php` | GET | クライアント fetch（init・更新ボタン）。HTTP キャッシュ 300s 想定 | `src/pages/now/index.astro`（API.warning） | `ok` / `warnings[]`（`level`(emergency/warning/advisory)・`name`・`text`・`code`） | `/now/` の注意報・警報の帯（§12.5） |
| 5 | `https://oiranomori.com/app/weather/api/public/advisory.php` | GET | クライアント fetch（init・更新ボタン） | `src/pages/now/index.astro`（API.advisory） | `ok` / `current.body`（解説テキスト）/ `weekly.body` / `weekly.target_date` | `/now/` の「おいらの天気解説」（`current.body`。無ければ段ごと出さない）と、週間天気予報の下の「おいらの週間天気解説」（`weekly.body`。`weekly.target_date` を「気象庁M月D日発表の予報から」と出す） |
| 6 | `https://oiranomori.com/app/weather/api/public/timeseries.php?range={range}` | GET | クライアント fetch（ページを開いたとき・range ボタン押下で再取得）。range 既定 `1w` | `src/pages/now/index.astro`（API.timeseries・`loadTrend`） | `ok` / 時系列データ（`drawTrend` に渡すグラフ用系列。詳細フィールドは**不明**＝OirasApp 側スキーマ参照） | `/now/` のもっと詳しい天気の「気温の変わり方」グラフ |
| 7 | `https://oiranomori.com/app/weather/api/public/livecam.php` | GET | クライアント fetch（/now/ は init・更新ボタン、/camera/ は今日のタブを最初に開いたとき）。`ok` を前提しない専用フェッチ | `src/lib/livecam.ts`（`LIVECAM_API`・`fetchLivecam`）。呼ぶのは `src/pages/now/index.astro` と `src/pages/camera/index.astro` | `hls_url` / `still`（`url`・`taken_at`。無ければ `null`）/ `is_night` / `next_sunrise` / `generated_at` | `/now/`・`/camera/` のライブカメラ枠（静止画 or 代わりの表示 → タップで HLS の映像。§12.3） |
| 8 | `https://oiranomori.com/app/weather/api/public/satellite.php?hours=72` | GET | クライアント fetch（もっと詳しい天気の「天気図、衛星画像、台風」を開き、衛星画像のタブを初めて選んだとき） | `src/pages/now/index.astro`（SAT_API） | `ok` / `frames[]`（`datetime`・`url`）/ `latest` | `/now/` のもっと詳しい天気の衛星画像のタブ（コマ送り画像） |
| 9 | `https://oiranomori.com/app/camp/api/congestion.php?from=YYYY-MM-DD&days=N` | GET | クライアント fetch（コンポーネント可視時）。`from` 省略=当日JST／`days` 省略=120（1〜366クランプ）。CORS は本番で oiranomori.jp 許可済み（GET/OPTIONS, max-age=300） | `src/lib/availability.ts`（`buildCongestionUrl`）→ `src/components/CongestionMatrix.astro` / `src/components/SilenceCalendar.astro` | `ok` / `range{from,days}` / `areas`（`light`/`deep`/`dogrun` 各 `capacity`・`days[]{date,remain,label,closed}`。`light` にはさらにサイト区分ごとの `types[]{code,label,capacity,days[]{date,remain,label,closed}}`（区分の名前・並び・数は App が決め、HP は応答の順にそのまま出す）。`light` の label は全体（`days`）にも区分（`types[].days`）にもあり、App が予約の数で切った4段「ゆったり／混雑気味／混雑／満サイト」。App の内部の印でお客さんには見せず、CongestionMatrix は ゆったり→○「ゆったり過ごせる」・混雑気味→◇「ほどよくにぎわう」・混雑→△「にぎわっている」・満サイト→×「満」と出す。`dogrun` の label は「空き／満」、`deep` は「誰もいない／ほぼ人に会わない／人の存在を感じる／満」。`deep`・`dogrun` には `label_set`。応答に無いエリアがあり得る。`closed`＝売り止めの日（OirasApp の stop_sells・proX を含む行）で、remain・label より優先して「休み」と出す。SilenceCalendar は休みの日を静かな日に数えない。取得の日数：CongestionMatrix は既定の120日（表は先頭の60日）。SilenceCalendar は `from`＝今日・`days`＝今日から120日目（今日を1日目）が入る月の末日までの日数（上限366）を求め、どの月も1日〜末日で帯を割り、今月の過ぎた日は空ける（今月に過ぎた日があって残りが全部「誰もいない」なら「月末まで、誰もいない。」）） | トップ AVAILABILITY 節（CongestionMatrix）・`/deep/` Silence（SilenceCalendar） |
| 10 | （App からは取らない。HP 同梱の `src/icons/weather/*.svg`） | —（ビルド時に同梱） | ビルド時に SVG を文字列で取り込み、API の `icon_key`（例 `jma_201`・`now_cloudy`）を10個のアイコン（sun・moon・part・moonpart・sunrain・cloud・rain・snow・fog・thunder）に振り分けて埋め込む。夜は sun→moon・part→moonpart（写真の上の今の天気は日の入りから日の出までの間、今日／今夜・あす・あさっては今夜の枠〔`kind` が `tonight`〕だけ。もっと詳しい天気の中と週間天気予報は切り替えない）。今夜の枠の「〜のち〜」のコードは、後半の天気のコードに置き換えてから振り分ける（§12.5）。URL を返す `iconUrl` は廃止 | `src/lib/weatherIcon.ts`（`skyIcon`・`iconSvg`）→ `src/lib/nowRender.ts`（`iconHtml`）・`src/pages/now/index.astro` | （SVG。viewBox 0 0 64 64。雲の色は背景に合わせて CSS の `--cld`。読み上げの名前は API の天気の文〔`weather_text`・`weather.text`〕） | `/now/` の各天気アイコン。ヘッダーの天気アイコンはこれを使わず、OpenWeather の画像（§2） |
| 12 | `https://form.oiranomori.com/app/contact/submit.php` | POST（HTML form） | フォーム送信時（ユーザー操作） | `src/pages/contact/index.astro` | （リクエスト＝お問い合わせフォーム入力値。レスポンス仕様は**不明**＝OirasApp 側参照） | `/contact/` フォーム送信先 |
| 13 | `https://oiranomori.com/app/weather/api/public/camera.php?view=…` | GET | クライアント fetch（/camera/ のタブ・条件を変えたとき。/now/ は今日のおいらの森の昨日・先週・先月のタブ用に、ページを開いたときと「最新に更新」を押したときに、今月から1か月ずつさかのぼって `view=month` を読む。日・週・月の映像が3つとも見つかるか、記録の始まり〔`range.first_date`〕の月まで来たらやめる〔念のため24か月まで〕）。HTTP キャッシュ 300s | `src/lib/camera.ts`（`CAMERA_API`）→ `src/pages/camera/index.astro`・`src/pages/now/index.astro` | `ok` / `range{first_date,last_date}` / view ごとに `slots`・`days`・`weekly`・`monthly`・`months`・`years`。写真 `still{taken_at,url,medium_url,thumb_url}`・動画 `video{url,cover_url,duration_s,frames}`。写真・動画の実体は `https://media.oiranomori.jp`（R2）を `<img>`・`<video>` で直接読む | `/camera/` 全タブ（§12.4）・`/now/` の今日のおいらの森（タイムラプスの表紙と映像。§12.5） |
| 14 | `https://oiranomori.com/app/camp/api/campmap_version.php` | GET | **ビルド時だけ**（ブラウザでは読まない）。1回のビルドで1回だけ読み、`/lightforest-map/`・`/build.json`・`/sites/`・`/sites/solo/`・`/sites/duo/`・`/sites/family/`・`/sites/group/`・`/light-guide/` が同じ結果を使う。回線・App の一時的な失敗は3回まで読み直す。読めない・`ok` が true でない・`schema` が 1 でない・区画が 30 未満・要る項目が無いか型が違う・区分が `site_types` に無い・位置が場内の外・料金や notes のキーがある、のどれかでビルドを止める（空や古い形で公開しない） | `src/lib/campMap.ts`（`loadCampMap`・`parseCampMap`・`guestGuideLabel`・`siteCounts`）→ `src/pages/lightforest-map/index.astro`・`src/pages/build.json.ts`・`src/components/SiteTypeTable.astro`（/sites/ と客層ページ4つ）・`src/pages/sites/index.astro`・`src/pages/light-guide/index.astro`（区画の数） | `ok` / `kind`（campmap）/ `schema`（1）/ `version` / `created_at` / `sha256` / `data`（`site_types[]`〔`code`・`label`・`text`・`guide_guests_min`・`guide_guests_max`〕・`sites[]`〔`site_no`・`name`・`type`・`one_line`・`area_sqm`・`usable_area_sqm`・`parking`・`carside_tarp`・`peg`・`drainage`・`popularity`・`photos`・`lat`・`lng`〕・`facilities[]`〔`id`・`name`・`type`・`description`・`photos`・`lat`・`lng`〕）。中身と取り決めの正本は OirasApp `docs/spec_camp.md` §5-X「場内マップの公開の版」・`docs/spec_hp.md` §1-B。最後に切り出した版だけを返し、版が無いときは 503 | `/lightforest-map/` の地図（印・枠）と区画の一覧の表、`/build.json` の `campmap_version`（§8）、`/sites/#size` と客層ページ（solo・duo・family・group）の区分の表（§13.3）、`/sites/` の全区画・車の横付けの区画の数、`/light-guide/#sites` の区画の数 |
| 15 | `https://oiranomori.com/app/camp/api/shop_items.php` | GET | **ビルド時だけ**（ブラウザでは読まない）。1回のビルドで1回だけ読む。回線・App の一時的な失敗は3回まで読み直す。読めない（404 `no_snapshot`・503・500・回線）・`ok` が true でない・`format` が 1 でない・`items` が空・`snapshot.item_count` と `items` の数が違う・品の `category` が `categories` に無い・要る項目が無いか型が違う（`price` が数でも null でもない など）、のどれかでビルドを止める | `src/lib/shopItems.ts`（`loadShopItems`・`parseShopItems`）→ `src/pages/shop/index.astro`・`src/lib/firewood.ts`（`buildFirewood`）→ `src/pages/firewood/index.astro` | `ok` / `snapshot`（`id`・`created_at`・`item_count`）/ `format`（1）/ `categories[]`（分類の名前の並び）/ `items[]`（`item_id`・`name`・`category`・`position`・`price`〔税込・null あり〕・`unit_name`・`unit_decimals`・`firewood`・`selfreg`〔セルフレジで買える品・bool・2026-12-18〜〕。薪の品も値段と単位が入る〔2026-12-13〜〕・/shop/ は薪の値段を出さない）。取り決めの正本は OirasApp `docs/spec_register.md`・`docs/ref_apis.md` | `/shop/` の取り扱い商品・量り売りの表・セルフレジの印・JSON-LD（`ItemList`）。`/firewood/` の薪の札・「薪の買い方」の値段・FAQ のスウェーデントーチの値段 |
| 16 | `https://oiranomori.com/app/camp/api/rental_items.php` | GET | **ビルド時だけ**（ブラウザでは読まない）。1回のビルドで1回だけ読む。回線・App の一時的な失敗は3回まで読み直す。読めない（404 `no_snapshot`・404 `no_items`・503・500・回線）・`ok` が true でない・`format` が 1 でない・`groups` が空・`items` が空・`snapshot.item_count` と `items` の数が違う・品の `group` が `groups` に無い・`charge` が `per_night`／`per_stay` でない・要る項目が無いか型が違う・値段のある品が1つも無い、のどれかでビルドを止める | `src/lib/rentalItems.ts`（`loadRentalItems`・`parseRentalItems`・`rentalPriceLabel`）→ `src/pages/rental/index.astro` | `ok` / `snapshot`（`id`・`created_at`・`item_count`〔レンタル品の数〕）/ `format`（1）/ `groups[]`（見出しの並び＝ポータルの申し込みのページと同じ）/ `items[]`（`item_id`・`name`・`group`・`position`〔見出しの中の並び・1から〕・`price`〔税込・null＝価格指定〕・`charge`〔`per_night`＝1泊ごと／`per_stay`＝1回のご滞在〕・`description`〔null か文字・改行あり〕）。売店（#15）と同じ版のレンタル品だけ。取り決めの正本は OirasApp `docs/ref_apis.md`・`src/Pricing/HpShop.php::publicRentalResponse` | `/rental/` のレンタルアイテム（見出し・品・値段・説明・薪ストーブの写真の位置）・JSON-LD（`ItemList`） |
| 17 | `https://oiranomori.com/app/weather/api/public/now_photos.php` | GET | ビルド時（10秒で打ち切る。読めなくてもビルドは止めない）とクライアント fetch（ページ init 時・「最新に更新」ボタン。ほかの API とは別に読み、待たせない）。HTTP キャッシュ 300s。CORS は oiranomori.jp と *.pages.dev に許可 | `src/lib/nowPhotoBook.ts`（`fetchPhotoBook`・`parsePhotoBook`・`pickBookPhoto`・`photoAttrs`）→ `src/pages/now/index.astro` | `ok` / `format`（1）/ `seasons`（`spring`・`summer`・`autumn`・`winter` の `start`・`end`〔MM-DD〕。まだ一度も入れ替えていないときは `null`）/ `slots[]`（`season`・`scene`・`photos[]{id,alt,pc_position,sp_position,width,height,urls[]{width,url}}`） | `/now/` の一番上の写真（§12.5）。ブラウザで読めない・形が違うときはビルド時の一覧を使い続ける。枠が空・一覧が1つも無い・写真が読み込めないときは `src/data/nowPhotos.ts` の写真 |
| 18 | `https://oiranomori.com/app/camp/api/reserve_plans.php` | GET | ビルド時（1回のビルドで1回だけ。回線・App の一時的な失敗は、初回を含めて3回まで読む。読めない・`ok` が true でない・`plans` か `rooms` が空・`src/lib/reserve.ts` の `Plan`・`Room` の項目が無いか型が違う、のどれかでビルドを止める）と、クライアント fetch（/reserve/ を開いたときに1回）。HTTP キャッシュ 60s。CORS は https://oiranomori.jp だけ（#18〜#20 とも）。3つ合わせて同じ相手から毎秒2回・まとめて10回まで（超えると 429。CORS のヘッダーが無く、通信の失敗に見える）。触れないよう、3つの口の送信を1か所（`waitTurn`）で間隔を空ける | ビルド時：`src/lib/reservePlans.ts`（`loadReservePlans`・`parseReservePlans`）→ `src/pages/reserve/index.astro`。ブラウザ：`src/lib/reserve.ts`（`fetchPlans`） | `plans[]`（`plan_id`・`name`・`short_name`・`lead`・`tab`・`kind`・`min_nights`・`max_nights`・`min_age`・`rooms[]`。子どもの区分ごとの上限は `rooms[].children[].max`、合計の上限は `children_max`） | `/reserve/` のタブ・プラン・部屋・人数の上限。ビルド時の分は、最初の HTML の欄・表・文（§4.2） |
| 19 | `https://oiranomori.com/app/camp/api/reserve_quote.php?plan=&from=&days=7&nights=&adults=…` | GET | クライアント fetch（条件を変えて 400ms 止まってから1回。前の呼び出しは取り消し、古い応答は捨てる。確認の枠にまだ読んでいない日が出るときは、次の7日をもう1回）。HTTP キャッシュ 60s | `src/lib/reserve.ts`（`fetchQuote`） | `rooms[].days[]`（`is_holiday`・`state`・`label`・`reason`・`total`・`nights`・`url`）/ `rooms[].tent_fit` / `tent_plan` | `/reserve/` の表と、金額を押した後の枠 |
| 20 | `https://oiranomori.com/app/camp/api/reserve_tents.php?q=` | GET | クライアント fetch（テントの枠を最初に開いたとき・2文字以上打って 600ms 止まってから）。引数のテントの名前は `?tent=番号`。HTTP キャッシュ 60s | `src/lib/reserve.ts`（`fetchTents`・`fetchTentName`） | `styles[]`（`key`・`label`）/ `tents[]`（`tent_id`・`maker`・`name`）/ `tent`（`?tent=` のとき。同じ項目） | `/reserve/` のテントの枠と、欄のテントの名前 |

### 12.2 補足・前提

- **取得タイミング**：動的データ（気象・混雑・ライブ）はクライアント fetch で読む。フェッチ頻度は HTTP キャッシュに委ね、HP 側は追加ポーリングしない（`/now/` の current=60s / forecast=warning=300s はコメント上の想定値）。`/now/` と `/forest-daily/` の一覧は、クローラーと JS 無効の環境に中身を見せるため、ビルド時にも読んで初期 HTML に入れ、ブラウザで最新に上書きする（ビルド時に読めなかった箇所は空にしてビルドを続ける）。場内マップ（#14）は OirasApp の人が切り出した版だけを出すため、ビルド時にだけ読み、読めなければビルドを止める（OirasApp は版を切り出すとビルドを起こす）。予約のプランの一覧（#18）はビルド時とブラウザの両方で読む。App でプランや部屋の文を変えたとき、画面にはすぐ出て、焼き込んだ文は次のビルドで変わる。
- **鮮度判定は HP 側**。API レスポンスの `age_seconds`（current）・`still.taken_at`（livecam）・`latest`（satellite）を使い、閾値超で警告色・停止中表示・代わりの表示に縮退する（`/now/`: STALE_WARN_S=1200 / STALE_DOWN_S=3600）。
- **環境変数**：OirasApp 連携は**いずれも環境変数を使わない**（公開 API・URL ハードコード・APIキー不要）。HP 側で関連する `.env` 変数はない。
- **ホスト**：API・アイコンは `oiranomori.com/app/`、フォーム送信は `form.oiranomori.com/app/`（サブドメイン）。いずれも OirasApp 本体（別リポ・別ホスティング）。
- **§2 補助 API（Google Maps）・§5 microCMS とは別系統**。本節はそれらを再掲しない。
- **「不明」項目**（後日 OirasApp 側スキーマで補完）：#6 timeseries の詳細レスポンスフィールド、#12 フォーム submit のレスポンス仕様（#11 チェックアウト連絡フォームは撤去済みのため欠番）。これらは HP 側コードからは確定できない。

### 12.3 ライブカメラ（`#livecam`・`/now/` と `/camera/`）の見せ方

映像は OirasApp の VPS が中継し、HLS（`hls_url`）で配る。見られている間だけカメラから取りに行く作りのため、**ページを開いただけでは映像を読み込まない**。YouTube ライブの埋め込みは 2026-11 に廃止（トップの JSON-LD `sameAs` とフッターの YouTube チャンネルは公式 SNS として残す）。

- **最初の表示**：livecam.php を実行時に読む（ビルド時には取らない）。
  - `still` があれば静止画と撮影時刻（「○分前（M/D HH:MM 撮影）」）を出す。昼（`is_night`=false）は撮影から20分超で警告色、1時間超で止まった扱い（静止画を出さず「静止画の更新が止まっています」）。
  - 夜（`is_night`=true）は古さを判定せず「夜間は静止画を更新していません（日の出 H:MM ごろ再開）」。`next_sunrise` が `null` なら時刻を省く。
  - `still` が `null`・livecam.php が読めない・静止画が読めないときは、暗い枠に再生ボタンと「タップでライブ映像を再生」（代わりの表示）。既存の写真を「最新の様子」に見える形で置かない。
  - どの場合も枠の中に再生ボタンを出す。枠は `/camera/` が 4:3、`/now/` が 16:10。
- **タップしたら**：`video`（`muted`・`playsinline`・`controls`・`preload="none"`・autoplay なし）で再生する。
  - 選び方は hls.js が先：`Hls.isSupported()` → hls.js、だめなときだけ `canPlayType('application/vnd.apple.mpegurl')` でブラウザの再生、どちらも無理なら「このブラウザでは再生できません」。
  - hls.js はタップしたときに初めて読み込む（cdnjs・版固定・SRI。版は App の確認用ページに合わせる）。npm の依存にはしない。
  - 映像が出るまで「読み込み中」。20秒で出なければ「映像を読み込めませんでした」と最初の表示に戻し、もう一度押せば再試行できる。
- **見ていないときに読み込み続けない**：
  - タブが裏に回ったら（visibilitychange）止める。戻っても、再生ボタン（「続けて見る」）を押すまで再開しない。
  - 再生を始めてから5分で止め、「続けて見る」を出す。
  - 止めるときは hls.js を破棄し、`video` の src を外す。一時停止中は hls.js の読み込みも止める。
- 「配信は機器メンテナンス等で一時停止する場合があります」の注記を枠の下に置く。`/now/` では、`#livecam` は「今日のおいらの森」の段（写真と今の天気・注意報・警報の帯・おいらの天気解説の下）に置く。ページ内ナビは無くした。カメラの右（スマホでは下）に記事、その下に `/camera/` へのリンク。
- **部品**：枠は `src/components/LiveCam.astro`（`/camera/`）。`/now/` は同じ id（`livecam-still`・`livecam-video`・`livecam-play`・`livecam-play-label`・`livecam-loading`・`livecam-meta`）の枠を自分で置き、1ページに1組だけにする。動きは `src/lib/livecam.ts`（2026-11 に /now/ から中身を変えずに切り出した）。読み込み（`fetchLivecam` → `renderLivecam`）と `initLivecam` は使う側のページが呼ぶ。/now/ は他の API と同じ `Promise.allSettled` の中で読み、カメラの別のタブ（昨日・先週・先月）へ移るときは `stopLivecamTo` で止める。/camera/ は今日のタブで使い、読み込み中・再生中に他のタブへ移るときは、タブが裏に回ったときと同じく止める（`stopLivecamTo`・戻ったら「続けて見る」）。

### 12.4 場内カメラの記録（`/camera/`）

場内カメラの写真とタイムラプスを公開するページ。手本は環境省「インターネット自然研究所」。材料は camera.php（§12.1 #13・契約の正本は OirasApp の `docs/spec_weather.md`「一覧の公開 API（camera.php）」）と livecam.php（#7）。どちらも実行時に読み、ビルド時には取らない。写真は 2026-11-02 から、昼（日の出の15分前〜日没の15分後）の15分おき。

- **タブは2段**（横に送る形にしない）。上の段：今日・時間別・カレンダー、下の段：日ごと・月ごと・年ごと。タブはリンクで、JS は押されたら画面を差し替える。
- **クエリ**（選んだタブと条件。リンクで共有できる。開いたときに直した値でクエリを書き直す）：

  | タブ | クエリ |
  |---|---|
  | 今日 | なし |
  | 時間別 | `tab=hourly&date=YYYY-MM-DD` |
  | カレンダー | `tab=calendar&month=YYYY-MM&time=HH:00` |
  | 日ごと | `tab=daily&from=YYYY-MM-DD&to=YYYY-MM-DD&time=HH:00` |
  | 月ごと | `tab=monthly&from=YYYY-MM-DD&to=YYYY-MM&time=HH:00`（from の日を毎月並べる） |
  | 年ごと | `tab=yearly&from=YYYY-MM-DD&to=YYYY&time=HH:00`（from の月日を毎年並べる） |

  - 時刻は1時間刻み（5:00〜19:00）・初めは 12:00。タブを移っても時刻は引き継ぐ。
  - 日付は `range.first_date`（読めなければ 2026-11-02）から今日まで。今日より先・形の違う値は今日・既定に直す。時間別で今日を選んだら今日のタブにする。
- **今日**：頭に今の様子（`LiveCam`）。今日のタイムラプスが無い間は「今日のタイムラプスは 21:30 ごろにできます」、できたら「○月○日のタイムラプス」。その下に今日の写真（1時間ごとの行に :00・:15・:30・:45 の4枚。押して開く仕組みは使わない）。まだ来ていない時刻・撮っていない時刻（日の出前など）の枠は出さない。最後に「前の日の写真を見る」（時間別の前の日へ）。
- **時間別**：今日と同じ並び。頭は「○月○日のタイムラプス」（無い日は同じ大きさの枠に「この日のタイムラプスはありません」）。日付のバー：前の日・押すとカレンダーが開く日付・次の日・「今日に戻る」。
- **カレンダー**：頭に「○月のタイムラプス」（無い月は翌月1日まで「○月のタイムラプスは○月1日にできます。それまでお待ちください。」、過ぎても無ければ「○月のタイムラプスはありません」）。月を送る（記録の最初の月〜今月）。並べる写真の時刻を選ぶ。日曜始まりで、各日のマスに選んだ時刻の写真（無い日は「写真なし」、今日より先の日は日付だけで押せない）。日付の数字を押すとその日の時間別へ、写真を押すと大きく表示。各週の行の右端に、その週（日曜〜土曜）のタイムラプスの表紙（押すと大きく表示して再生）。無い週は空ける。
- **日ごと**：いつから・いつまで（最長1年・366日）・時刻。1枚の枠で毎日の同じ時刻の写真を1日ずつ差し替える（再生ボタン・日付を送るつまみ・枠に日付と「○ / ○日目」）。その下にサムネイル（48枚ずつ、下へ送ると続きを読む）。期間で返す view が App 側にできるまでは、`view=time` を月ごとに呼んでつなぐ（`fetchDays`）。
- **月ごと**：いつから（その日付の日を毎月）・何年何月まで（今月まで）・時刻。`view=by_month`（20年まで）。その月に無い日は「この月には無い日」。
- **年ごと**：いつから（その月日を毎年）・何年まで（今年まで）・時刻。`view=by_year`（20年まで）。
- **共通**：
  - 写真を押すと大きく表示（縮小版 `medium_url`）。そこから原寸（`url`）を新しいタブで開ける。Esc・背景・「閉じる」で閉じる。
  - 写真が無い枠は「欠け」（埋めない）。材料がまだ無い・少ない画面は空にせず「記録は2026年11月2日から。たまるとここに並びます」。
  - タイムラプスは `<video>` に表紙を `poster` で付け、`preload="none"`。
  - 並びの写真はサムネイル（`thumb_url`・幅 320）で `loading="lazy"`、画面に入った分から読む。
  - 読めなかったときは「写真の一覧を読み込めませんでした。時間をおいて開き直してください。」

### 12.5 天気ページ（`/now/`）の場面と書き方

作り：`src/pages/now/index.astro`（画面）・`src/lib/nowRender.ts`（ビルド時とブラウザで同じ描画の関数）・`src/lib/nowScene.ts`（場面と日付）・`src/lib/nowPhotoBook.ts`（写真の一覧）・`src/data/nowPhotos.ts`（代わりの写真）・`src/data/nowPlans.ts`（プラン）。読む API は §12.1 の #1・#3〜#8・#13・#17 と forest_daily.php（`src/lib/forestDaily.ts`・CLAUDE.md §11）。

- **予報の枠の選び方**（場面と、写真の上の枠で共通。`src/lib/nowScene.ts` の `dayFrames`）：`frames`（無ければ `today`・`tomorrow`）から、日本時間の今日より前の日付の枠を除いて前から3つまで。気象庁の予報は、0時を過ぎても朝まで前の日の夕方のもの（1つ目が前の日の `tonight`）が続くため、並び順でなく日付で「何日後か」を決める。日付が無い枠だけ、残った並びの順（1つ目が今日）。ブラウザで読んだ予報を持っておくときは、日付の無い枠にも読んだ日から数えた日付を付ける（日をまたいでも、前の日の枠を今日と呼ばない）。
- **場面**（上から順に当てはめる）：①受付の `icon_key` が `now_snow` → 雪、`now_rain`・`now_thunder` → 雨 ②今日の日付の枠の `pop` が数値で50以上のときだけ、`icon_key` が `jma_4xx` → 雪、`jma_3xx` → 雨（今日の枠が無い・`pop` が50未満・無いときは当てはめず③へ。雨が上がったあとも雨の画面のままにしないため） ③日の入りの60分前から30分後 → 夕方 ④日の入りの30分後から日の出 → 夜 ⑤`now_clear`・`now_partly` → 晴れの昼、それ以外 → くもりの昼。日の出・日の入りは `src/lib/koyomi.ts`。判定は `src/lib/nowScene.ts`（`decideScene`）。
- **色**：雪＝3_yuki、雨＝2_ame、ほか＝1_yoru（`#now-root` の `data-palette`）。
- **初めの表示**：ビルド時の値で場面を決めて HTML に入れ、ブラウザで開いた時刻と最新の値で決め直す。場面を決める天気（受付の `icon_key`・予報の枠）は、読めなかった API の側だけビルド時の値で補う（ビルド時の予報の枠は、日付つきで `#now-root` の `data-frames` に入れる。日付の無い枠にもビルドした日から数えた日付を付けるので、前の日にビルドしたページを開いても前の日の枠は使わない）（読めた側は最新の値、時刻はいつも開いた時刻）。写真の上の枠も、開いたときに `data-frames` と今日の日付で描き直す（使える枠が無ければ、forecast.php を読み終えるまで場所だけ空けて見せない）。切り替わっても高さは変わらない。
- **読めなかったときの表示**（今までの /now/ と同じ扱い）：current.php が読めないときは今の天気を「センサー一時停止中（復旧作業中）」にする（ビルド時の気温を残さない）。warning.php は「警報・注意報の取得に失敗しました。」。forecast.php・advisory.php は、表示中の内容を残す（ページを開いて初めの取得に失敗したときはビルド時の表示、「最新に更新」で失敗したときは直前の表示）。ただし写真の上の枠は、残した予報を今日の日付で選び直して呼ぶ（終わった日の枠は出さない）。now_photos.php は下の「写真」。
- **写真**：App の公開 API（now_photos.php・§12.1 #17）の一覧から出す。ナオが App の管理画面で入れ替える。季節は一覧の `seasons` と日本時間の月日（両端を含む。冬は年をまたぐ。四季の期間は1年をすき間も重なりもなく分ける前提。重なった日は春・夏・秋・冬の順で先のもの、どれにも入らない日は枠が空のときと同じ）、場面は上の「場面」で決め、その枠の写真を日本時間の日付で順に回す（同じ日は同じ写真）。
  - **代わりの写真**：次のときだけ、`src/data/nowPhotos.ts` のその場面の写真（季節の区別は無い）を出す：使っている一覧でその季節と場面の枠が空・使える一覧が1つも無い（ビルド時にもブラウザでも読めなかった）・選んだ写真が読み込めない。ほかの季節や場面の写真では代用しない。
  - **ブラウザで一覧が読めないとき**（10秒待っても返らない・返事の形が違うときも）：代わりの写真にせず、最後に読めた一覧（初めはビルド時のもの）を使い続け、季節・場面・日替わりはその一覧と開いた時刻で決める。読めた一覧の `slots` が空のときは、読めた一覧のほうを正として代わりの写真を出す。
  - **返事の形が違う**とは、`ok` が true でない・`format` が 1 でない・`seasons` の四季それぞれの `start`・`end` が MM-DD でない（`seasons` が `null` で `slots` が空の返事は、まだ写真が無いだけなので正しい形）・枠や写真の1つでも項目が欠けている、または型が違うこと。その一覧は全体を使わない（崩れた所だけ抜かない）。URL と位置の値が下の決まりから外れているだけのときは、形の違いとしない。
  - **使う値**：URL は `https://media.oiranomori.jp/now/` で始まるものだけ、位置は「数字% 数字%」だけ（外れていれば `50% 50%`）。使える URL が1つも無い写真は、無いものとして数えない。alt は一覧の値（空なら空のまま）。見える範囲は、767px 以下で `sp_position`、それより広いとき `pc_position`。`urls` から `srcset` を作り、`sizes` は枠いっぱいに切り抜くときの写真の幅にする（767px 以下は、いちばん大きい写しが重いので画面の幅、小さくても 500px。写しは端末が画素の細かさに合わせて選ぶ）。
  - **読み込みの順**：ビルド時の一覧とその時点の1枚を HTML に入れ、開いた時刻でその一覧から選び直し、続けて最新の一覧で選び直す。出す写真が変わるときだけ、新しい写真の読み込みが終わってから差し替える（それまで前の写真のまま。空白や高さのずれを出さない）。出さない写真は読み込まない。ビルド時に一覧が読めなくてもビルドは止めない。
  - 写真は動かさない。動くのは雨の場面の雨の絵だけで、`prefers-reduced-motion` では止める。
- **写真の上の1行**：11/20〜3/10 だけ出す。晴れの昼「晴れた冬の森は、遠くまで見えます」・くもりの昼「くもりの日は、火の色がよく見えます」・夕方「日が沈む前に、火を起こす」・夜「冷えた夜ほど、焚き火があったかい」・雨「タープをたたく、雨の音を聞く日」・雪「雪の森は、しんと静かです」。
- **今の天気**：受付の気温と「HH:MM、森の受付で測った気温です。」。東京の気温は四捨五入した整数で出す。森が0℃未満・東京が0℃以上（どちらも丸める前の値で判定）なら「東京はN℃。こっちは、もう氷点下です。」。ほかは両方を四捨五入した整数で比べて「東京はN℃。森のほうがN℃低いです。」か「…高いです。」（整数が同じなら差の文を出さない）。風は「風はNm/s（那須烏山アメダス）」。値の無い行は出さない。受付のセンサーが止まっているときは「センサー一時停止中（復旧作業中）」で、アメダスで代用しない（§12.2 の判定のまま）。
- **今日（今夜）・あす・あさっての枠**：呼び方は日付で決める。今日の日付なら「今夜」（`kind` が `tonight`）か「今日」、次の日なら「あす N日」、その次なら「あさって N日」。前の日の枠を除いて2つになったら2つで出す（夜中から朝まで）。気温が無い枠は、アイコンの下にアイコンから決めた語（晴れ・くもり・雨・雪など。晴れとくもりのように2つを描くアイコンは、天気の文の頭の語がそのどちらかならそれ）を出す。降水確率は「降水 N%」。今夜の枠（`kind` が `tonight`）で天気コードが「〜のち〜」のときは、後半の天気のアイコンと語にする：110・111 → くもり、112・113 → 雨、115 → 雪、210・211 → 晴れ（月）、212・213 → 雨、215 → 雪、311 → 晴れ（月）、313 → くもり、314 → 雪、411 → 晴れ（月）、413 → くもり、414 → 雨（`icon_key` に出てくるものだけ。表に無いコードは今のまま）。読み上げの名前は元の天気の文のまま。今日・あす・あさっての枠と週間天気予報は変えない。
- **注意報・警報の帯**：注意報は黄色、警報は薄い赤に濃い赤の線と字、特別警報は濃い紫。「〈名前〉が出ています」。同じ重さはまとめて1本（「、」でつなぐ）、重いほうを上に。添える文は濃霧注意報「夜と朝の運転は、ゆっくりで。」・大雨警報「川や崖のそばには近づかないでください。」・特別警報すべて「いますぐ、身の安全を守ってください。」だけ。無ければ帯は出さない。読めなければ小さく「警報・注意報の取得に失敗しました。」。台風の1行は帯の下。警報・特別警報が出ている間は、写真の上の1行・お楽しみ・おすすめのプランを隠す。
- **今日のおいらの森**：タブは 現在（ライブ画像）と 昨日・先週・先月（タイムラプス。camera.php のいちばん新しい日・週・月の映像。表紙を先に出し、▶で流す。無ければ、できている中でいちばん新しいものを出し、札にその期間を書く。記録の中に1つも無ければ「まだタイムラプスがありません。」、camera.php が読めなかった月があって見つからないときは「タイムラプスを読み込めませんでした。時間をおいて開き直してください。」）。札は「場内カメラ　現在 HH:MM」「場内カメラ　昨日 M月D日」「場内カメラ　先週 M月D日〜D日」「場内カメラ　先月 M月」。夜の現在は撮った時刻で「今日 HH:MM」。初めに選ぶタブは場面に関係なく、日の入りから日の出までは昨日、それ以外は現在。雨の場面で現在を選んでいるときは「雨の日は、カメラもくもりがちです。」。記事は forest_daily の最新1件（題・本文の初めの約80字と「…」・「続きを読む」。今日の記事でなければ日付を添える。読めなければカメラだけ）。雨の場面は「雨雲の動きを見る」（気象庁）を足す。雪の場面だけ「雪の日の道路」の枠。
- **週間天気予報**：あすから7日を1列（スマホでも横にスクロールしない）。土日は背景に色。押しても何も起きない。キャンセルの文と `/policy/#cancel` へのリンク。「〇日（土）の空きを見る」は、あす以降でいちばん近い土曜を先頭にした予約ページ（`reserveDateUrl`・`/reserve/?from=YYYY-MM-DD`）。計測の属性は今の予約のボタンと同じ。
- **もっと詳しい天気**：開け閉めする5項目（雨雲の動き・那須烏山と、近くの街の気温・気温の変わり方・天気図、衛星画像、台風・日の出・日の入りと暦）。初めはすべて閉じる。開いた中は明るい背景。中身と動きと id は今までどおり（`#local`・`#trend`・`#aux`）。古いリンク `#local`・`#trend`・`#aux` は該当の項目を開いてそこへ、`#warning` は帯、`#forecast` は写真の上の今日／今夜・あす・あさってへ着く。
- **お楽しみ・おすすめのプラン**：お楽しみは「寒い森の」「雨の森の」「雪の森の」、プランは「寒い日に」「雨の日に」「雪の日に」の3組ずつ。晴れの昼・くもりの昼・夕方・夜は寒い組。お楽しみは、11/20〜3/10 の外では雨の場面の「雨の森の」だけ出す。プランは季節では隠さない。プランの中身は `src/data/nowPlans.ts`（画面は読むだけ）。値段は `PLAN_PRICES`、行き先はトップと同じ（`reservePlanUrl`・§9）。「ほかのプランも見る」は `/#plans`。
- **JS が無いとき**：今の天気・注意報・警報の帯・おいらの天気解説・週間天気予報はビルド時の値で読める。
- **偽の値で確かめる仕組みはリポに置かない**（確かめは手元のブラウザで API の応答を差し替えて行う）。

---

## 13. `/sites/`（区画紹介）アーキテクチャ

### 13.1 目的
proX 側にしかない区画紹介を自社ドメインに持ち、予約コンバージョンを自社で完結させる。CV上の課題は「サイズ区分が多く、客がどれを選べばよいか分からず離脱する」こと。これを解く導線を主目的とし、SEO集客はその入口に位置づける。

### 13.2 区分と区画の正本
- 区分は proX の部屋と同じ7区分＋ドッグラン：コンパクトW・コンパクトK・コンパクトA・スタンダードK・スタンダードA・ラージA・グランドA・ドッグラン。予約は区分（proX の部屋）を選び、区画は当日着いた順に選ぶ。
- 区分の名前・説明・目安の人数と、区画（番号・区分・広さ・位置など）の正本は、OirasApp の「場内マップの公開の版」（`src/lib/campMap.ts` の `loadCampMap()`・§12.1 #14。取り決めは App 側 `docs/spec_camp.md` §5-X・`docs/spec_hp.md` §1-B）。HP に書き写さない＝区分の表（説明の文・目安の人数）と区画の数は版から作る。各ページの本文で区分名を挙げて選び方を案内する文（「大きめの2ルームテントならラージA」など）は、そのページの文として書いてよい（区分の説明の写しにはしない）。
- 区画は46：オートサイト31（区分のコードの最後が A。ドッグランを除く）、区画サイト14（K と W）、ドッグラン1。数は版から数えて出す（`siteCounts()`）。
- 区分名はカタカナでハイフンなし（コンパクトW）。区画の呼び方は場内マップに合わせる（「1番」「サイトA」「K41」）。「オートサイト」「区画サイト」は、車を横付けできるかどうかの種類とプラン名として使う。目安の人数は「目安 1〜2名」の形で書き（`guestGuideLabel()`）、上限・定員に読める書き方をしない。

### 13.3 ページの組み立て

| ページ | 役割 | 区分の表（`SiteTypeTable`） |
|---|---|---|
| `/sites/`（ハブ） | 人数・道具・条件から区分を選ぶ。`#size`「サイズ別の目安」に区分の表 | ドッグランを除く7区分（版の並び） |
| `/sites/solo/` | ソロ | コンパクトW・K・A |
| `/sites/duo/` | デュオ・カップル | コンパクトK・A・スタンダードK・A |
| `/sites/family/` | ファミリー | コンパクトA・スタンダードA・ラージA |
| `/sites/group/` | グループ・ソログル・貸切 | ラージA・グランドA＋版に無い「貸切」の行 |
| `/sites/dogrun/` | ドッグラン | （表なし） |
| `/lightforest-map/` | 区画ごとの位置・広さ・設備（地図と一覧） | （区画の一覧が本体） |

- 区分の表はビルドのときに版から HTML に書く。列は 区分／目安の人数／説明（版の text をそのまま）。有効面積は出さない（同じ区分でも広さに幅があるため）。表の下から場内マップの一覧（`/lightforest-map/#lf-list`）へ送る。スマホ幅（sm 未満）では、説明をその行の下に全幅で出す。
- 版が読めない・形が外れたときはビルドを止める（`campMap.ts` の決まりのまま）。版に無い区分を表に出そうとしたときもビルドを止める。
- 個別区画のページは作らない（区画ごとの情報は `/lightforest-map/` にまとめる）。

### 13.4 URL構造
- `/sites/`（ハブ：人数・スタイルから選ぶ抽出UIの入口）
- `/sites/<客層>/` … `solo` / `duo` / `family` / `group` / `dogrun`
- 属性（電源・ハンモック・連結など）は独立URLにしない（薄ページ回避）。例外はドッグラン＝検索熱と差別化で独立1ページ。区画を区分や車の横付けで絞り込むのは場内マップの一覧（`/lightforest-map/`）。
- 旧構想の `/sites/<区画>`・`/sites/<attr>` は廃止（客層で束ね、個別区画はページ化しない方針へ転換）。

---

## 14. ページの役割と条件の正本

HP改修（2026-11）で決めた方針。各ページの改修は本節を参照して行う。作業待ちのものは §10.4。

### 14.1 2トップ

- `/` はライトフォレストのトップ、`/deep/` はディープフォレストのトップ。それぞれ、その森に泊まりたい人に向けて、そこで過ごす時間を伝える。
- 二つの違いは樹種や設備の多少ではなく、どんな人に、どう森を使ってほしいかという運営思想にある。ライトは林間キャンプ場。ディープは、運営者が林業を営む森を、静けさや暗さ、不便さも含めて野営を楽しみたい人に開放しているフィールド。
- ライトのトップでディープを詳しく紹介しない（意図した構成）。トップに二つの森の比較ブロックを置かない。両トップの前に総合の入口を設けない。
- 改善案は次の2点で判断する：
  - 初見の人が「今どちらの森を見ているか」をつかめるか
  - 野営を求める人が「もう一方に自分の求める森がある」と気づけるか

### 14.2 ページの役割

- キャンプ場を選ぶページ：`/`、`/deep/`、`/stay-light/`、`/stay-deep/`、`/sites/` と `/sites/` 配下の客層ページ（solo・duo・family・group・dogrun）、`/lightforest-map/`、`/forest-day/`、`/firewood/`、`/residents/`、`/seasons/`
- 泊まると決めた人が読む利用案内：`/light-guide/`、`/deep-guide/`、`/reservation-guide/`、`/faq/`、`/policy/`、`/shop/`、`/rental/`、`/passport/`、`/access/`
- そのほかのページ：`/now/`、`/camera/`、`/forest-daily/`（森のいまと記録）、`/news/`（お知らせ）、`/about/`、`/oiras/`、`/media/`、`/contact/`（運営と関係者）、`/map/`（周辺案内）

### 14.3 書き方の原則

- 選ぶページには、例外・禁止事項・細かい価格を書かない。利用案内へのリンクを置く。
- 1つの条件は1か所（§14.4 の正本ページ）にだけ書く。ほかのページは短い一言とリンクにとどめる。
- 情報は消さずに移す。あるページから情報を外すときは、受け持つページに先に書いてから外す。
- そのほかのページには条件を書かず、§14.4 の正本ページへリンクする。`/news/` は、行事の開催日時・参加条件など「その年のこと」を書く場所とし、ほかのページ（`/seasons/` など）からはここへ案内する。

### 14.4 条件ごとの正本ページ

| 条件 | 正本ページ |
|---|---|
| アーリーチェックインの例外（連休の中日、場内に1つだけのサイトなど） | `/light-guide/` |
| 臨時休業・当日予約の電話 | `/policy/#terms-6`（利用規約 第6条。両方の森に共通） |
| 携帯の電波状況 | `/light-guide/` |
| ライトの設備（シャワーの有無など） | `/light-guide/` |
| ディープの受付と、年間パスポートの方の直行の例外 | `/deep-guide/` |
| 料金の計算式（人数料金＋サイト料金＋オプション） | `/reservation-guide/` |
| ネット予約の締切（プランごと） | `/reservation-guide/#deadline` |
| 会員登録のメリット | `/reservation-guide/#member` |
| 予約の変更のしかた | `/reservation-guide/#change` |
| 生ビールの価格・提供時間 | `/shop/` |
| 生き物と安全（熊・スズメバチ・イノシシなど） | `/faq/#nature` |
| 虫・生き物の時期 | `/seasons/` |
| 虫とりの決まり（持ち帰りなど） | `/light-guide/#insects` |
| 直火 | §11.1 のとおり（変更なし） |
| キャンセル | `/policy/` |

### 14.5 選ぶ・比べる所の見た目と、標準の形

選ぶ・比べる所の形（枠線・淡い緑の面・ゴシックなど）は、どのページでも `docs/tone_guide.md` §12 に従う。予約ガイドだけの例外ではない。

読む所の形も、`/reservation-guide/` で始めた形を、下の「今のままにするページ」を除く全ページの標準の形とする：本文の書体はゴシック（明朝は帯の題と、節の大きな見出し）、手順は丸い番号と縦の線、要点は淡い緑の面にまとめる、文章の幅を止める、節の切り替えはタブ、見出しとタブにアイコン。形と部品は `docs/tone_guide.md` §12、色の値は `src/styles/global.css` の `--ui-` が正本（緑は `--ui-accent` の1つに揃える）。ページの中に色を直に書かない。

ページの頭：頭に大きな写真があるページは、その写真を残す（画面いっぱいの写真で世界観を作っている `/firewood/`・`/oiras/`・`/residents/`、頭の写真が選ぶための中身になっている `/sites/` と客層ページ、題のすぐ下に大きな写真が続く `/seasons/`、写真と今の天気を重ねた `/now/`）。頭に大きな写真が無いページには、低い写真の帯と題を置く。

今のままにするページ：`/`、`/deep/`、`/deep-guide/`、`/stay-deep/`。共通のスタイルを変えるときは、この4ページの見た目が変わらないことを確かめる。
