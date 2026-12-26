# 風景の見本帳

![4月の宮城・静岡・鳥取・広島を同じ設定で並べた絵。上段は以前の挿絵、下段は描き直した挿絵](landscapes.jpg)

毎月見慣れた場所を開くとき、海岸線が反転したり建物が入れ替わったりすると、同じ場所だと感じにくくなります。そこで大きな構図を場所と「別の構図」の番号で決めました。季節や時刻は葉の色、雪、雲、水の反射や窓の灯りに表れます。絵は端末内の Canvas で描きます。

## 絵を見比べる

リポジトリのルートで依存パッケージを準備してから次のコマンドを実行します。

```sh
node scripts/gallery/build.mjs
open .runtime/art-book/landscapes.html
```

一つの HTML ファイルで開けます。日記やエージェントへの接続はありません。絵を押すと拡大できます。

- 「日本」で47都道府県を月と時刻を揃えて見比べられます。
- 「世界」で国・地域を選ぶと、国全体の風景に続いて州や県などの候補が並びます。
- 「季節と光」では絵の種類を選び、春夏秋冬、雨季、乾季、常緑に、朝、昼、夕暮れ、夜を掛け合わせた28通りを確認できます。比較のために季節を指定しているので、現地で自動設定されない組み合わせも含みます。
- 「いつもの湖」には場所を設定していない日の四季を並べました。

以前の版も見たい場合は、比較するソースのディレクトリを渡します。次の例では変更前の版を一時ディレクトリに取り出します。「変更前を見る」で同じ選択条件に切り替えられます。

```sh
mkdir -p .runtime
previous=$(mktemp -d .runtime/reference.XXXXXX)
git archive e775c0d src server | tar -xf - -C "$previous"
node scripts/gallery/build.mjs "$previous"
```

## 風景ごとの見どころ

| 風景 | 描き分け |
| --- | --- |
| 海岸 | 同じ海でも小島、湾、岩壁、火山の形を変えます。松の根元を岩に置き、浅瀬と沖の波を分けます。 |
| 島 | 平らな環礁、岩の湾、山のある島を描き分けます。海と浜の境にサンゴ礁や白波を置きます。 |
| 山 | 連峰と独立峰の形、山頂の雪と麓の雪を分けます。手前に沢、道、集落などを置きます。 |
| 森 | 杉林、白樺林や常緑の森を描き分けます。葉が落ちた林には細い枝と光の通り道が残ります。 |
| 都市 | 地域ごとに建物の高さと特徴的な建築を選びます。夜は月光に加えて窓と水面の灯りを残します。 |
| 町並み | 道や水路に家々を沿わせ、屋根と壁の素材を変えます。京都の塔や岡山の白壁も描きます。 |
| 砂漠 | 砂の稜線と細い風紋を重ねます。鳥取では海まで続く砂丘にして、冬には雪を残します。 |
| 草原 | ステップと熱帯の草原で木の密度や草の色を変えます。動物は一部地域に限ります。 |
| 川 | 奥で細く手前で広くなる流れの両岸に橋を架けます。橋脚と舟の接水点に影を入れます。 |
| 氷原 | 平らな頂の氷山、割れた氷、水面に映る光を分けます。 |
| 田園 | 水田、棚田、畑や牧草地を描き分けます。畦と植え付けの列を遠くほど細くします。 |
| 湖 | 湖岸の奥行きを出し、岸から湖上に延びる桟橋や帆の影を添えます。 |
| 場所のない日 | 従来の湖の構図に、春の花びら、夏の水鳥、秋の落ち葉、冬の水面などを加えました。 |

## 参考にした景色

日本政府観光局の[松島](https://www.japan.travel/en/spot/2127/)、[三保松原](https://www.japan.travel/en/spot/1303/)、[富士山の眺め](https://www.japan.travel/en/fuji-guide/views-of-fuji/)、[琵琶湖](https://www.japan.travel/en/spot/1052/)、[東尋坊](https://www.japan.travel/en/spot/1380/)、[円月島](https://www.japan.travel/en/spot/63/)、[厳島神社](https://www.japan.travel/en/world-heritage/itsukushima-shinto-shrine/)を、山や島、岩と建物の形を決める手がかりにしました。

港や湾の景色には[伊勢志摩](https://www.japan.travel/national-parks/parks/ise-shima/see-and-do/ministry-of-the-environment-yokoyama-visitor-center/)、[神戸ポートタワー](https://www.japan.travel/en/spot/1039/)、[しまなみ海道](https://www.japan.travel/en/spot/876/)、[霧島錦江湾](https://www.japan.travel/national-parks/parks/kirishima-kinkowan/explore/)を、水の表情には[沖縄のサンゴ礁](https://visitokinawajapan.com/travel-inspiration/okinawa-snorkeling-guide/)や[米国雪氷データセンターの卓状氷山の解説](https://nsidc.org/learn/cryosphere-glossary/tabular-berg)を参照しました。写真の取り込みはありません。

[地名と気候の照合方法](geography.md)もご覧ください。同じ地域でも、海辺や山あいで景色が変わります。一部の場所は同じ種類の絵を共有し、構図や細部を変えています。特定の地点から見える方角、建物の位置関係、その日の天候まで再現するものではありません。

## 描画の確認方法

Chrome がある環境で実行します。見本をまとめた JPEG と、明暗の差や描画面積をサンプリングした JSON が残ります。

```sh
node tests/art-browser.mjs
node tests/art-browser.mjs . .runtime/regions --subdivisions
node --test tests/geography.test.mjs
```

最初のコマンドでは、12風景 × 7種類の季節表現 × 4時間帯の336例、場所なしの4例、国・地域249例、都道府県47例、4構図ずつの48例、都市と川の21例を描画します。合計705例には同じ描画条件が重なる場合があります。2番目では日本以外の地域候補5,023件の既定の絵を出力します。国・地域と州・県の比較日は12月15日です。最後のコマンドでは全5,319候補の12か月分を対象に、季節、雨、積雪、構図などの設定を検査します。絵の地理的な正しさはピクセルの検査だけでは判断できません。
