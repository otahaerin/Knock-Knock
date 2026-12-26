import {
  ALL_ANOMALY_TYPES,
  CHARACTERS,
  type AnomalyType,
  type CharacterProfile,
} from './characters';

export type GamePhase =
  | 'TITLE'
  | 'KNOCKING'
  | 'ROOM'
  | 'PEEPHOLE'
  | 'OUTCOME'
  | 'JUMPSCARE'
  | 'GAME_OVER'
  | 'VICTORY';

export type PlayerDecision = 'open' | 'ignore';

export type MorphStage = 'normal' | 'distorting' | 'revealed';

/** Each ghost exhibits strictly ONE anomaly channel — never both simultaneously. */
export type AnomalyMode = 'visual' | 'dialogue';

export interface VisitorEncounter {
  id: string;
  character: CharacterProfile;
  isGhost: boolean;
  anomaly: AnomalyType | null;
  anomalyMode: AnomalyMode | null;
  correctAction: PlayerDecision;
  displayLabel: string;
  failHint: string;
  safeMessage: string;
}

export const HOUR_LABELS = [
  '23:00',
  '00:00',
  '01:00',
  '02:00',
  '03:00',
  '04:00',
  '05:00',
  '05:45',
] as const;

export const NIGHT_LENGTH = HOUR_LABELS.length; // 8 unique characters per night

// Visual-only anomaly descriptions (dialogue stays completely normal for these encounters)
const VISUAL_ANOMALY_DESCRIPTIONS: Record<AnomalyType, { title: string; failHint: string }> = {
  no_shadow: {
    title: '足元の影が存在しない',
    failHint: '蛍光灯の下に立っているのに、靴の下に影が存在しなかった。（会話は正常）',
  },
  morph_face: {
    title: '時間が経つと気配と表情が変わる',
    failHint: 'しばらく見ていると目元が暗く落ち込み、距離が詰まっていた。（会話は正常）',
  },
  second_peek: {
    title: '二度目で距離と気配が激変する',
    failHint: '一度目の違和感のあと再び覗くと、照明が落ちて間近に迫っていた。（会話は正常）',
  },
  hollow_eyes: {
    title: '両目が黒く陥没している',
    failHint: 'よく見ると両目が黒い窪みになり、呼吸も瞬きも一切なかった。（会話は正常）',
  },
  split_mouth: {
    title: '口元が暗く不自然に開いている',
    failHint: '静かに立っているのに、口元だけが黒く裂けて開いていた。（会話は正常）',
  },
  head_tilt: {
    title: '首が不自然な角度に傾いている',
    failHint: '体は真っ直ぐなのに、頭部だけが不自然に傾いていた。（会話は正常）',
  },
  floating: {
    title: '足が床から浮いている',
    failHint: 'よく見ると、両足がコンクリートの床から浮き上がっていた。（会話は正常）',
  },
  blood_tint: {
    title: '廊下が赤黒く染まり点滅する',
    failHint: '蛍光灯が血のように赤く明滅していたのに、訪問者は微動だにしなかった。（会話は正常）',
  },
  behind_figure: {
    title: '背後に別の人影がいる',
    failHint: '訪問者のすぐ後ろの暗がりに、もう一人の影が立っていた。（会話は正常）',
  },
  creeping_closer: {
    title: '明滅のたびに距離が詰まる',
    failHint: 'ノイズと暗転のたび、少しずつ扉の方へ近づいていた。（会話は正常）',
  },
};

// Dialogue-only anomaly descriptions (visuals stay 100% normal for these encounters)
const DIALOGUE_ANOMALY_DESCRIPTIONS: Record<AnomalyType, { title: string; failHint: string }> = {
  no_shadow: {
    title: '会話の辻褄が微妙に合わない',
    failHint: '見た目は正常だったが、用件や来た階について食い違いが混じっていた。',
  },
  morph_face: {
    title: '話の途中で名乗りや用件が揺らぐ',
    failHint: '見た目は正常だったが、部屋番号や用件の説明が微妙に食い違っていた。',
  },
  second_peek: {
    title: '解錠や確認を妙に急かす',
    failHint: '見た目は正常だったが、鎖を外して開けるようさりげなく促していた。',
  },
  hollow_eyes: {
    title: '見え方や明るさへの不自然な発言',
    failHint: '見た目は正常だったが、廊下の明るさや視界についての返答に違和感があった。',
  },
  split_mouth: {
    title: '聞き返すと説明が噛み合わない',
    failHint: '見た目は正常だったが、さっきと違う内容を繰り返すなど会話が不自然だった。',
  },
  head_tilt: {
    title: '方角や階数の記憶が破綻している',
    failHint: '見た目は正常だったが、左右や階数、エレベーターの有無などに矛盾があった。',
  },
  floating: {
    title: '距離感や足音への妙な発言',
    failHint: '見た目は正常だったが、足音がない・遠くにいるなど違和感のある発言があった。',
  },
  blood_tint: {
    title: '照明や気温への認識が食い違う',
    failHint: '見た目は正常だったが、実際には正常な照明や気温を異常だと発言していた。',
  },
  behind_figure: {
    title: '一人なのに人数を言い間違える',
    failHint: '見た目は正常だったが、「二人とも」など別の存在を思わせる言い間違いがあった。',
  },
  creeping_closer: {
    title: '立ち位置や距離感の矛盾',
    failHint: '見た目は正常だったが、動いていないのに「近づいた」と不自然な発言をしていた。',
  },
};

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Generates a fresh randomized night of 8 distinct characters from the 19-visitor pool:
 * - 2 to 3 normal humans (open the door)
 * - 5 to 6 ghosts split evenly between visual-only OR dialogue-only anomalies (never both)
 */
export function createNightQueue(): VisitorEncounter[] {
  const selectedChars = shuffle(CHARACTERS).slice(0, NIGHT_LENGTH);
  const normalCount = Math.random() < 0.5 ? 2 : 3;
  const ghostCount = NIGHT_LENGTH - normalCount;

  const pickedAnomalies = shuffle(ALL_ANOMALY_TYPES).slice(0, ghostCount);

  // Split ghosts evenly between visual-only and dialogue-only anomalies
  const visualCount = Math.floor(ghostCount / 2) + (ghostCount % 2 === 1 && Math.random() < 0.5 ? 1 : 0);
  const modePool = shuffle([
    ...Array.from({ length: visualCount }, () => 'visual' as const),
    ...Array.from({ length: ghostCount - visualCount }, () => 'dialogue' as const),
  ]);

  const flags: Array<
    | { isGhost: false; anomaly: null; anomalyMode: null }
    | { isGhost: true; anomaly: AnomalyType; anomalyMode: AnomalyMode }
  > = shuffle([
    ...Array.from({ length: normalCount }, () => ({
      isGhost: false as const,
      anomaly: null,
      anomalyMode: null,
    })),
    ...pickedAnomalies.map((anomaly, i) => ({
      isGhost: true as const,
      anomaly,
      anomalyMode: modePool[i],
    })),
  ]);

  // 開発用: URLに ?test=kato:visual:no_shadow や ?test=sato:dialogue:behind_figure、
  // 旧形式 ?test=sato:floating / ?test=sato:normal でも1人目を指定できる
  if (import.meta.env.DEV) {
    const parts = (new URLSearchParams(window.location.search).get('test') ?? '').split(':');
    const id = parts[0];
    const target = CHARACTERS.find((c) => c.id === id);
    if (target) {
      const hasMode = parts[1] === 'visual' || parts[1] === 'dialogue';
      const forcedMode: AnomalyMode = hasMode ? (parts[1] as AnomalyMode) : 'visual';
      const type = hasMode ? parts[2] : parts[1];
      const anomaly = ALL_ANOMALY_TYPES.find((t) => t === type) ?? null;
      if (anomaly || type === 'normal') {
        const at = selectedChars.indexOf(target);
        if (at >= 0) selectedChars[at] = selectedChars[0];
        selectedChars[0] = target;
        flags[0] = anomaly
          ? { isGhost: true, anomaly, anomalyMode: forcedMode }
          : { isGhost: false, anomaly: null, anomalyMode: null };
      }
    }
  }

  return selectedChars.map((character, idx) => {
    const slot = flags[idx];
    if (!slot.isGhost || !slot.anomaly) {
      return {
        id: `${character.id}-normal-${idx}-${Date.now()}`,
        character,
        isGhost: false,
        anomaly: null,
        anomalyMode: null,
        correctAction: 'open',
        displayLabel: `${character.name}（${character.role}） · 正常`,
        failHint: character.normalFailHint,
        safeMessage: character.normalSafeMessage,
      };
    }

    const meta = character.anomalies[slot.anomaly];
    if (slot.anomalyMode === 'dialogue') {
      const dial = DIALOGUE_ANOMALY_DESCRIPTIONS[slot.anomaly];
      return {
        id: `${character.id}-dialogue-${slot.anomaly}-${idx}-${Date.now()}`,
        character,
        isGhost: true,
        anomaly: slot.anomaly,
        anomalyMode: 'dialogue',
        correctAction: 'ignore',
        displayLabel: `${character.name}（${character.role}） · 会話異変：${dial.title}`,
        failHint: dial.failHint,
        safeMessage: meta.safeMessage,
      };
    }

    const vis = VISUAL_ANOMALY_DESCRIPTIONS[slot.anomaly];
    return {
      id: `${character.id}-visual-${slot.anomaly}-${idx}-${Date.now()}`,
      character,
      isGhost: true,
      anomaly: slot.anomaly,
      anomalyMode: 'visual',
      correctAction: 'ignore',
      displayLabel: `${character.name}（${character.role}） · 見た目異変：${vis.title}`,
      failHint: vis.failHint,
      safeMessage: meta.safeMessage,
    };
  });
}
