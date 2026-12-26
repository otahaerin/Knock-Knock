export type AnomalyType =
  | 'no_shadow'
  | 'morph_face'
  | 'second_peek'
  | 'hollow_eyes'
  | 'split_mouth'
  | 'head_tilt'
  | 'floating'
  | 'blood_tint'
  | 'behind_figure'
  | 'creeping_closer';

export const ALL_ANOMALY_TYPES: AnomalyType[] = [
  'no_shadow',
  'morph_face',
  'second_peek',
  'hollow_eyes',
  'split_mouth',
  'head_tilt',
  'floating',
  'blood_tint',
  'behind_figure',
  'creeping_closer',
];

export interface AnomalyMeta {
  title: string;
  failHint: string;
  safeMessage: string;
}

export interface CharacterProfile {
  id: string;
  name: string;
  role: string;
  image: string;
  /** Scale required on the 1:1 image to crop out its baked-in peephole ring */
  baseScale: number;
  /** Exact normalized % coordinates on the raw 1:1 image */
  faceX: number;
  faceY: number;
  eyeLeftX: number;
  eyeRightX: number;
  eyeY: number;
  eyeSize: number; // % width
  mouthX: number;
  mouthY: number;
  mouthWidth: number; // % width
  headRadiusX: number; // % for head-tilt crop
  headRadiusY: number; // % for head-tilt crop
  feetY: number; // %
  shadowWidth: number; // %
  shadowHeight: number; // %
  /** Approximate lit concrete floor tint under feet for erasing shadow */
  floorColor: string;
  /** True if the raw photograph already contains a strong natural floor shadow */
  nativeHasShadow: boolean;
  /** Side offset for behind_figure anomaly ('left' or 'right') */
  behindSide: 'left' | 'right';
  /** Zoom multiplier during matching jumpscare lunge */
  jumpscareScale: number;
  /** Copy when this character is a normal human */
  normalSafeMessage: string;
  normalFailHint: string;
  /** 10 distinct character-specific anomalies */
  anomalies: Record<AnomalyType, AnomalyMeta>;
}

export const ASSETS = {
  genkanDoor: '/src/assets/images/genkan_door_dark_1798202857187.jpg',
  sato: '/src/assets/images/corridor_normal_man_1798202855138.jpg',
  takahashi: '/src/assets/images/corridor_normal_woman_1798202858073.jpg',
  nakamura: '/src/assets/images/corridor_no_shadow_ghost_1798202859563.jpg',
  tanaka: '/src/assets/images/corridor_delivery_man_1798203268133.jpg',
  yamamoto: '/src/assets/images/corridor_old_woman_1798203269604.jpg',
  suzuki: '/src/assets/images/corridor_student_girl_1798203269698.jpg',
  watanabe: '/src/assets/images/corridor_nurse_woman_1798203271558.jpg',
  kobayashi: '/src/assets/images/corridor_landlord_man_1798203271806.jpg',
  ito: '/src/assets/images/corridor_child_boy_1798203272058.jpg',
} as const;

export const CHARACTERS: CharacterProfile[] = [
  {
    id: 'sato',
    name: '佐藤',
    role: '会社員',
    image: ASSETS.sato,
    baseScale: 1.38,
    faceX: 50.0,
    faceY: 38.0,
    eyeLeftX: 48.7,
    eyeRightX: 51.3,
    eyeY: 37.3,
    eyeSize: 1.65,
    mouthX: 50.0,
    mouthY: 39.8,
    mouthWidth: 3.1,
    headRadiusX: 3.9,
    headRadiusY: 4.8,
    feetY: 78.2,
    shadowWidth: 26,
    shadowHeight: 11,
    floorColor: 'rgba(126, 134, 126, 0.72)',
    nativeHasShadow: true,
    behindSide: 'left',
    jumpscareScale: 5.2,
    normalSafeMessage: '佐藤さんだった。コンビニ袋を受け取り、静かに帰った。',
    normalFailHint: '足元に濃い影があり、顔にも異変はなかった。普通の会社員だった。',
    anomalies: {
      no_shadow: {
        title: '影が消えている',
        failHint: '蛍光灯の下に立っているのに、足元の影だけがなかった。',
        safeMessage: '紙袋の擦れる音とともに、気配が消えた。',
      },
      morph_face: {
        title: '時間が経つと気配が硬直する',
        failHint: '少し待っていると呼吸が完全に止まり、照明の落ち方と視線が冷たく変わった。',
        safeMessage: 'ドアの向こうで低く唸り、やがて静かになった。',
      },
      second_peek: {
        title: '二度目に覗くと迫ってくる',
        failHint: '違和感のあとにもう一度覗けば、レンズに張り付く顔が見えた。',
        safeMessage: '金属ドアを引っ掻く音が止んだ。',
      },
      hollow_eyes: {
        title: '両目が真っ黒に陥没している',
        failHint: 'よく見ると、両目が底のない黒い穴になっていた。',
        safeMessage: '空っぽの視線が遠ざかっていった。',
      },
      split_mouth: {
        title: '口元が異常に開いている',
        failHint: '佐藤の口が人の限界を超えて黒く裂けていた。',
        safeMessage: '湿った呼吸音が廊下の奥へ消えた。',
      },
      head_tilt: {
        title: '首が不自然な角度に折れている',
        failHint: '体は真っ直ぐなのに、首だけが異常に傾いていた。',
        safeMessage: '骨が鳴るような音のあと、静寂が戻った。',
      },
      floating: {
        title: '足が床から浮いている',
        failHint: 'スニーカーがコンクリートの床から浮き上がっていた。',
        safeMessage: '足音一つ立てず、気配だけが消えた。',
      },
      blood_tint: {
        title: '廊下が異常な血赤色に変色',
        failHint: '蛍光灯の光が血のように赤く濁っていた。',
        safeMessage: '明かりがジリジリと鳴り、元の暗さに戻った。',
      },
      behind_figure: {
        title: '背後に別の人影がいる',
        failHint: '佐藤のすぐ後ろの暗がりに、もう一人の影が立っていた。',
        safeMessage: '二つの足音が重なりながら遠ざかった。',
      },
      creeping_closer: {
        title: '覗くたびにドアへ近づく',
        failHint: '目を離さず見ていると、少しずつドアに詰め寄ってきていた。',
        safeMessage: 'レンズのすぐ外で止まり、やがて離れていった。',
      },
    },
  },
  {
    id: 'takahashi',
    name: '高橋',
    role: '隣の住人',
    image: ASSETS.takahashi,
    baseScale: 1.44,
    faceX: 50.3,
    faceY: 35.8,
    eyeLeftX: 48.9,
    eyeRightX: 51.6,
    eyeY: 34.8,
    eyeSize: 1.65,
    mouthX: 50.3,
    mouthY: 37.8,
    mouthWidth: 3.1,
    headRadiusX: 3.8,
    headRadiusY: 4.8,
    feetY: 76.2,
    shadowWidth: 25,
    shadowHeight: 10,
    floorColor: 'rgba(130, 134, 128, 0.72)',
    nativeHasShadow: true,
    behindSide: 'right',
    jumpscareScale: 5.2,
    normalSafeMessage: '隣の高橋さんだった。穏やかに挨拶して戻っていった。',
    normalFailHint: '足元の影も表情も自然だった。普通の隣人だった。',
    anomalies: {
      no_shadow: {
        title: '足元の影がない',
        failHint: '高橋さんの足元に、あるはずの影が存在しなかった。',
        safeMessage: '手すり越しに気配がすっと薄れた。',
      },
      morph_face: {
        title: '顔が徐々に歪んでいく',
        failHint: 'しばらく見ていると、微笑んでいた顔が別物のように崩れた。',
        safeMessage: 'くすくすという声が遠くへ消えた。',
      },
      second_peek: {
        title: '二度目でドアに張り付く',
        failHint: '一度目は普通でも、二度目に覗くと顔が間近にあった。',
        safeMessage: 'ガラスの向こうの吐息が止まった。',
      },
      hollow_eyes: {
        title: '瞳が黒く落ち込んでいる',
        failHint: '優しい目ではなく、真っ黒な窪みがこちらを見ていた。',
        safeMessage: '暗い視線がようやく外れた。',
      },
      split_mouth: {
        title: '口が異様に大きく裂けている',
        failHint: 'トートバッグを持つ手は普通でも、口元が不自然に裂けていた。',
        safeMessage: '乾いた笑い声だけが廊下に残った。',
      },
      head_tilt: {
        title: '首だけが横に折れている',
        failHint: '肩は水平なのに、首だけが不気味な角度に曲がっていた。',
        safeMessage: 'ぎこちない足取りで遠ざかっていった。',
      },
      floating: {
        title: '床から数センチ浮いている',
        failHint: '黒い靴が床に接地していなかった。',
        safeMessage: '音もなく階段のほうへ消えていった。',
      },
      blood_tint: {
        title: '視界が赤い闇に沈んでいる',
        failHint: '廊下全体が不自然な暗赤色に染まっていた。',
        safeMessage: '異様な色がゆっくりと引いていった。',
      },
      behind_figure: {
        title: '肩の後ろに余計な人影',
        failHint: '高橋さんの背後に、背の高い暗い影が寄り添っていた。',
        safeMessage: '後ろの影だけが先に廊下から消えた。',
      },
      creeping_closer: {
        title: '無言で少しずつ近づいてくる',
        failHint: '瞬きのたびに、顔がドアスコープへ迫ってきていた。',
        safeMessage: '一歩ずつ下がる音が暗がりへ消えた。',
      },
    },
  },
  {
    id: 'nakamura',
    name: '中村',
    role: '無口な住人',
    image: ASSETS.nakamura,
    baseScale: 1.4,
    faceX: 50.1,
    faceY: 41.2,
    eyeLeftX: 48.8,
    eyeRightX: 51.4,
    eyeY: 40.3,
    eyeSize: 1.65,
    mouthX: 50.1,
    mouthY: 42.6,
    mouthWidth: 3.1,
    headRadiusX: 4.0,
    headRadiusY: 5.0,
    feetY: 73.2,
    shadowWidth: 23,
    shadowHeight: 9.5,
    floorColor: 'rgba(130, 128, 114, 0.72)',
    nativeHasShadow: false,
    behindSide: 'left',
    jumpscareScale: 5.0,
    normalSafeMessage: '上の階の中村さんだった。会釈だけして静かに帰った。',
    normalFailHint: '無表情だったが足元に影があった。ただの無口な住人だった。',
    anomalies: {
      no_shadow: {
        title: '足元の影が一切ない',
        failHint: '明るい廊下にいるのに、影だけが綺麗に消えていた。',
        safeMessage: '白い床だけを残し、姿が消えた。',
      },
      morph_face: {
        title: '見続けると表情が崩壊する',
        failHint: 'じっと覗いているうちに、その顔が恐ろしく変貌した。',
        safeMessage: '静まり返った廊下から気配が消えた。',
      },
      second_peek: {
        title: '再び覗くと至近距離にいる',
        failHint: '一度目の瞬きのあと、もう一度確認する必要があった。',
        safeMessage: 'ドアを撫でる音がふっと途切れた。',
      },
      hollow_eyes: {
        title: '両目が黒い穴になっている',
        failHint: '目の奥に光がなく、黒い空洞だけが並んでいた。',
        safeMessage: '気味の悪い視線が暗闇に溶けた。',
      },
      split_mouth: {
        title: '無表情のまま口だけ裂けている',
        failHint: '顔色一つ変えず、口だけが縦横に大きく開いていた。',
        safeMessage: 'かすかな息遣いが遠くへ消えた。',
      },
      head_tilt: {
        title: '首の角度が異常に傾いている',
        failHint: '直立した胴体の上で、頭だけが折れるほど曲がっていた。',
        safeMessage: '不自然な姿がそのまま廊下の奥へ消えた。',
      },
      floating: {
        title: '両足が宙に浮いている',
        failHint: 'コートの下の黒い靴が、床から完全に離れていた。',
        safeMessage: '床に触れぬまま、すっと離れていった。',
      },
      blood_tint: {
        title: '廊下が異質な赤色に染まっている',
        failHint: '明かりが血のような色味に狂っていた。',
        safeMessage: 'ノイズが収まり、異常な色が薄れた。',
      },
      behind_figure: {
        title: '背後の廊下にもう一人いる',
        failHint: '中村のすぐ背後に、暗い誰かが覗き込んでいた。',
        safeMessage: '重なった二つの影が静かに消えた。',
      },
      creeping_closer: {
        title: '見るたび距離を詰めてくる',
        failHint: '静かに立っているように見えて、少しずつ迫ってきていた。',
        safeMessage: '気配だけがゆっくりと後ろへ引いた。',
      },
    },
  },
  {
    id: 'tanaka',
    name: '田中',
    role: '配達員',
    image: ASSETS.tanaka,
    baseScale: 1.38,
    faceX: 50.6,
    faceY: 36.2,
    eyeLeftX: 49.4,
    eyeRightX: 51.9,
    eyeY: 35.5,
    eyeSize: 1.55,
    mouthX: 50.6,
    mouthY: 37.9,
    mouthWidth: 3.0,
    headRadiusX: 3.6,
    headRadiusY: 4.5,
    feetY: 80.6,
    shadowWidth: 24,
    shadowHeight: 9.5,
    floorColor: 'rgba(130, 134, 126, 0.72)',
    nativeHasShadow: true,
    behindSide: 'right',
    jumpscareScale: 5.5,
    normalSafeMessage: '配達の田中さんだった。荷物を受け取ると礼儀正しく帰った。',
    normalFailHint: '帽子も荷物も影もすべて正常だった。本物の配達員だった。',
    anomalies: {
      no_shadow: {
        title: '配達員の影が消えている',
        failHint: '靴の下に濃い影がなかった。配達員ではなかった。',
        safeMessage: '段ボールを抱えたまま気配が消えた。',
      },
      morph_face: {
        title: '時間差で顔が異形に変わる',
        failHint: '数秒待つと、帽子の下の顔がどす黒く変貌した。',
        safeMessage: '「置き配にします」と低い声が響いた。',
      },
      second_peek: {
        title: '二度目に覗くとレンズ前にいる',
        failHint: 'ドアの引っ掻き音のあと、再び覗いていれば正体が分かった。',
        safeMessage: 'ドアノブをガチャつく音が止んだ。',
      },
      hollow_eyes: {
        title: '帽子の奥の両目が真っ黒',
        failHint: 'キャップの陰の目が、完全に黒い窪みに変わっていた。',
        safeMessage: '虚ろな視線が廊下の端へ消えた。',
      },
      split_mouth: {
        title: '顎が外れたように口が開いている',
        failHint: '無言の配達員の口が、不自然に大きく裂け開いていた。',
        safeMessage: '荷物を引きずる音が遠ざかっていった。',
      },
      head_tilt: {
        title: '首が異常な角度に曲がっている',
        failHint: '荷物を水平に抱えたまま、首だけが真横へ折れていた。',
        safeMessage: 'かたい靴音がゆっくり遠ざかった。',
      },
      floating: {
        title: '靴が床から浮いている',
        failHint: '荷物を持ったまま、足元が宙に浮いていた。',
        safeMessage: '足音もなく気配が途絶えた。',
      },
      blood_tint: {
        title: '廊下が不自然な血赤色',
        failHint: '白い蛍光灯が異様な赤みに変質していた。',
        safeMessage: 'ノイズ混じりの光が静まった。',
      },
      behind_figure: {
        title: '背後に別の何かが立っている',
        failHint: '配達員の後ろから、もう一人の影が見下ろしていた。',
        safeMessage: '廊下の奥に黒い影が吸い込まれた。',
      },
      creeping_closer: {
        title: '瞬きするたび距離が縮まる',
        failHint: '荷物を持った姿が、少しずつドアに迫ってきていた。',
        safeMessage: 'ドアの前の重たい気配が離れた。',
      },
    },
  },
  {
    id: 'yamamoto',
    name: '山本',
    role: '大家の老婆',
    image: ASSETS.yamamoto,
    baseScale: 1.42,
    faceX: 49.5,
    faceY: 38.0,
    eyeLeftX: 47.9,
    eyeRightX: 51.1,
    eyeY: 37.2,
    eyeSize: 1.75,
    mouthX: 49.6,
    mouthY: 40.2,
    mouthWidth: 3.3,
    headRadiusX: 4.3,
    headRadiusY: 5.2,
    feetY: 82.0,
    shadowWidth: 22,
    shadowHeight: 8.5,
    floorColor: 'rgba(116, 122, 118, 0.72)',
    nativeHasShadow: true,
    behindSide: 'right',
    jumpscareScale: 4.8,
    normalSafeMessage: '大家の山本さんだった。鍵の確認だけ済ませて帰っていった。',
    normalFailHint: '眼鏡越しも足元の影も普通だった。ただの大家さんだった。',
    anomalies: {
      no_shadow: {
        title: '老婆の足元に影がない',
        failHint: '手元の鍵は光っているのに、足元の影だけがなかった。',
        safeMessage: '鍵束の鳴る音がふっと消えた。',
      },
      morph_face: {
        title: '時間経過で顔が崩れ落ちる',
        failHint: 'しばらく見ていると、穏やかな顔が恐ろしく歪み始めた。',
        safeMessage: 'かすれた咳払いが暗がりへ遠ざかった。',
      },
      second_peek: {
        title: '二度目でドアに顔が張り付く',
        failHint: 'もう一度覗き直せば、眼鏡の奥の異様な顔が見えた。',
        safeMessage: 'ドアを撫でる乾いた音が止まった。',
      },
      hollow_eyes: {
        title: '眼鏡の奥が真っ黒な穴',
        failHint: 'レンズの向こうの目が、黒くくり抜かれたようになっていた。',
        safeMessage: '冷たい視線がようやく消えた。',
      },
      split_mouth: {
        title: '口元が頬まで裂けている',
        failHint: '優しい口元が、いびつで暗い裂け目に変わっていた。',
        safeMessage: 'くぐもった笑い声が階段へ消えた。',
      },
      head_tilt: {
        title: '首が限界を超えて傾いている',
        failHint: '鍵を握る手は動かず、頭だけが不気味に倒れていた。',
        safeMessage: 'ゆっくりと引きずる音が離れた。',
      },
      floating: {
        title: '布靴が床から浮いている',
        failHint: '小さな老婆の足が、コンクリートの床から離れていた。',
        safeMessage: '静寂のなか、影もなく消えていった。',
      },
      blood_tint: {
        title: '廊下が赤黒く染まっている',
        failHint: '鉄柵も壁も異常な血赤色に沈んでいた。',
        safeMessage: '赤い靄がすっと消え去った。',
      },
      behind_figure: {
        title: '後ろに背の高い人影がある',
        failHint: '山本さんの背後の暗闇に、別の誰かが立っていた。',
        safeMessage: '二つの気配が階段の下へ消えた。',
      },
      creeping_closer: {
        title: '覗くほど顔が近づいてくる',
        failHint: '数秒のうちに、老婆がドアの目の前まで迫っていた。',
        safeMessage: '鍵の鳴る音がゆっくり遠ざかった。',
      },
    },
  },
  {
    id: 'suzuki',
    name: '鈴木',
    role: '女子高生',
    image: ASSETS.suzuki,
    baseScale: 1.42,
    faceX: 50.5,
    faceY: 35.2,
    eyeLeftX: 49.0,
    eyeRightX: 51.9,
    eyeY: 34.4,
    eyeSize: 1.65,
    mouthX: 50.5,
    mouthY: 37.3,
    mouthWidth: 3.1,
    headRadiusX: 3.9,
    headRadiusY: 4.9,
    feetY: 83.2,
    shadowWidth: 26,
    shadowHeight: 11,
    floorColor: 'rgba(130, 136, 128, 0.72)',
    nativeHasShadow: true,
    behindSide: 'left',
    jumpscareScale: 5.1,
    normalSafeMessage: '下の階の鈴木さんだった。忘れ物を確認して小走りで戻った。',
    normalFailHint: '制服もカバンも影も普通だった。ただの女子高生だった。',
    anomalies: {
      no_shadow: {
        title: 'ローファーの下に影がない',
        failHint: '明るい廊下なのに、足元の影だけが綺麗に消えていた。',
        safeMessage: 'カバンの金具の音が遠くへ消えた。',
      },
      morph_face: {
        title: '時間が経つと顔が歪む',
        failHint: 'じっと見ていると、普通の顔が一瞬で崩れ落ちた。',
        safeMessage: '低い呟き声が止まり、静かになった。',
      },
      second_peek: {
        title: '二度目でレンズいっぱいの顔',
        failHint: '一度目の違和感のあと、もう一度覗き直す必要があった。',
        safeMessage: '爪がガラスを叩く音がやんだ。',
      },
      hollow_eyes: {
        title: '黒目が消え暗黒の窪み',
        failHint: '整った顔の中で、両目だけが深い闇になっていた。',
        safeMessage: '見つめ続ける気配が消え去った。',
      },
      split_mouth: {
        title: '口が異様に大きく開いている',
        failHint: '静かに立つ制服姿のまま、口だけが真っ黒に裂けていた。',
        safeMessage: '不気味な息音が廊下に吸い込まれた。',
      },
      head_tilt: {
        title: '首だけが横に折れ曲がっている',
        failHint: '肩に流れる黒髪とともに、首が異常な角度に倒れていた。',
        safeMessage: 'ローファーの音が途切れ途切れに離れた。',
      },
      floating: {
        title: 'つま先が床から浮いている',
        failHint: '茶色いローファーが床についていなかった。',
        safeMessage: '足音一つ鳴らさずに消えていった。',
      },
      blood_tint: {
        title: '蛍光灯と壁が血赤色',
        failHint: '白い廊下全体が禍々しい赤黒さに染まっていた。',
        safeMessage: '赤い照り返しがゆっくり引いた。',
      },
      behind_figure: {
        title: '肩越しに別の人影が覗く',
        failHint: '鈴木さんのすぐ後ろに、見知らぬ黒い影が立っていた。',
        safeMessage: '背後の影がゆっくり奥へ退いた。',
      },
      creeping_closer: {
        title: '瞬くたびに距離を詰める',
        failHint: '目を離さないうちに、すぐ目の前まで迫っていた。',
        safeMessage: '制服の擦れる音が遠ざかっていった。',
      },
    },
  },
  {
    id: 'watanabe',
    name: '渡辺',
    role: '夜勤の看護師',
    image: ASSETS.watanabe,
    baseScale: 1.4,
    faceX: 50.6,
    faceY: 36.2,
    eyeLeftX: 49.1,
    eyeRightX: 52.0,
    eyeY: 35.4,
    eyeSize: 1.65,
    mouthX: 50.6,
    mouthY: 38.1,
    mouthWidth: 3.1,
    headRadiusX: 3.8,
    headRadiusY: 4.9,
    feetY: 83.2,
    shadowWidth: 23,
    shadowHeight: 10,
    floorColor: 'rgba(116, 118, 108, 0.72)',
    nativeHasShadow: true,
    behindSide: 'left',
    jumpscareScale: 5.2,
    normalSafeMessage: '夜勤帰りの渡辺さんだった。疲れた様子で礼を言って帰った。',
    normalFailHint: '白衣もコートも足元の影も正常だった。本物の看護師だった。',
    anomalies: {
      no_shadow: {
        title: '看護師の影が消えている',
        failHint: '足元のコンクリートの影が一切存在しなかった。',
        safeMessage: 'コートの裾が揺れ、やがて消えた。',
      },
      morph_face: {
        title: '数秒後に顔が別人に歪む',
        failHint: '少し待つと、疲れ顔がどす黒い異形へと変わった。',
        safeMessage: 'ドアの外でかすれた声が消えた。',
      },
      second_peek: {
        title: '二度目に覗くと張り付く顔',
        failHint: '一度目は普通でも、もう一度覗けば異常な距離にいた。',
        safeMessage: '静まり返った廊下から吐息が消えた。',
      },
      hollow_eyes: {
        title: '両目が深い黒穴に陥没',
        failHint: '目元の疲労ではなく、眼球そのものが消えていた。',
        safeMessage: '重い視線が廊下の奥へ引いていった。',
      },
      split_mouth: {
        title: '口元が不気味に裂けている',
        failHint: '白衣姿のまま、口だけが縦横に大きく歪んでいた。',
        safeMessage: '乾いた囁き声が遠くへ消えた。',
      },
      head_tilt: {
        title: '首が折れるほど傾いている',
        failHint: '背筋を伸ばしたまま、首だけが異様な角度で折れていた。',
        safeMessage: '硬い靴音がゆっくり遠ざかった。',
      },
      floating: {
        title: '両足が床から浮いている',
        failHint: '黒いフラットシューズが宙に浮いていた。',
        safeMessage: '音もなく気配が薄れていった。',
      },
      blood_tint: {
        title: '廊下全体が血赤色に染まる',
        failHint: '蛍光灯の白い光が異常な暗赤色に変質していた。',
        safeMessage: '病的な赤みがすっと消えた。',
      },
      behind_figure: {
        title: '背後に別の影が立っている',
        failHint: '渡辺さんのすぐ後ろに、誰かの暗い影が見えていた。',
        safeMessage: 'もう一つの足音が消えていった。',
      },
      creeping_closer: {
        title: '気づけばドアの目の前に迫る',
        failHint: '覗いている間に、少しずつレンズへ近づいていた。',
        safeMessage: 'ドア越しの圧迫感がすっと引いた。',
      },
    },
  },
  {
    id: 'kobayashi',
    name: '小林',
    role: '管理人',
    image: ASSETS.kobayashi,
    baseScale: 1.4,
    faceX: 50.6,
    faceY: 31.8,
    eyeLeftX: 48.8,
    eyeRightX: 52.3,
    eyeY: 30.8,
    eyeSize: 1.8,
    mouthX: 50.6,
    mouthY: 34.4,
    mouthWidth: 3.4,
    headRadiusX: 4.3,
    headRadiusY: 5.5,
    feetY: 84.5,
    shadowWidth: 27,
    shadowHeight: 11,
    floorColor: 'rgba(116, 122, 114, 0.72)',
    nativeHasShadow: true,
    behindSide: 'left',
    jumpscareScale: 4.8,
    normalSafeMessage: '管理人の小林さんだった。見回りを終えて静かに帰っていった。',
    normalFailHint: '懐中電灯も影も表情も異常なかった。本物の管理人だった。',
    anomalies: {
      no_shadow: {
        title: '管理人の足元に影がない',
        failHint: '重い作業靴の下に、あるはずの濃い影がなかった。',
        safeMessage: '懐中電灯のカチリという音と共に消えた。',
      },
      morph_face: {
        title: '時間が経つと顔が崩れる',
        failHint: 'じっと見ている間に、厳つい顔が黒く歪み落ちた。',
        safeMessage: '低い唸り声が廊下の闇へ消えた。',
      },
      second_peek: {
        title: '二度目に覗くと迫ってくる',
        failHint: '扉の引っ掻き音のあと、再度確認すべきだった。',
        safeMessage: '金属ライトがドアに触れる音が止んだ。',
      },
      hollow_eyes: {
        title: '両目が真っ黒な空洞',
        failHint: '白髪の管理人の目が、完全に黒い穴と化していた。',
        safeMessage: '重たい視線がようやく外れた。',
      },
      split_mouth: {
        title: '口が大きく黒く裂けている',
        failHint: '無言の顔の中で、口だけが不自然に裂けて開いていた。',
        safeMessage: 'かすれた笑い声が奥へ消えた。',
      },
      head_tilt: {
        title: '首が異常に折れ曲がっている',
        failHint: '作業着の肩は水平なのに、首だけが傾きすぎていた。',
        safeMessage: '重い靴音が少しずつ遠ざかった。',
      },
      floating: {
        title: '作業靴が床から浮いている',
        failHint: 'コンクリートの床から足裏が完全に離れていた。',
        safeMessage: '足音一つなく気配が消失した。',
      },
      blood_tint: {
        title: '廊下が不自然な血赤色',
        failHint: '壁も天井も血のように暗く赤く染まっていた。',
        safeMessage: '不気味な赤い光がふっと収まった。',
      },
      behind_figure: {
        title: '背後に別の影が潜んでいる',
        failHint: '管理人の背後の階段脇から、黒い人影が見えていた。',
        safeMessage: '廊下の闇に影が溶けていった。',
      },
      creeping_closer: {
        title: '瞬きのたびドアに近づく',
        failHint: '無言のまま、一歩ずつレンズへ迫ってきていた。',
        safeMessage: '重い存在感がゆっくりと離れていった。',
      },
    },
  },
  {
    id: 'ito',
    name: '伊藤',
    role: '小学生の男の子',
    image: ASSETS.ito,
    baseScale: 1.38,
    faceX: 50.5,
    faceY: 41.2,
    eyeLeftX: 48.9,
    eyeRightX: 52.1,
    eyeY: 40.5,
    eyeSize: 1.7,
    mouthX: 50.5,
    mouthY: 43.3,
    mouthWidth: 3.1,
    headRadiusX: 4.1,
    headRadiusY: 5.0,
    feetY: 84.5,
    shadowWidth: 26,
    shadowHeight: 11,
    floorColor: 'rgba(116, 122, 114, 0.72)',
    nativeHasShadow: true,
    behindSide: 'right',
    jumpscareScale: 5.1,
    normalSafeMessage: '向かいの伊藤くんだった。迷っただけだと安心し、走って帰った。',
    normalFailHint: '傘もスニーカーも影も普通だった。助けを求める子供だった。',
    anomalies: {
      no_shadow: {
        title: '子供の影が消えている',
        failHint: '明るい蛍光灯の下なのに、足元の影がなかった。',
        safeMessage: '小さな傘の音だけが遠ざかって消えた。',
      },
      morph_face: {
        title: '見続けると顔が歪んでいく',
        failHint: '数秒のうちに、あどけない顔が恐ろしく変貌した。',
        safeMessage: '甲高い笑い声が廊下に消えていった。',
      },
      second_peek: {
        title: '二度目でドア越しに張り付く',
        failHint: '一度離れてもう一度覗くと、顔がレンズに触れていた。',
        safeMessage: 'トントンと叩く小さな音が止んだ。',
      },
      hollow_eyes: {
        title: '両目が黒い穴になっている',
        failHint: '子供の目が真っ黒な空洞に置き換わっていた。',
        safeMessage: '空っぽの瞳が闇の中へ引いた。',
      },
      split_mouth: {
        title: '小さな顔に裂けた大きな口',
        failHint: '可愛らしい顔立ちのまま、口だけが黒く大きく開いていた。',
        safeMessage: '不気味なくぐもった声が消えた。',
      },
      head_tilt: {
        title: '首が異常な角度で折れている',
        failHint: '傘を握ったまま、首だけが真横へ不自然に傾いていた。',
        safeMessage: 'こつこつと不揃いな足音が遠ざかった。',
      },
      floating: {
        title: 'スニーカーが床から浮いている',
        failHint: '小さな両足が床からふわりと離れていた。',
        safeMessage: '音も残さず、すっと消えていった。',
      },
      blood_tint: {
        title: '廊下が赤い闇に変わっている',
        failHint: '冷たい廊下が血のように赤黒く染まっていた。',
        safeMessage: '赤いノイズがゆっくり薄れた。',
      },
      behind_figure: {
        title: '背後に大人の暗い影がある',
        failHint: '男の子のすぐ後ろの暗がりに、長身の影が立っていた。',
        safeMessage: '大きな影が子供ごと暗闇へ消えた。',
      },
      creeping_closer: {
        title: '瞬きするたびに迫ってくる',
        failHint: '気がつくと、レンズの目の前まで近づいてきていた。',
        safeMessage: '小さな足音が廊下の向こうへ消えた。',
      },
    },
  },
];
