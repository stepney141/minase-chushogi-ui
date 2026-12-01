# minase-chushogi-ui

`@stepney141/minase-chushogi-ui` は、開発用 GUI の `minase-gui` とブラウザ対局アプリの `minase-chushogi-wasm` が共有する中将棋の画面部品である。
盤、棋譜、評価値グラフ、探索情報、対局の状態、接続ログ、開始局面の編集のほか、規則設定、確認ダイアログ、日英の文言、CSS、駒の画像を収める。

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

アプリの入口で `@stepney141/minase-chushogi-ui/i18n` の `setLanguage` を1回だけ呼ぶ。
規則の表や各部品の文言は、それらを参照・描画する時点の言語で生成する。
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

`@stepney141/minase-chushogi-ui/board-panel` の `createBoardPanel(root, initialSfen, orientation, queryDestinations, input?, onReturnLive?)` も同じ照会関数を使う。ただし、人間の手番中にその側の駒を選んだ場合は合法手ドットのみを表示する。
`boardPanelTemplate()` が上下の対局者バー、状態見出し、終局結果、コピーボタンを含む。独立した `statusCardTemplate()` は使わず、盤面パネルを描画した後に `createStatusCard(root)` でこれらを更新する。
`bindBoardControls()` で盤の反転と過去局面からの復帰を配線し、復帰処理は第6引数 `onReturnLive` に渡す。棋譜の表示局面が変わるたびに `panel.render(kifu)` を呼ぶ。
人間対AIでは、`createBoardInput` のオプションに `onSecondStepChange: panel.renderSecondStep` を指定すると、2段階移動の案内が盤面の下に出る。

開始局面を編集する場合は、パネルの `editPosition` または `@stepney141/minase-chushogi-ui/position-editor` の `createPositionEditor` に渡すオプションの `preview` に、`PositionPreviewQuery` を指定する。
この型は `@stepney141/minase-chushogi-ui/position-preview` から読み込める。
関数は起点の SFEN、USI の着手列、規則の指定文字列を受け取り、着手を適用した後の局面の SFEN（`sfen`）と着手ごとの盤面の列（`boards`）を `Promise<PositionPreview>` で返す。
`PositionPreview.canonicalMoves` には、実戦手と解析候補の照合に使う正規化済み着手を入力順に格納する。

`./analysis` は、棋譜から解析対象を求め、探索結果をまとめて実戦手の順位を判定する関数を提供する。
`./analysis-panel` は、解析操作と結果の表示を担う。
探索情報カードと組み合わせる場合は、`searchInfoTemplate(seats, { analysis: true })` で解析欄を配置し、`createAnalysisPanel(root, handlers)` で操作を配線する。

## 規則設定と確認ダイアログ

`@stepney141/minase-chushogi-ui/rule-settings-view` の `ruleSettingsTemplate()` を詳細設定へ配置し、`createRuleSettings(root, changed)` で操作を配線する。
`initialize(value, emptyMessage)` に規則コードと、初期値が空の場合に表示する説明文を渡す。`read()` は正規化したカンマ区切りの規則コードを返す。未選択なら空文字列を返す。
`render(locked, hachuLocked)` は規則の選択だけを無効化し、個別設定の閲覧は可能なままにする。HaChuの規則に固定する必要がない画面では第2引数に `false` を渡す。
初期化、入力による変更、およびHaChu固定による自動変更では、表示の更新後に `changed()` が呼ばれる。
プリセットは `[data-rule-preset]`、基本規則は `[data-rule-option]`、追加特例は `#rule-<コード>` で選べる。

`@stepney141/minase-chushogi-ui/confirm-dialog` の `confirmDialogTemplate()` をページに1つ置き、`createConfirmDialog(root)` の戻り値を保持する。
`open({ title, description, confirmLabel, onAccept })` で表示する。承認時はダイアログを閉じてから同じタスク内で `onAccept()` を呼ぶ。取消や `close()` では呼ばない。
対局が終了・中止・異常停止へ遷移したときは、アプリから `close()` を呼ぶ。

詳細設定ダイアログには `.modal`、操作列には `.modal-actions`、タブ列やセグメント切替には `.tab-list` や `.segment-control`、小型の状態表示には `.pill` を使える。
評価値グラフをタブ内に置く場合は、そのタブを表示した直後に `EvalGraph.resize()` を呼ぶ。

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
