// The 72 kō, Japan's micro-seasons of about five days each, with the usual starting dates.
// The exact days shift by one either way from year to year; this table follows the common calendar.

export const KOU = [
  [2, 4, '東風解凍', 'East wind melts the ice'], [2, 9, '黄鶯睍睆', 'Bush warblers start singing in the mountains'], [2, 14, '魚上氷', 'Fish emerge from the ice'],
  [2, 19, '土脉潤起', 'Rain moistens the soil'], [2, 24, '霞始靆', 'Mist starts to linger'], [3, 1, '草木萌動', 'Grass sprouts, trees bud'],
  [3, 6, '蟄虫啓戸', 'Hibernating insects surface'], [3, 11, '桃始笑', 'First peach blossoms'], [3, 16, '菜虫化蝶', 'Caterpillars become butterflies'],
  [3, 21, '雀始巣', 'Sparrows start to nest'], [3, 26, '櫻始開', 'First cherry blossoms'], [3, 31, '雷乃発声', 'Distant thunder'],
  [4, 5, '玄鳥至', 'Swallows return'], [4, 10, '鴻雁北', 'Wild geese fly north'], [4, 15, '虹始見', 'First rainbows'],
  [4, 20, '葭始生', 'First reeds sprout'], [4, 25, '霜止出苗', 'Last frost, rice seedlings grow'], [4, 30, '牡丹華', 'Peonies bloom'],
  [5, 5, '蛙始鳴', 'Frogs start singing'], [5, 10, '蚯蚓出', 'Worms surface'], [5, 15, '竹笋生', 'Bamboo shoots sprout'],
  [5, 21, '蚕起食桑', 'Silkworms start feasting on mulberry leaves'], [5, 26, '紅花栄', 'Safflowers bloom'], [5, 31, '麦秋至', 'Wheat ripens and is harvested'],
  [6, 6, '蟷螂生', 'Praying mantises hatch'], [6, 11, '腐草為螢', 'Rotten grass becomes fireflies'], [6, 16, '梅子黄', 'Plums turn yellow'],
  [6, 21, '乃東枯', 'Self-heal withers'], [6, 27, '菖蒲華', 'Irises bloom'], [7, 2, '半夏生', 'Crow-dipper sprouts'],
  [7, 7, '温風至', 'Warm winds blow'], [7, 12, '蓮始開', 'First lotus blossoms'], [7, 17, '鷹乃学習', 'Hawks learn to fly'],
  [7, 23, '桐始結花', 'Paulownia trees produce seeds'], [7, 29, '土潤溽暑', 'Earth is damp, air is humid'], [8, 3, '大雨時行', 'Great rains sometimes fall'],
  [8, 8, '涼風至', 'Cool winds blow'], [8, 13, '寒蝉鳴', 'Evening cicadas sing'], [8, 18, '蒙霧升降', 'Thick fog descends'],
  [8, 23, '綿柎開', 'Cotton flowers bloom'], [8, 28, '天地始粛', 'Heat starts to die down'], [9, 2, '禾乃登', 'Rice ripens'],
  [9, 8, '草露白', 'Dew glistens white on grass'], [9, 13, '鶺鴒鳴', 'Wagtails sing'], [9, 18, '玄鳥去', 'Swallows leave'],
  [9, 23, '雷乃収声', 'Thunder ceases'], [9, 28, '蟄虫坏戸', 'Insects hole up underground'], [10, 3, '水始涸', 'Farmers drain fields'],
  [10, 8, '鴻雁来', 'Wild geese return'], [10, 13, '菊花開', 'Chrysanthemums bloom'], [10, 18, '蟋蟀在戸', 'Crickets chirp around the door'],
  [10, 23, '霜始降', 'First frost'], [10, 28, '霎時施', 'Light rains sometimes fall'], [11, 2, '楓蔦黄', 'Maple leaves and ivy turn yellow'],
  [11, 7, '山茶始開', 'Camellias bloom'], [11, 12, '地始凍', 'Land starts to freeze'], [11, 17, '金盞香', 'Daffodils bloom'],
  [11, 22, '虹蔵不見', 'Rainbows hide'], [11, 27, '朔風払葉', 'North wind blows the leaves from the trees'], [12, 2, '橘始黄', 'Tachibana citrus leaves start to turn yellow'],
  [12, 7, '閉塞成冬', 'Cold sets in, winter begins'], [12, 12, '熊蟄穴', 'Bears start hibernating in their dens'], [12, 16, '鱖魚群', 'Salmon gather and swim upstream'],
  [12, 21, '乃東生', 'Self-heal sprouts'], [12, 26, '麋角解', 'Deer shed antlers'], [12, 31, '雪下出麦', 'Wheat sprouts under snow'],
  [1, 5, '芹乃栄', 'Parsley flourishes'], [1, 10, '水泉動', 'Springs thaw'], [1, 15, '雉始雊', 'Pheasants start to call'],
  [1, 20, '款冬華', 'Butterburs bud'], [1, 25, '水沢腹堅', 'Ice thickens on streams'], [1, 30, '鶏始乳', 'Hens start laying eggs'],
].map(([month, day, kanji, english], index) => ({ index, month, day, kanji, english }));

/** The micro-season a date falls in. */
export function kouFor(date) {
  const md = (date.getMonth() + 1) * 100 + date.getDate();
  const key = k => k.month * 100 + k.day;
  let best = null;
  for (const k of KOU) if (key(k) <= md && (!best || key(k) > key(best))) best = k;
  // before 5 January: still the last kō of the previous year that has begun (31 December's)
  return best || KOU.reduce((a, b) => (key(b) > key(a) ? b : a));
}
