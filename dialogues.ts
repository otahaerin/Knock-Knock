import type { AnomalyType } from './characters';

export type QuestionId = 'who' | 'purpose' | 'why_here' | 'repeat' | 'where_from';

export interface QuestionOption {
  id: QuestionId;
  label: string;
}

export const QUESTION_OPTIONS: QuestionOption[] = [
  { id: 'who', label: 'どちら様ですか？' },
  { id: 'purpose', label: '何の用ですか？' },
  { id: 'why_here', label: 'どうしてここにいるんですか？' },
  { id: 'repeat', label: 'さっき何と言いましたか？' },
  { id: 'where_from', label: 'どの階から来ましたか？' },
];

export interface DialogueEntry {
  questionId: QuestionId;
  question: string;
  reply: string;
  attitudeNote?: string;
}

interface CharacterNormalScript {
  who: [string, string]; // [first ask, repeat ask]
  purpose: [string, string];
  why_here: [string, string];
  where_from: [string, string];
  repeatByPrev: Partial<Record<QuestionId, string>>;
  repeatFallback: string;
  /** Subtle quirky/human tone note shown occasionally (never proves ghost!) */
  quirkNote?: string;
}

export const NORMAL_DIALOGUES: Record<string, CharacterNormalScript> = {
  sato: {
    who: [
      '「あ、隣の304の佐藤です。夜分すみません……」',
      '「……さっきも言いましたが、304の佐藤です。声、通りにくいですか？」',
    ],
    purpose: [
      '「コンビニで買いすぎて、間違えてお宅の郵便受けにレシート入った紙袋が引っ掛かってまして。」',
      '「あー、郵便受けの紙袋の件です。さっきより疲れてて、変な言い方になってたらすみません。」',
    ],
    why_here: [
      '「終電逃して歩いて帰ってきたら、部屋の前と間違えてノックしちゃったのかも……いや、本当にここですよね。」',
      '「帰ってきたばかりです。もう眠すぎて、階段の段数もよく覚えてないですけど。」',
    ],
    where_from: [
      '「外の階段からです。エレベーター、この時間ちょっと怖いんで……いや、動いてなかったかな。」',
      '「1階から階段で上がってきました。さっきと同じで、息切れしてるだけです。」',
    ],
    repeatByPrev: {
      who: '「304の佐藤ですってば。名前、聞こえませんでした？」',
      purpose: '「紙袋が引っ掛かっていた件です。取ろうとして変な音立てたかもしれません。」',
      why_here: '「終電を逃して、歩いて戻ってきたところです。」',
      where_from: '「1階から階段で上がってきましたよ。」',
    },
    repeatFallback: '「え？ ……ああ、まだ何も言ってなかったですね、すみません。304の佐藤です。」',
  },
  takahashi: {
    who: [
      '「……隣の高橋です。お休みのところ本当にごめんなさい。」',
      '「高橋です、隣に住んでいる者です。何度も言わせてしまって……お声、聞き取りづらいですか。」',
    ],
    purpose: [
      '「お宅のベランダ側から何か落ちたような音がして……一応お伝えした方がいいかなって。」',
      '「ベランダの件です。風の音だったのかもしれないんですけど、つい気になってしまって。」',
    ],
    why_here: [
      '「さっきまで洗濯物を取り込んでいて、そのまま廊下に出たんです。冷えますね。」',
      '「隣から出たところです。少し神経質になりすぎてるかもしれません、ごめんなさい。」',
    ],
    where_from: [
      '「すぐ隣の部屋です。階段は使ってないですよ。」',
      '「同じ階の隣からです。スリッパで来ちゃいました。」',
    ],
    repeatByPrev: {
      who: '「隣の高橋です。お顔、見えないと不安ですよね……すみません。」',
      purpose: '「ベランダの方から物音がしたとお伝えしたくて。」',
      why_here: '「洗濯物を片付けたついでに、少し気になって出ただけです。」',
      where_from: '「同じ階の隣からです。」',
    },
    repeatFallback: '「あ、すみません、言いそびれてました。隣の高橋です。」',
  },
  nakamura: {
    who: [
      '「……中村。」',
      '「だから、中村。4階の。」',
    ],
    purpose: [
      '「……傘、間違えた。それだけ。」',
      '「傘の話。もういいなら帰るけど。」',
    ],
    why_here: [
      '「……戻っただけ。夜の方が静かだから。」',
      '「用があったから。変な時間なのは分かってる。」',
    ],
    where_from: [
      '「……上。4階。」',
      '「4階だって言った。同じ。」',
    ],
    repeatByPrev: {
      who: '「中村。短く言って悪かった。」',
      purpose: '「傘を間違えたって話。戻しに来ただけ。」',
      why_here: '「用があったから来た。それ以上はない。」',
      where_from: '「4階から下りてきた。」',
    },
    repeatFallback: '「……まだ何も。4階の中村。」',
    quirkNote: '少し素っ気ない返答だった。',
  },
  tanaka: {
    who: [
      '「夜分にすみません、配達の田中です。不在票が入ってなかったので。」',
      '「配達の田中です。何度もお呼びしてすみません、ドア厚いですもんね。」',
    ],
    purpose: [
      '「お荷物が一つ、置き配不可になってまして。確認だけお願いできますか。」',
      '「さっきお伝えした通り、置き配できないお荷物のお届けです。」',
    ],
    why_here: [
      '「再配達の最終便でして……ちょっと道に迷って遅くなっちゃいました。」',
      '「最終便です。この棟、廊下の蛍光灯がチカチカしてて少し見づらいですね。」',
    ],
    where_from: [
      '「1階のトラックから上がってきました。階段の方が早かったんで。」',
      '「1階からです。さっきと同じ、階段で上がってます。」',
    ],
    repeatByPrev: {
      who: '「配達の田中です。伝票の名前、合ってますよね？」',
      purpose: '「置き配できない荷物をお持ちしています。」',
      why_here: '「再配達の最終便で遅くなってしまいました。」',
      where_from: '「1階の駐車場から階段で上がってきました。」',
    },
    repeatFallback: '「あ、すみません。配達の田中です。」',
  },
  yamamoto: {
    who: [
      '「あら、起こしちゃったかねえ。大家の山本だよ。」',
      '「山本だよ、大家の。……あれ、私さっき名乗らなかったかい。」',
    ],
    purpose: [
      '「廊下の鍵がね、さっきから一本合わない気がして。お宅のはちゃんと閉まってるかい。」',
      '「鍵の確認だよ。年を取ると心配性になっちゃってねえ。」',
    ],
    why_here: [
      '「眠れなくて見回りに来たら、明かりが点いたり消えたりしてたから。」',
      '「眠れなかったんだよ。この建物、夜は変な風が通るから気をつけてね。」',
    ],
    where_from: [
      '「1階の管理室からだよ。足が重いのに上がってきちゃった。」',
      '「1階から上がってきたよ。ゆっくり歩いてきたから時間かかっちゃった。」',
    ],
    repeatByPrev: {
      who: '「大家の山本だよ。声、かすれてるかい？」',
      purpose: '「鍵がちゃんと閉まっているか確認しに来たんだよ。」',
      why_here: '「眠れなくて見回りに出てきたんだよ。」',
      where_from: '「1階の管理室から上がってきたよ。」',
    },
    repeatFallback: '「おや、まだ何も言ってなかったねえ。大家の山本だよ。」',
    quirkNote: '口調が少しぼんやりしている。',
  },
  suzuki: {
    who: [
      '「あ、すみません……下の階の鈴木です。」',
      '「202の鈴木です。さっきより声小さくなっちゃいましたか……。」',
    ],
    purpose: [
      '「塾の帰り、お宅の前に鍵落とした気がして……見かけませんでしたか。」',
      '「鍵を探しているんです。バッグの底にも入ってなくて……。」',
    ],
    why_here: [
      '「階段の途中に落ちてるかなって上がってきたら、間違えてこの階まで来ちゃいました。」',
      '「鍵を探しながら上がってきたら、ここだったんです。遅い時間にすみません。」',
    ],
    where_from: [
      '「2階からです。すぐ下なので、そのまま上がってきました。」',
      '「2階からです。同じ階じゃないです、すみません。」',
    ],
    repeatByPrev: {
      who: '「下の202の鈴木です。何度もすみません。」',
      purpose: '「落とした鍵をこの辺で見かけなかったかなと思って。」',
      why_here: '「鍵を探しながら階段を上がってきたところです。」',
      where_from: '「すぐ下の2階から来ました。」',
    },
    repeatFallback: '「えっ……あ、すみません。202の鈴木です。」',
  },
  watanabe: {
    who: [
      '「……302の渡辺です。夜勤から戻ったところです。」',
      '「302の渡辺です。……頭が回ってなくて、聞こえてなかったらごめんなさい。」',
    ],
    purpose: [
      '「廊下のブレーカーの辺り、焦げ臭い気がして。お宅の方では大丈夫ですか。」',
      '「さっき言った電気の臭いの確認です。私の気のせいならいいんですけど。」',
    ],
    why_here: [
      '「病院の遅番が終わって帰ってきたばかりです。もう朝方ですよね、これ。」',
      '「夜勤明けです。さっきから同じ廊下を歩いてる気がして、疲れてますね。」',
    ],
    where_from: [
      '「1階の駐輪場から上がってきました。」',
      '「1階から階段です。エレベーターが止まりそうで嫌で。」',
    ],
    repeatByPrev: {
      who: '「302の渡辺です。お隣の方、起こしてしまいましたね。」',
      purpose: '「廊下の焦げ臭さ、お宅は大丈夫かお聞きしたくて。」',
      why_here: '「夜勤から今ちょうど帰ってきたところです。」',
      where_from: '「1階の駐輪場から階段で上がりました。」',
    },
    repeatFallback: '「……あ、失礼しました。302の渡辺です。」',
  },
  kobayashi: {
    who: [
      '「管理人の小林だ。夜中に悪いな。」',
      '「さっきも言ったぞ、管理人の小林だ。」',
    ],
    purpose: [
      '「水漏れの連絡が下の階から入った。玄関の下から漏れてないか見せてほしい。」',
      '「水漏れの確認だ。少し見るだけで終わる。」',
    ],
    why_here: [
      '「見回り中だ。最近この階、変なノックの苦情も多いしな。」',
      '「巡回中だよ。明かりもまた切れかけてるな。」',
    ],
    where_from: [
      '「1階の管理室から順番に見て回ってる。」',
      '「1階から上がってきた。どの部屋も同じように確認してる。」',
    ],
    repeatByPrev: {
      who: '「管理人の小林だ。扉の向こうじゃ聞きにくいか。」',
      purpose: '「玄関周りの水漏れの確認だ。」',
      why_here: '「夜の巡回で見回っているところだ。」',
      where_from: '「1階の管理室からだ。」',
    },
    repeatFallback: '「おっと、まだ名乗ってなかったな。管理人の小林だ。」',
  },
  ito: {
    who: [
      '「……あの、むかいの伊藤です。……おとうさん、かえってこなくて。」',
      '「伊藤です……。ぼくの声、きこえてますか。」',
    ],
    purpose: [
      '「かさを、玄関にわすれちゃったかもって……。でもここ、ちがうのかな。」',
      '「かさのことで……あ、手に持ってた。……それでも、ここ、あいてる？」',
    ],
    why_here: [
      '「おうちにだれもいなくて、こわかったから……。廊下、くらいから。」',
      '「ひとりで待ってたけど、へんなおとがしたから出てきちゃった。」',
    ],
    where_from: [
      '「すぐむかいの部屋からだよ。階段は行ってないよ。」',
      '「むかいの部屋から。ほんとだよ。」',
    ],
    repeatByPrev: {
      who: '「むかいの伊藤だよ。ぼく、ちいさいから見えないかな。」',
      purpose: '「かさのこと、聞きたかったんだけど……もう持ってた。」',
      why_here: '「おうちがこわかったから、出てきちゃった。」',
      where_from: '「すぐむかいの部屋から来たよ。」',
    },
    repeatFallback: '「……まだなにも言ってないよ。むかいの伊藤です。」',
    quirkNote: '少し言い淀むような声だった。',
  },
};

interface AnomalyDialoguePool {
  who: [string, string];
  purpose: [string, string];
  why_here: [string, string];
  where_from: [string, string];
  repeatContradiction: string[];
  attitudeNote: string;
}

const ANOMALY_DIALOGUE_BY_TYPE: Record<AnomalyType, AnomalyDialoguePool> = {
  no_shadow: {
    who: [
      '「……名前？ さっきまであったんですけど、床に落ちてないですか。」',
      '「さっきと別の名前でもいいですか。もう、どれが私か分からないので。」',
    ],
    purpose: [
      '「お宅の中に、少しだけ暗い場所があると聞いて。借りてもいいですか。」',
      '「いいえ、荷物じゃありません。あなたの後ろにあるものが欲しくて。」',
    ],
    why_here: [
      '「明るい場所に立っていても、下に何もないから……ここなら安心かと思って。」',
      '「ずっとこの廊下にいましたよ。あなたが見ていない時から。」',
    ],
    where_from: [
      '「階はありません。明かりの真下から来ました。」',
      '「さっきは上と言いましたっけ。でも、下からも上がってきましたよ。」',
    ],
    repeatContradiction: [
      '「『開けていいよ』と言ったでしょう。覚えてませんか。」',
      '「名前なんて最初から名乗っていませんよ。聞いているのはあなたの方です。」',
      '「床の下から来ました、と言いました。……違いましたか。」',
    ],
    attitudeNote: '声に反響がなく、妙に平たく響く。',
  },
  morph_face: {
    who: [
      '「……さっきまで、誰の顔で来てたんでしたっけ。あ、住人の者です。」',
      '「ちゃんと見えてますか。今、少しずつ思い出しているところなので。」',
    ],
    purpose: [
      '「顔が、合っているか確認してほしくて。もう少し長く覗いてくれませんか。」',
      '「いいえ、用事なんて変わりました。あなたの顔を近くで見たいだけです。」',
    ],
    why_here: [
      '「鏡の前では、うまく笑えなかったから……こちらへ来ました。」',
      '「そこに立つと、目が合ったときに変われるんです。」',
    ],
    where_from: [
      '「……覚えていません。さっきまで、壁の内側にいたような。」',
      '「隣の部屋です。……いえ、今あなたの部屋の前でしたか。」',
    ],
    repeatContradiction: [
      '「『もっとよく見て』と言いましたよ。ほら、まだ動いてますから。」',
      '「さっきと同じ言葉は、もう口が開かなくて言えません。」',
      '「違う人でしたよ、さっき話していたのは。」',
    ],
    attitudeNote: '話し終えたあと、小さく息を詰めた気配がした。',
  },
  second_peek: {
    who: [
      '「……今は、普通の者です。一度閉じて、もう一度見てください。」',
      '「二度目の返事の方が、きっと分かりやすいですよ。」',
    ],
    purpose: [
      '「ドアの隙間を確かめに来ました。……さっき、目を離しましたよね。」',
      '「一度だけ覗いて終わりにするつもりですか。次はもっと近くで答えます。」',
    ],
    why_here: [
      '「あなたが『離れる』を押すのを待っているんです。」',
      '「呼んだでしょう。今、この扉の向こうから。」',
    ],
    where_from: [
      '「階段じゃありません。……さっき、ガラスのすぐ外にいました。」',
      '「1階です。いいえ、もうドアの内側かもしれません。」',
    ],
    repeatContradiction: [
      '「さっきは『何も聞こえない』と言いましたよ。もう一度覗けば分かります。」',
      '「今度は、さっきよりずっと近くから話しています。」',
      '「名前なんて変えられますよ。あなたが目を逸らした一瞬で。」',
    ],
    attitudeNote: '言葉のたびに、扉のすぐ外で気配が近づいた気がした。',
  },
  hollow_eyes: {
    who: [
      '「……住人ですよ。目、ちゃんと見えていますか。」',
      '「暗いですか。ずっとこちらを見ているんですが。」',
    ],
    purpose: [
      '「用事はありません。ただ、少しの間だけ目を合わせたかったんです。」',
      '「瞬きって、そんなに必要ですか。ずっと開けたままにしています。」',
    ],
    why_here: [
      '「蛍光灯の下なら顔が見えるかと思ったんですが、逆に見えにくくなりましたね。」',
      '「そこに立つと、目の奥まで冷たくなるんです。」',
    ],
    where_from: [
      '「階段からです。……一度も瞬きせずに上がってきました。」',
      '「同じ階です。暗い方から来たので、目が慣れています。」',
    ],
    repeatContradiction: [
      '「『よく見えます』と言ったでしょう。そちらの目、暗いですね。」',
      '「さっきと目の位置が違う気がしませんか。」',
      '「声を出しているのは、本当に目の前にいる私ですか。」',
    ],
    attitudeNote: '返答の間も、まぶたが動いた気配は一度もなかった。',
  },
  split_mouth: {
    who: [
      '「……はい、住人です。息、聞こえていますか。」',
      '「ええ、さっきと同じ場所から話しています。一歩も動いていません。」',
    ],
    purpose: [
      '「用件は特にありません。ただ、静かに立っていればいいと聞いて。」',
      '「終わっていますよ。動かない方がいいんですよね。」',
    ],
    why_here: [
      '「息を止めたまま、ここに立っていました。」',
      '「私は静止していますよ。ほら、見れば分かりますよね。」',
    ],
    where_from: [
      '「この廊下の奥。……ずっと止まったままでした。」',
      '「さっきは3階って言いましたか。じゃあ、そういうことにしておきます。」',
    ],
    repeatContradiction: [
      '「『動かないで』って言われましたよね。だから息も止めています。」',
      '「さっきと同じ声に、聞こえていますか。」',
      '「私はじっとしたままなのに、少しだけ近づきましたか。」',
    ],
    attitudeNote: '声は落ち着いていたが、呼吸の気配がまったくなかった。',
  },
  head_tilt: {
    who: [
      '「……住人ですよ。光の向き、少し変だと思いませんか。」',
      '「誰だか分かるはずですよ。声の向きが変ですか。」',
    ],
    purpose: [
      '「少し確かめたいことがあって。この部屋、何階でしたっけ。」',
      '「ドアを開けていただければ、はっきり分かるはずです。」',
    ],
    why_here: [
      '「壁の方から呼ばれた気がして、立ち止まりました。」',
      '「階段とは逆の方向へ、ずっと呼ばれているんです。」',
    ],
    where_from: [
      '「横の壁から。……いいえ、階段の方だったかもしれません。」',
      '「さっきと同じ階と言いたいんですけど、覚えていません。」',
    ],
    repeatContradiction: [
      '「『上の階です』と言いましたよ。……それとも下でしたか。」',
      '「聞いた話と違うなら、記憶が違うんです。」',
      '「さっきの質問は、壁の向こうから聞こえました。」',
    ],
    attitudeNote: '返答のたびに、声のする位置がわずかにずれた気がした。',
  },
  floating: {
    who: [
      '「……はい、ここにいます。声、ちゃんと近くから聞こえますか。」',
      '「すぐ前にいるはずなのに、遠くに聞こえるんですね。」',
    ],
    purpose: [
      '「少しだけ、お話ししたくて。……足音、しましたか。」',
      '「用件というほどじゃないんです。ただ、床が冷たい気がしないだけで。」',
    ],
    why_here: [
      '「廊下を歩いてきたはずなのに、気づいたらここでした。」',
      '「階段を上がってから、ずっと音がしません。」',
    ],
    where_from: [
      '「私はここですが、声はもう少し離れた所から出ています。」',
      '「さっきと同じ階です。……まだそこにいますか。」',
    ],
    repeatContradiction: [
      '「『歩いてきました』と言ったはずです。でも、音はしませんよね。」',
      '「さっきと同じ場所から、話していますよ。」',
      '「離れた場所にいるのは、私の方でしょうか。」',
    ],
    attitudeNote: '声が少し離れた位置から響くような違和感がした。',
  },
  blood_tint: {
    who: [
      '「……この明かり、切れるたびに寒くなりませんか。」',
      '「誰か分かりますよね。点いたり消えたりして、見づらいですか。」',
    ],
    purpose: [
      '「蛍光灯が点いているうちに、中へ入れてもらえますか。」',
      '「用件は終わりです。明かりが消える瞬間、よく見ていましたか。」',
    ],
    why_here: [
      '「廊下の明かりが鳴り始めたとき、ここに来いと呼ばれた気がして。」',
      '「点滅の下に立っていると、時間が止まった気がするんです。」',
    ],
    where_from: [
      '「……同じ階じゃ、ないかもしれません。」',
      '「さっきは2階と言いましたっけ。今はもう少し暗い場所から。」',
    ],
    repeatContradiction: [
      '「『明かりは正常です』と言いましたよ。今も消えていませんか。」',
      '「さっきの明るい廊下の方が、お好みでしたか。」',
      '「聞こえているのは、蛍光灯の音だけじゃありませんよ。」',
    ],
    attitudeNote: '蛍光灯の唸りが、耳の奥まで響くように強まった。',
  },
  behind_figure: {
    who: [
      '「……どちらのことを聞いていますか。前の方ですか、後ろの方ですか。」',
      '「私の名前だけじゃ、足りないと思いますよ。」',
    ],
    purpose: [
      '「二人分の用事があって。一つは私が、もう一つは後ろのが話します。」',
      '「いいえ、一人です。……後ろに何か見えますか。」',
    ],
    why_here: [
      '「ついてくるんです、最初から。振り向くと止まるんですけど。」',
      '「ここにいるのは私一人のはずですが……お宅の中からはどう見えてますか。」',
    ],
    where_from: [
      '「階段の下から。……ずっと、同じ歩幅で一緒でした。」',
      '「さっきは一人だったはずなんですけど。変ですね。」',
    ],
    repeatContradiction: [
      '「『後ろには誰もいません』って言いました。……そう言わされたんです。」',
      '「さっき返事をしたのは、私じゃなかったかもしれません。」',
      '「二人いると言いましたか。いいえ、もっと増えていますよ。」',
    ],
    attitudeNote: '返答の裏側に、重なった別の小さな声が混ざった。',
  },
  creeping_closer: {
    who: [
      '「……はい、私一人です。少し、さっきより近いですか。」',
      '「さっきノイズが入ったとき、距離が縮まりませんでしたか。」',
    ],
    purpose: [
      '「用件はすぐ済みます。……もう少しだけ、近くで話してもいいですか。」',
      '「ドア一枚、まだ遠いですよね。すぐそこにいる気がして。」',
    ],
    why_here: [
      '「明かりが瞬くたびに、一歩ずつ近づいてしまって。」',
      '「止まっているつもりなんですけどね。気づくと前へ出ています。」',
    ],
    where_from: [
      '「廊下の端からです。……でも、今もう扉の前ですよね。」',
      '「階段からです。さっきから、少しずつ近づいている気がします。」',
    ],
    repeatContradiction: [
      '「『動いていません』と言いましたよ。一瞬しか近づいていないので。」',
      '「さっきと同じ距離に、見えましたか。」',
      '「ノイズのたび、少しずつ近くなっていきますね。」',
    ],
    attitudeNote: '言葉が終わった瞬間、視界の奥で微かなノイズが走った。',
  },
};

export interface DialogueContext {
  characterId: string;
  isGhost: boolean;
  anomaly: AnomalyType | null;
  questionId: QuestionId;
  askCountForThisQuestion: number;
  lastQuestionId: QuestionId | null;
  totalTurns: number;
}

export function getDialogueReply(ctx: DialogueContext): {
  reply: string;
  attitudeNote?: string;
  isEerieCue: boolean;
} {
  const { characterId, isGhost, anomaly, questionId, askCountForThisQuestion, lastQuestionId, totalTurns } = ctx;

  if (!isGhost || !anomaly) {
    const script = NORMAL_DIALOGUES[characterId] ?? NORMAL_DIALOGUES.sato;
    if (questionId === 'repeat') {
      const reply = (lastQuestionId && script.repeatByPrev[lastQuestionId]) || script.repeatFallback;
      return {
        reply,
        attitudeNote: script.quirkNote,
        isEerieCue: false,
      };
    }

    const pair = script[questionId];
    const reply = askCountForThisQuestion >= 2 ? pair[1] : pair[0];
    return {
      reply,
      attitudeNote: askCountForThisQuestion >= 2 ? '少し戸惑ったような声色になった。' : script.quirkNote,
      isEerieCue: false,
    };
  }

  // Ghost / Anomaly response logic — mixes subtle uncanny replies, contradictions & shifts
  const pool = ANOMALY_DIALOGUE_BY_TYPE[anomaly];
  const normalFallback = NORMAL_DIALOGUES[characterId] ?? NORMAL_DIALOGUES.sato;

  // Occasionally give a seemingly normal first answer on turn 0 so players must probe carefully!
  if (totalTurns === 0 && questionId !== 'repeat' && askCountForThisQuestion === 1 && Math.random() < 0.25) {
    return {
      reply: normalFallback[questionId][0],
      attitudeNote: '……一瞬だけ、返事の前に妙な間が空いた。',
      isEerieCue: true,
    };
  }

  if (questionId === 'repeat') {
    const idx = (totalTurns + askCountForThisQuestion) % pool.repeatContradiction.length;
    return {
      reply: pool.repeatContradiction[idx],
      attitudeNote: pool.attitudeNote,
      isEerieCue: true,
    };
  }

  const pair = pool[questionId];
  const reply = askCountForThisQuestion >= 2 ? pair[1] : pair[0];
  return {
    reply,
    attitudeNote: askCountForThisQuestion >= 2 ? '声の調子が先ほどより冷たく変わった。' : pool.attitudeNote,
    isEerieCue: true,
  };
}
