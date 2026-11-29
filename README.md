# minase-chushogi-ui

`@stepney141/minase-chushogi-ui` は、開発用 GUI の `minase-gui` とブラウザ対局アプリの `minase-chushogi-wasm` が共有する中将棋の画面部品である。
盤、棋譜、評価値グラフ、探索情報、対局の状態、接続ログ、開始局面の編集のほか、規則の表、日英の文言、CSS、駒の画像を収める。

## GitHub からの取り込み

アプリの `package.json` に次の依存を追加し、取り込むコミットを40桁の SHA で指定する。
npm のレジストリには公開せず、パッケージの `version` は `0.0.0` のままとする。

```json
"@stepney141/minase-chushogi-ui": "github:stepney141/minase-chushogi-ui#<40桁のSHA>"
```

盤の描画に使う `shogiground` は `^0.10.3`、評価値グラフに使う Chart.js（`chart.js`）は `^4.5.1` を `peerDependencies` で指定しているので、アプリがそれぞれの範囲に合う版を自分の依存として入れる。
Vite の `resolve.dedupe` にも `shogiground` と `chart.js` を指定し、`npm link` で同時に編集するときも、アプリと共通部品が同じ実体を使うようにする。

```ts
resolve: { dedupe: ["shogiground", "chart.js"] },
```

## アプリの入口で読み込むもの

言語を決めるだけのモジュールを作り、アプリの入口の最初の `import` に置く。
そのモジュールで `@stepney141/minase-chushogi-ui/i18n` の `setLanguage` を1回だけ呼ぶ。
規則の表などはモジュールの評価中に文言を求めるため、入口の本文で言語を決めると静的な `import` の評価に間に合わない。
言語を設定する前に `language()` や `tr()` を呼ぶと例外になり、同じ言語でも2回目の `setLanguage` は例外になる。
URL やブラウザの設定を使って言語を選ぶ場合も、その判断はアプリが行う。

CSS もアプリの入口で読み込む。

```ts
import "./language";
import "@stepney141/minase-chushogi-ui/styles.css";
```

盤を作る `@stepney141/minase-chushogi-ui/board` の `createBoardView` には、第4引数に移動先を照会する関数 `DestinationQuery` を渡す。
関数は SFEN の盤面部分とクリックした升名（例: `5f`）を受け取り、移動先の升名の一覧を `Promise<readonly string[]>` で返す。
必要なら第5引数に盤の入力を処理する `BoardInputHandlers` を渡す。

`@stepney141/minase-chushogi-ui/board-panel` の `createBoardPanel` を使う場合も、第4引数に同じ `DestinationQuery` を渡す。
パネルがその関数を `createBoardView` に渡す。

開始局面を編集する場合は、パネルの `editPosition` または `@stepney141/minase-chushogi-ui/position-editor` の `createPositionEditor` に渡すオプションの `preview` に、`PositionPreviewQuery` を指定する。
この型は `@stepney141/minase-chushogi-ui/position-preview` から読み込める。
関数は起点の SFEN、USI の着手列、規則の指定文字列を受け取り、着手を適用した後の局面の SFEN（`sfen`）と着手ごとの盤面の列（`boards`）を `Promise<PositionPreview>` で返す。

## TypeScript とインストールの条件

パッケージは TypeScript のソースをそのまま配るため、取り込む側の TypeScript がアプリと同じ設定でソースを検査する。
共通部品がまだ満たしていない型検査の条件はアプリで先に有効にせず、パッケージ側を先に対応させる。
`skipLibCheck` は型定義ファイルにしか効かず、パッケージの `.ts` に出るエラーは省けない。

パッケージの `scripts` には `typecheck` と `test` だけを置く。
`build`、`prepare`、`prepack`、`preinstall`、`install`、`postinstall` や `workspaces` を追加すると、npm が git の依存を取り込むときにパッケージの開発用の依存をインストールし、用意されたスクリプトを実行する。
取り込む側の `npm ci` にこの処理を持ち込まないため、これらは置かない。

## 手元での同時編集と SHA の更新

1. 共通リポジトリを `~/board-games/minase-chushogi-ui` に clone し、共通リポジトリで `npm ci` と `npm link` を実行する。
2. アプリで `npm link @stepney141/minase-chushogi-ui` を実行する。この操作では `package.json` と `package-lock.json` は変わらない。
3. 共通リポジトリを修正し、アプリの Vite 開発サーバーで確かめる。古い内容が表示される場合は、`--force` を付けて起動し直す。
4. 共通リポジトリの変更をコミットして push し、CI が通ったコミットの40桁の SHA を控える。
5. アプリで `npm ci` を実行してリンクを外し、`npm install '@stepney141/minase-chushogi-ui@github:stepney141/minase-chushogi-ui#<SHA>'` でそのコミットを取り込む。
6. アプリの `package.json` の指定と、`package-lock.json` の `node_modules/@stepney141/minase-chushogi-ui` の `resolved` の末尾が同じ SHA であることを確かめ、2つのファイルを同じコミットに入れる。
7. リンクを外した状態で `npm ci` を実行し、その状態で合否を判定する。

リンクしたままでは、配布物に含まれないファイルや共通リポジトリの開発用の依存が使われ、取り込みに不備があっても検査が通ることがある。
手元のディレクトリを指す `file:` の依存は、Docker のビルドや GitHub Pages への配備で解決できないので `package.json` に保存しない。

## ライセンス

コードと CSS には GPL-3.0-or-later が適用される。GPL-3.0 の本文は [LICENSE](LICENSE) にある。
`pieces/` の駒の画像には CC BY-SA 4.0 が適用される。作者と出典は[駒のライセンス文](pieces/ryoko_1kanji/LICENSE.md)に記載している。
`package.json` の SPDX 式 `(GPL-3.0-or-later AND CC-BY-SA-4.0)` はパッケージに両方のライセンスが適用されるファイルが入っていることを示し、個々のファイルが二重ライセンスであることを意味しない。
