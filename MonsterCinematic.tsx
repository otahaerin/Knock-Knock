import { useEffect, useRef } from 'react';
import { soundEngine } from '../game/sound';

const VIDEO_URL = new URL('../assets/videos/monster_scene.mp4', import.meta.url).href;

// 動画の秒数に合わせて鳴らす音
const CUES: Array<[number, () => void]> = [
  [1.0, () => soundEngine.playMonsterStep()],
  [1.92, () => soundEngine.playMonsterStep()],
  [2.83, () => soundEngine.playMonsterStep()],
  [4.7, () => soundEngine.playMonsterKnock()], // ドアが壊れる
  [6.6, () => soundEngine.playMonsterStep()],
  [7.7, () => soundEngine.playMonsterStep()],
  [8.8, () => soundEngine.playMonsterStep()],
  [9.9, () => soundEngine.playMonsterStep()],
  [11.0, () => soundEngine.playMonsterStep()],
  [13.4, () => soundEngine.playHeartbeat()], // 停電中
  [14.6, () => soundEngine.playHeartbeat()],
  [17.4, () => soundEngine.playMonsterScream()],
];

export function MonsterCinematic({ onDone, onError }: { onDone: () => void; onError: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const finishedRef = useRef(false);
  const finish = (callback: () => void) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    callback();
  };

  useEffect(() => {
    let frame = 0;
    let next = 0;
    const tick = () => {
      const time = videoRef.current?.currentTime ?? 0;
      while (next < CUES.length && time >= CUES[next][0]) CUES[next++][1]();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    videoRef.current?.play().catch(() => finish(onError));
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black">
      <video
        ref={videoRef}
        src={VIDEO_URL}
        muted
        playsInline
        preload="auto"
        onEnded={() => finish(onDone)}
        onError={() => finish(onError)}
        className="aspect-square w-[min(94vw,80vh)] rounded-full object-cover"
      />
    </div>
  );
}
