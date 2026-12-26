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

export interface VisitorEncounter {
  id: string;
  character: CharacterProfile;
  isGhost: boolean;
  anomaly: AnomalyType | null;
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

// Accurate, understated psychological horror descriptions matching the real Phaser visual cues
const NATURAL_ANOMALY_DESCRIPTIONS: Record<AnomalyType, { title: string; failHint: string }> = {
  no_shadow: {
    title: '足元の影が存在しない',
    failHint: '蛍光灯の真下に立っているのに、靴の下に影が存在しなかった。',
  },
  morph_face: {
    title: '時間が経つと気配と距離が変わる',
    failHint: 'しばらく見ていると呼吸と瞬きが止まり、照明が落ちて間合いが詰まっていた。',
  },
  second_peek: {
    title: '二度目で距離と気配が激変する',
    failHint: '一度目の違和感のあと再び覗くと、照明が落ちて不自然なほど近い距離に立っていた。',
  },
  hollow_eyes: {
    title: '目元の陰りと完全な静止',
    failHint: '蛍光灯の下でも目元に不自然な陰りが落ち、呼吸も瞬きも一切なかった。',
  },
  split_mouth: {
    title: '不自然なほどの完全静止',
    failHint: '立っている間、呼吸も瞬きも一切見せず、会話のたびに言葉が噛み合わなかった。',
  },
  head_tilt: {
    title: '気配と受け答えのズレ',
    failHint: '微動だにせず立ったまま、光や方角に関する返答が不自然に食い違っていた。',
  },
  floating: {
    title: '存在感の希薄さと静止',
    failHint: '人の気配も呼吸もなく、ドア越しの声だけが離れた場所から響いていた。',
  },
  blood_tint: {
    title: '激しい蛍光灯の点滅と静止',
    failHint: '廊下の照明が異常に明滅していたのに、訪問者は微動だにせず無反応だった。',
  },
  behind_figure: {
    title: '背後に別の気配がある',
    failHint: '返答の裏側に別の声が混ざり、本人以外の何かの気配が廊下に漂っていた。',
  },
  creeping_closer: {
    title: '明滅のたびに距離が詰まる',
    failHint: 'ノイズと明滅のたび、呼吸もせず立ったまま少しずつ扉へ近づいていた。',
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
 * Generates a fresh randomized night of 8 distinct characters:
 * - 2 to 3 normal humans (open the door)
 * - 5 to 6 ghosts with distinct randomly picked anomalies (do NOT open)
 */
export function createNightQueue(): VisitorEncounter[] {
  const selectedChars = shuffle(CHARACTERS).slice(0, NIGHT_LENGTH);
  const normalCount = Math.random() < 0.5 ? 2 : 3;
  const ghostCount = NIGHT_LENGTH - normalCount;

  const pickedAnomalies = shuffle(ALL_ANOMALY_TYPES).slice(0, ghostCount);

  const flags = shuffle([
    ...Array.from({ length: normalCount }, () => ({ isGhost: false as const, anomaly: null })),
    ...pickedAnomalies.map((anomaly) => ({ isGhost: true as const, anomaly })),
  ]);

  // 開発用: URLに ?test=sato:floating を付けると、1人目を指定できる（sato:normal は通常）
  if (import.meta.env.DEV) {
    const [id, type] = (new URLSearchParams(window.location.search).get('test') ?? '').split(':');
    const target = CHARACTERS.find((c) => c.id === id);
    const anomaly = ALL_ANOMALY_TYPES.find((t) => t === type) ?? null;
    if (target && (anomaly || type === 'normal')) {
      const at = selectedChars.indexOf(target);
      if (at >= 0) selectedChars[at] = selectedChars[0];
      selectedChars[0] = target;
      flags[0] = anomaly ? { isGhost: true, anomaly } : { isGhost: false, anomaly: null };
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
        correctAction: 'open',
        displayLabel: `${character.name}（${character.role}） · 正常`,
        failHint: character.normalFailHint,
        safeMessage: character.normalSafeMessage,
      };
    }

    const natural = NATURAL_ANOMALY_DESCRIPTIONS[slot.anomaly];
    const meta = character.anomalies[slot.anomaly];
    return {
      id: `${character.id}-${slot.anomaly}-${idx}-${Date.now()}`,
      character,
      isGhost: true,
      anomaly: slot.anomaly,
      correctAction: 'ignore',
      displayLabel: `${character.name}（${character.role}） · ${natural.title}`,
      failHint: natural.failHint,
      safeMessage: meta.safeMessage,
    };
  });
}
