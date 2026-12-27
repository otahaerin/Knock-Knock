import { MonsterCinematic } from './components/MonsterCinematic';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Eye, Volume2, VolumeX } from 'lucide-react';
import { PeepholeHUD } from './components/PeepholeHUD';
import {
  QUESTION_OPTIONS,
  getDialogueReply,
  type DialogueEntry,
  type QuestionId,
} from './game/dialogues';
import { KnockPhaserEngine } from './game/phaserEngine';
import { soundEngine } from './game/sound';
import {
  HOUR_LABELS,
  NIGHT_LENGTH,
  createNightQueue,
  type GamePhase,
  type MonsterGazeState,
  type MonsterNoticeReason,
  type MorphStage,
  type PlayerDecision,
  type VisitorEncounter,
} from './game/types';

export function App() {
  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [queue, setQueue] = useState<VisitorEncounter[]>([]);
  const [visitorIndex, setVisitorIndex] = useState(0);
  const [peekCount, setPeekCount] = useState(0);
  const [morphStage, setMorphStage] = useState<MorphStage>('normal');
  const [creepStep, setCreepStep] = useState(0);
  const [screenBlackout, setScreenBlackout] = useState(false);
  const [hasDoorScratchCue, setHasDoorScratchCue] = useState(false);
  const [outcomeText, setOutcomeText] = useState('');
  const [failReason, setFailReason] = useState('');
  const [failVisitorLabel, setFailVisitorLabel] = useState('');
  const [muted, setMuted] = useState(false);
  const [isTalking, setIsTalking] = useState(false);
  const [isTenseReaction, setIsTenseReaction] = useState(false);
  const [dialogueLog, setDialogueLog] = useState<DialogueEntry[]>([]);
  const [askCounts, setAskCounts] = useState<Partial<Record<QuestionId, number>>>({});
  const [hasIntroduced, setHasIntroduced] = useState(false);
  const [monsterGaze, setMonsterGaze] = useState<MonsterGazeState>('patrol');
  const [monsterProgress, setMonsterProgress] = useState(0);
  const [isHoldingBreath, setIsHoldingBreath] = useState(false);

  const phaserHostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<KnockPhaserEngine | null>(null);
  const timersRef = useRef<number[]>([]);
  const secondPeekScratchFiredRef = useRef(false);
  const morphTriggeredRef = useRef(false);
  const monsterCaughtFiredRef = useRef(false);
  const monsterSurvivedRef = useRef(false);
  const monsterElapsedRef = useRef(0);
  const phaseRef = useRef<GamePhase>('TITLE');
  const queueRef = useRef<VisitorEncounter[]>([]);
  const monsterGazeRef = useRef<MonsterGazeState>('patrol');

  phaseRef.current = phase;
  queueRef.current = queue;
  monsterGazeRef.current = monsterGaze;

  const currentEncounter = queue[visitorIndex] ?? null;
  const currentHour = HOUR_LABELS[Math.min(visitorIndex, HOUR_LABELS.length - 1)];

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  // Mount persistent Phaser 3 rendering engine once
  useEffect(() => {
    const host = phaserHostRef.current;
    if (!host) return;
    const engine = new KnockPhaserEngine(host);
    engineRef.current = engine;

    return () => {
      clearTimers();
      soundEngine.stopAmbient();
      engine.destroy();
      engineRef.current = null;
    };
  }, [clearTimers]);

  // Synchronize React game state directly into Phaser 3 scene
  useEffect(() => {
    engineRef.current?.updateState({
      phase,
      encounter: currentEncounter,
      peekCount,
      morphStage,
      creepStep,
      isTalking,
      isTenseReaction,
      isScareActive: phase === 'JUMPSCARE',
      monsterState: monsterGaze,
      isHoldingBreath,
    });
  }, [
    creepStep,
    currentEncounter,
    isHoldingBreath,
    isTalking,
    isTenseReaction,
    monsterGaze,
    morphStage,
    peekCount,
    phase,
  ]);

  const beginKnockForVisitor = useCallback(
    (index: number, activeQueue?: VisitorEncounter[]) => {
      clearTimers();
      const targetEncounter = (activeQueue ?? queueRef.current)[index] ?? null;
      const isMonsterNext = Boolean(targetEncounter?.isMonster);

      setVisitorIndex(index);
      setPeekCount(0);
      setMorphStage('normal');
      setCreepStep(0);
      setHasDoorScratchCue(false);
      setIsTalking(false);
      setIsTenseReaction(false);
      setDialogueLog([]);
      setAskCounts({});
      setHasIntroduced(false);
      setMonsterGaze('patrol');
      setMonsterProgress(0);
      setIsHoldingBreath(false);
      secondPeekScratchFiredRef.current = false;
      morphTriggeredRef.current = false;
      monsterCaughtFiredRef.current = false;
      monsterSurvivedRef.current = false;
      monsterElapsedRef.current = 0;
      setPhase('KNOCKING');

      schedule(() => {
        if (isMonsterNext) {
          soundEngine.playMonsterKnock();
          engineRef.current?.triggerKnockImpact();
          schedule(() => engineRef.current?.triggerKnockImpact(), 720);
          schedule(() => engineRef.current?.triggerKnockImpact(), 1380);
          schedule(() => {
            setPhase('ROOM');
          }, 1950);
        } else {
          const beatIds = soundEngine.playKnockPattern(3, () => {
            engineRef.current?.triggerKnockImpact();
          });
          timersRef.current.push(...beatIds);

          schedule(() => {
            setPhase('ROOM');
          }, 950);
        }
      }, 480);
    },
    [clearTimers, schedule]
  );

  const handleStartGame = useCallback(() => {
    soundEngine.unlock();
    soundEngine.startAmbient();
    clearTimers();
    const newQueue = createNightQueue();
    queueRef.current = newQueue;
    setQueue(newQueue);
    setFailReason('');
    setFailVisitorLabel('');
    setOutcomeText('');
    setScreenBlackout(true);

    schedule(() => {
      setScreenBlackout(false);
      beginKnockForVisitor(0, newQueue);
    }, 340);
  }, [beginKnockForVisitor, clearTimers, schedule]);

  const handleToggleMute = useCallback(() => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  }, [muted]);

  const [cinematicEncounter, setCinematicEncounter] = useState<VisitorEncounter | null>(null);

  const triggerMonsterCaught = useCallback(
    (encounter: VisitorEncounter, reason: MonsterNoticeReason) => {
      if (monsterCaughtFiredRef.current) return;
      monsterCaughtFiredRef.current = true;
      clearTimers();
      setIsTalking(false);
      setIsHoldingBreath(false);
      setMonsterGaze('staring');

      const reasonText: Record<MonsterNoticeReason, string> = {
        stare: '化け物と目が合った。気づかれた瞬間、もう逃げられなかった。',
        voice: '扉越しに声を出してしまった。気配を悟られ、逃げられなかった。',
        open: '化け物の前で扉を開けてしまった。',
      };
      setFailReason(reasonText[reason]);
      setFailVisitorLabel(encounter.displayLabel);
      setPhase('JUMPSCARE');
      setCinematicEncounter(encounter);
    },
    [clearTimers, schedule]
  );

  const finishCinematic = useCallback(() => {
    setCinematicEncounter(null);
    setPhase('GAME_OVER');
  }, []);

  // 動画が再生できない端末では、従来の演出にする
  const fallbackCinematic = useCallback(() => {
    const encounter = cinematicEncounter;
    setCinematicEncounter(null);
    soundEngine.playMonsterScream();
    if (encounter && engineRef.current) {
      engineRef.current.playCinematicScare(encounter, () => setPhase('GAME_OVER'));
    } else {
      setPhase('GAME_OVER');
    }
  }, [cinematicEncounter]);

  const advanceAfterSafeOutcome = useCallback(
    (encounter: VisitorEncounter) => {
      clearTimers();
      setIsTalking(false);
      setIsHoldingBreath(false);
      setOutcomeText(encounter.safeMessage);
      setScreenBlackout(true);

      schedule(() => {
        setScreenBlackout(false);
        setPhase('OUTCOME');

        schedule(() => {
          const nextIdx = visitorIndex + 1;
          if (nextIdx >= queueRef.current.length) {
            soundEngine.stopAmbient();
            soundEngine.playMorningClear();
            setScreenBlackout(true);
            schedule(() => {
              setScreenBlackout(false);
              setPhase('VICTORY');
            }, 420);
          } else {
            setScreenBlackout(true);
            schedule(() => {
              setScreenBlackout(false);
              beginKnockForVisitor(nextIdx);
            }, 340);
          }
        }, 2100);
      }, 260);
    },
    [beginKnockForVisitor, clearTimers, schedule, visitorIndex]
  );

  const handlePeek = useCallback(() => {
    if (!currentEncounter || phase !== 'ROOM') return;
    setIsHoldingBreath(false);

    // Against the monster, peeking while it is staring right at the door = instant notice!
    if (currentEncounter.isMonster && monsterGazeRef.current === 'staring') {
      triggerMonsterCaught(currentEncounter, 'stare');
      return;
    }

    soundEngine.playPeepTransition();
    setScreenBlackout(true);
    setHasDoorScratchCue(false);

    const nextPeekCount = peekCount + 1;
    setPeekCount(nextPeekCount);

    schedule(() => {
      setScreenBlackout(false);
      setPhase('PEEPHOLE');

      if (currentEncounter.isMonster) {
        if (monsterGazeRef.current === 'staring') {
          triggerMonsterCaught(currentEncounter, 'stare');
          return;
        }
        if (nextPeekCount === 1) {
          soundEngine.playHeartbeat();
          soundEngine.playEerieSting();
        }
        return;
      }

      const isVisual = currentEncounter.anomalyMode === 'visual';
      const anomaly = isVisual ? currentEncounter.anomaly : null;
      if (anomaly === 'head_tilt' && nextPeekCount === 1) {
        soundEngine.playHeartbeat();
        soundEngine.playEerieSting();
      } else if (anomaly === 'second_peek' && nextPeekCount >= 2) {
        soundEngine.playEerieSting();
        soundEngine.playHeartbeat();
        engineRef.current?.triggerTensionFlicker();
        engineRef.current?.triggerBlackoutBlink(105);
      } else if (
        (anomaly === 'no_shadow' || anomaly === 'floating' || anomaly === 'behind_figure') &&
        nextPeekCount === 1
      ) {
        soundEngine.playHeartbeat();
      } else if (anomaly === 'blood_tint' && nextPeekCount === 1) {
        soundEngine.playFlickerBuzz();
        soundEngine.playEerieSting();
      } else if (
        (anomaly === 'hollow_eyes' || anomaly === 'split_mouth') &&
        nextPeekCount === 1
      ) {
        soundEngine.playEerieSting();
      }
    }, 150);
  }, [currentEncounter, peekCount, phase, schedule, triggerMonsterCaught]);

  // Timed natural horror shifts inside peephole (strictly visual-mode ghosts only!)
  useEffect(() => {
    if (
      phase !== 'PEEPHOLE' ||
      !currentEncounter ||
      currentEncounter.anomalyMode !== 'visual' ||
      isTalking
    ) {
      return;
    }

    const localTimers: number[] = [];
    const { anomaly } = currentEncounter;

    if (anomaly === 'morph_face' && !morphTriggeredRef.current) {
      localTimers.push(
        window.setTimeout(() => {
          soundEngine.playFlickerBuzz();
          engineRef.current?.triggerTensionFlicker();
          engineRef.current?.triggerBlackoutBlink(95);
          setMorphStage('distorting');
        }, 1900)
      );

      localTimers.push(
        window.setTimeout(() => {
          morphTriggeredRef.current = true;
          soundEngine.playEerieSting();
          soundEngine.playHeartbeat();
          engineRef.current?.triggerBlackoutBlink(130);
          localTimers.push(
            window.setTimeout(() => {
              setMorphStage('revealed');
            }, 130)
          );
        }, 3400)
      );
    }

    if (anomaly === 'second_peek' && peekCount === 1) {
      localTimers.push(
        window.setTimeout(() => {
          soundEngine.playFlickerBuzz();
          engineRef.current?.triggerBlackoutBlink(115);
        }, 1550)
      );
    }

    if (anomaly === 'creeping_closer') {
      // Gradually step closer on each subtle light/noise flicker cycle
      const pulseId = window.setInterval(() => {
        soundEngine.playFlickerBuzz();
        setCreepStep((prev) => (prev < 3 ? prev + 1 : prev));
      }, 3200);
      return () => {
        window.clearInterval(pulseId);
        for (const id of localTimers) {
          window.clearTimeout(id);
        }
      };
    }

    return () => {
      for (const id of localTimers) {
        window.clearTimeout(id);
      }
    };
  }, [currentEncounter, isTalking, peekCount, phase]);

  const isMonsterActive = Boolean(
    currentEncounter?.isMonster && (phase === 'ROOM' || phase === 'PEEPHOLE')
  );

  // Monster stealth gaze cycle: patrol -> warning -> staring (if caught peeking during staring, instant Game Over)
  useEffect(() => {
    if (!isMonsterActive || !currentEncounter) {
      return;
    }

    let cancelled = false;
    let cycleTimer: number | null = null;

    const runCycle = (nextState: MonsterGazeState) => {
      if (cancelled || monsterSurvivedRef.current || monsterCaughtFiredRef.current) return;
      setMonsterGaze(nextState);
      monsterGazeRef.current = nextState;

      if (nextState === 'patrol') {
        if (phaseRef.current === 'ROOM') {
          soundEngine.playMonsterStep();
        }
        cycleTimer = window.setTimeout(() => runCycle('warning'), 3400);
      } else if (nextState === 'warning') {
        soundEngine.playMonsterWarning();
        engineRef.current?.triggerTensionFlicker();
        cycleTimer = window.setTimeout(() => runCycle('staring'), 1450);
      } else {
        // Staring straight through the peephole
        soundEngine.playMonsterStep();
        engineRef.current?.triggerBlackoutBlink(105);
        if (phaseRef.current === 'PEEPHOLE') {
          triggerMonsterCaught(currentEncounter, 'stare');
          return;
        }
        cycleTimer = window.setTimeout(() => runCycle('patrol'), 2200);
      }
    };

    cycleTimer = window.setTimeout(() => runCycle('warning'), 3400);

    return () => {
      cancelled = true;
      if (cycleTimer !== null) {
        window.clearTimeout(cycleTimer);
      }
    };
  }, [currentEncounter, isMonsterActive, triggerMonsterCaught]);

  // Monster silent departure timer (advances while staying out of sight inside ROOM)
  useEffect(() => {
    if (!currentEncounter?.isMonster || phase !== 'ROOM') {
      return;
    }

    const intervalId = window.setInterval(() => {
      if (monsterSurvivedRef.current || monsterCaughtFiredRef.current) {
        window.clearInterval(intervalId);
        return;
      }
      const durationSec = isHoldingBreath ? 9.5 : peekCount > 0 ? 12.5 : 17.5;
      monsterElapsedRef.current = Math.min(1, monsterElapsedRef.current + 0.1 / durationSec);
      const next = monsterElapsedRef.current;
      setMonsterProgress(next);

      if (next >= 1) {
        monsterSurvivedRef.current = true;
        window.clearInterval(intervalId);
        soundEngine.playMonsterLeave();
        advanceAfterSafeOutcome(currentEncounter);
      }
    }, 100);

    return () => window.clearInterval(intervalId);
  }, [advanceAfterSafeOutcome, currentEncounter, isHoldingBreath, peekCount, phase]);

  const handleToggleTalk = useCallback(
    (open: boolean) => {
      if (open && currentEncounter?.isMonster) {
        // Speaking alerts the monster immediately!
        triggerMonsterCaught(currentEncounter, 'voice');
        return;
      }
      soundEngine.playPeepTransition();
      setIsTalking(open);
    },
    [currentEncounter, triggerMonsterCaught]
  );

  const handleAskQuestion = useCallback(
    (questionId: QuestionId) => {
      if (!currentEncounter || phase !== 'PEEPHOLE') return;
      const option = QUESTION_OPTIONS.find((q) => q.id === questionId);
      if (!option) return;

      const prevCount = askCounts[questionId] ?? 0;
      const nextCount = prevCount + 1;
      const lastEntry = dialogueLog[dialogueLog.length - 1] ?? null;

      const { reply, attitudeNote, isEerieCue } = getDialogueReply({
        characterId: currentEncounter.character.id,
        isGhost: currentEncounter.isGhost,
        anomaly: currentEncounter.anomaly,
        anomalyMode: currentEncounter.anomalyMode,
        questionId,
        askCountForThisQuestion: nextCount,
        lastQuestionId: lastEntry?.questionId ?? null,
        totalTurns: dialogueLog.length,
      });

      setAskCounts((prev) => ({ ...prev, [questionId]: nextCount }));
      setDialogueLog((prev) => [
        ...prev,
        {
          questionId,
          question: option.label,
          reply,
          attitudeNote,
        },
      ]);

      if (questionId === 'who') {
        setHasIntroduced(true);
      }

      // Dialogue-only cues stay strictly inside speech (no visual flicker/zoom overlap)
      setIsTenseReaction(isEerieCue);
    },
    [askCounts, currentEncounter, dialogueLog, phase]
  );

  const handleStepBack = useCallback(() => {
    if (phase !== 'PEEPHOLE' || !currentEncounter) return;
    soundEngine.playPeepTransition();
    setIsTalking(false);
    setScreenBlackout(true);

    schedule(() => {
      setScreenBlackout(false);
      setPhase('ROOM');

      if (
        currentEncounter.anomalyMode === 'visual' &&
        currentEncounter.anomaly === 'second_peek' &&
        peekCount === 1 &&
        !secondPeekScratchFiredRef.current
      ) {
        secondPeekScratchFiredRef.current = true;
        schedule(() => {
          soundEngine.playDoorScratch();
          engineRef.current?.triggerKnockImpact();
          setHasDoorScratchCue(true);
          schedule(() => {
            engineRef.current?.triggerKnockImpact();
          }, 460);
        }, 540);
      }
    }, 150);
  }, [currentEncounter, peekCount, phase, schedule]);

  const triggerGameOverScare = useCallback(
    (encounter: VisitorEncounter) => {
      clearTimers();
      setIsTalking(false);
      setFailReason(encounter.failHint);
      setFailVisitorLabel(encounter.displayLabel);
      setPhase('JUMPSCARE');

      // Woman's scream sound effect synced with cinematic Phaser shutter sequence
      soundEngine.playWomanScream();

      if (engineRef.current) {
        engineRef.current.playCinematicScare(encounter, () => {
          setPhase('GAME_OVER');
        });
      } else {
        schedule(() => setPhase('GAME_OVER'), 1100);
      }
    },
    [clearTimers, schedule]
  );

  const handleDecision = useCallback(
    (decision: PlayerDecision) => {
      if (!currentEncounter || (phase !== 'PEEPHOLE' && phase !== 'ROOM')) return;

      if (currentEncounter.isMonster) {
        if (decision === 'open') {
          triggerMonsterCaught(currentEncounter, 'open');
        } else {
          // Choosing not to open smoothly pulls back into silent hiding inside ROOM
          soundEngine.playPeepTransition();
          setIsTalking(false);
          setIsHoldingBreath(true);
          if (phase === 'PEEPHOLE') {
            setScreenBlackout(true);
            schedule(() => {
              setScreenBlackout(false);
              setPhase('ROOM');
            }, 140);
          }
        }
        return;
      }

      clearTimers();
      setIsTalking(false);

      if (decision !== currentEncounter.correctAction) {
        triggerGameOverScare(currentEncounter);
        return;
      }

      if (decision === 'open') {
        soundEngine.playDoorLatchSafe();
      } else {
        soundEngine.playFootstepsAway();
      }

      advanceAfterSafeOutcome(currentEncounter);
    },
    [
      advanceAfterSafeOutcome,
      clearTimers,
      currentEncounter,
      phase,
      schedule,
      triggerGameOverScare,
      triggerMonsterCaught,
    ]
  );

  const showHud =
    phase === 'KNOCKING' || phase === 'ROOM' || phase === 'PEEPHOLE' || phase === 'OUTCOME';

  return (
    <main className="relative w-full h-dvh overflow-hidden bg-[#040405] text-[#e6e3dc]">
      {/* LIVE PHASER 3 ENGINE CANVAS (powers genkan room, circular peephole lens, lighting, dust & scare transitions) */}
      <div
        ref={phaserHostRef}
        className="fixed inset-0 z-0 w-full h-full overflow-hidden"
        aria-hidden="true"
      />

      {/* Minimal Top HUD */}
      {showHud && (
        <header className="pointer-events-none fixed top-0 inset-x-0 z-40 flex items-center justify-between px-5 sm:px-7 py-4 sm:py-5">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm tracking-[0.16em] text-[#d5d0c6]/85 font-horror-mono drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">
            <span>{currentHour}</span>
            <span className="opacity-45" aria-hidden="true">·</span>
            <span className="opacity-75">
              {visitorIndex + 1} / {queue.length || NIGHT_LENGTH}
            </span>
          </div>
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={muted ? '音声をオンにする' : '音声をオフにする'}
            className="pointer-events-auto flex items-center justify-center w-11 h-11 text-[#d5d0c6]/80 hover:text-[#f5f2eb] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c7bfb0]/60"
          >
            {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>
        </header>
      )}

      {/* Audio Toggle on Title / End screens */}
      {!showHud && (
        <button
          type="button"
          onClick={handleToggleMute}
          aria-label={muted ? '音声をオンにする' : '音声をオフにする'}
          className="fixed top-4 right-5 z-40 flex items-center justify-center w-11 h-11 text-[#d5d0c6]/70 hover:text-[#f5f2eb] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c7bfb0]/60"
        >
          {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
        </button>
      )}

      {/* Clickable Peephole Hotspot inside ROOM view */}
      {phase === 'ROOM' && (
        <button
          type="button"
          onClick={handlePeek}
          aria-label="ドアスコープを覗く"
          className="group fixed left-1/2 top-[16%] -translate-x-1/2 -translate-y-1/2 z-20 w-20 h-20 sm:w-24 sm:h-24 rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d6c9ad]/70"
        >
          <span className="absolute inset-3 rounded-full border border-[#d4c49c]/0 group-hover:border-[#d4c49c]/45 transition-colors duration-200" />
        </button>
      )}

      {/* TITLE OVERLAY */}
      {phase === 'TITLE' && (
        <section className="fixed inset-0 z-20 flex flex-col items-center justify-center px-6 text-center">
          <div className="animate-slow-fade flex flex-col items-center max-w-lg">
            <h1 className="font-horror-serif text-[clamp(2.6rem,7vw,4.75rem)] font-semibold tracking-[0.22em] text-[#edeae2] leading-tight drop-shadow-[0_4px_24px_rgba(0,0,0,0.92)]">
              KNOCK KNOCK
            </h1>
            <p className="mt-4 font-horror-serif text-sm sm:text-base tracking-[0.18em] text-[#c7c2b7]/90">
              深夜、玄関のドアが鳴った。
            </p>
            <p className="mt-5 text-xs tracking-[0.18em] text-[#9a9488]">
              全25名の訪問者 · 化け物に気づかれたら終わり
            </p>
            <p className="mt-4 text-xs sm:text-[13px] leading-relaxed tracking-wide text-[#a8a298] max-w-sm">
              ドアスコープを覗き、見た目か会話のどちらか一方に現れる異変を見極めよ。
              <br />
              違和感があれば離れて、もう一度確かめること。
            </p>
            <button
              type="button"
              onClick={handleStartGame}
              className="mt-10 min-h-[48px] px-10 text-sm font-medium tracking-[0.28em] text-[#f0ede6] bg-[#141312]/80 border border-[#7c7567] hover:bg-[#24221f] hover:border-[#bfb6a4] active:scale-[0.98] transition-all duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dfd7c8]/70"
            >
              始める
            </button>
          </div>
        </section>
      )}

      {/* KNOCKING CUE */}
      {phase === 'KNOCKING' && (
        <div className="pointer-events-none fixed inset-x-0 bottom-14 sm:bottom-16 z-20 flex justify-center px-6">
          <p
            className={`font-horror-serif text-sm sm:text-base tracking-[0.26em] drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)] animate-slow-fade ${
              currentEncounter?.isMonster ? 'text-[#cf9a93]/95' : 'text-[#ddd8cd]/90'
            }`}
          >
            {currentEncounter?.isMonster ? 'ドォン……、ドォン……' : 'コン、コン、コン……'}
          </p>
        </div>
      )}

      {/* ROOM ACTION BAR */}
      {phase === 'ROOM' && (
        <div className="fixed inset-x-0 bottom-8 sm:bottom-12 z-20 flex flex-col items-center gap-3.5 px-4">
          {currentEncounter?.isMonster ? (
            <div className="flex flex-col items-center gap-2 max-w-sm text-center">
              <p
                className={`font-horror-serif text-xs sm:text-sm tracking-[0.2em] drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] animate-slow-fade ${
                  monsterGaze === 'staring'
                    ? 'text-[#d98880]'
                    : monsterGaze === 'warning'
                    ? 'text-[#cf9d95]'
                    : 'text-[#c4bdb0]/90'
                }`}
              >
                {monsterGaze === 'staring'
                  ? '……ピタッと、足音が扉の前で止まった。今は覗くな。'
                  : monsterGaze === 'warning'
                  ? '……重い気配が、扉の向こうで止まりかけている。'
                  : peekCount > 0 || isHoldingBreath
                  ? '……息を潜めて、やり過ごせ。'
                  : '……普通のノックではなかった。'}
              </p>
              {(peekCount > 0 || isHoldingBreath) && (
                <div
                  className="w-44 h-[2px] bg-[#2a2824]/80 overflow-hidden"
                  aria-label="やり過ごすまでの時間"
                >
                  <div
                    className="h-full bg-[#b8b0a2]/80 transition-[width] duration-100 ease-linear"
                    style={{ width: `${Math.round(monsterProgress * 100)}%` }}
                  />
                </div>
              )}
            </div>
          ) : (
            hasDoorScratchCue && (
              <p className="font-horror-serif text-xs sm:text-sm tracking-[0.2em] text-[#cf9d95] drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] animate-slow-fade">
                ……何かがドアを引っ掻いた。
              </p>
            )
          )}

          <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 w-full max-w-md">
            <button
              type="button"
              onClick={handlePeek}
              className={`flex items-center justify-center gap-2 min-h-[48px] px-7 text-sm font-medium tracking-[0.2em] text-[#f2efe8] border active:scale-[0.98] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dfd7c8]/70 ${
                hasDoorScratchCue || (currentEncounter?.isMonster && monsterGaze === 'staring')
                  ? 'bg-[#2a1d1b]/95 border-[#a36f67] hover:bg-[#382623]'
                  : 'bg-[#141312]/90 border-[#7d7669] hover:bg-[#24221f] hover:border-[#bab19e]'
              }`}
            >
              <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{peekCount > 0 ? 'もう一度覗く' : '覗く'}</span>
            </button>

            {peekCount > 0 && currentEncounter?.isMonster ? (
              <>
                <button
                  type="button"
                  onClick={() => handleDecision('open')}
                  className="min-h-[48px] px-5 text-sm font-medium tracking-wider text-[#ece8df] bg-[#1a1917]/90 border border-[#5f5a50] hover:bg-[#2b2925] hover:border-[#9e9584] active:scale-[0.98] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dfd7c8]/70"
                >
                  ドアを開ける
                </button>
                <button
                  type="button"
                  onClick={() => setIsHoldingBreath((prev) => !prev)}
                  className={`min-h-[48px] px-5 text-sm font-medium tracking-wider border active:scale-[0.98] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c7bfb0]/60 ${
                    isHoldingBreath
                      ? 'text-[#f2efe8] bg-[#161918]/95 border-[#7a857e]'
                      : 'text-[#d8d3c8] bg-[#141312]/90 border-[#575249] hover:bg-[#201e1c] hover:border-[#8f8778]'
                  }`}
                >
                  {isHoldingBreath ? '息を潜めている…' : '息を潜める'}
                </button>
              </>
            ) : (
              peekCount > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => handleDecision('open')}
                    className="min-h-[48px] px-5 text-sm font-medium tracking-wider text-[#ece8df] bg-[#1a1917]/90 border border-[#5f5a50] hover:bg-[#2b2925] hover:border-[#9e9584] active:scale-[0.98] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dfd7c8]/70"
                  >
                    ドアを開ける
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDecision('ignore')}
                    className="min-h-[48px] px-5 text-sm font-medium tracking-wider text-[#e8d9d4] bg-[#1e1313]/90 border border-[#613c38] hover:bg-[#2e1c1b] hover:border-[#995c55] active:scale-[0.98] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b87169]/70"
                  >
                    開けない
                  </button>
                </>
              )
            )}
          </div>
        </div>
      )}

      {/* TRANSPARENT PEEPHOLE CONTROLS & DIALOGUE PANEL */}
      {phase === 'PEEPHOLE' && currentEncounter && (
        <PeepholeHUD
          encounter={currentEncounter}
          isTalking={isTalking}
          isTenseReaction={isTenseReaction}
          dialogueLog={dialogueLog}
          hasIntroduced={hasIntroduced}
          monsterGaze={monsterGaze}
          onToggleTalk={handleToggleTalk}
          onAskQuestion={handleAskQuestion}
          onStepBack={handleStepBack}
          onDecide={handleDecision}
          disabled={screenBlackout}
        />
      )}

      {/* BRIEF SAFE OUTCOME BETWEEN VISITORS */}
      {phase === 'OUTCOME' && (
        <section className="fixed inset-0 z-30 flex flex-col items-center justify-center w-full h-full bg-[#040405] px-6 text-center">
          <p className="font-horror-serif text-base sm:text-lg tracking-[0.16em] text-[#d8d3c8] animate-slow-fade max-w-md leading-relaxed">
            {outcomeText}
          </p>
        </section>
      )}

      {/* VICTORY */}
      {phase === 'VICTORY' && (
        <section className="fixed inset-0 z-20 flex flex-col items-center justify-center px-6 text-center bg-[#0d1216]/32">
          <div className="animate-slow-fade flex flex-col items-center max-w-md">
            <p className="font-horror-mono text-sm tracking-[0.28em] text-[#e6e1d4]/85">
              06:00
            </p>
            <h2 className="mt-3 font-horror-serif text-[clamp(2.2rem,5.5vw,3.6rem)] font-semibold tracking-[0.2em] text-[#f5f2ea] drop-shadow-[0_4px_20px_rgba(0,0,0,0.85)]">
              朝が来た
            </h2>
            <p className="mt-5 text-sm leading-relaxed tracking-wider text-[#d9d5cb] drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
              すべての訪問者を見極め、無事に夜を越えた。
            </p>
            <button
              type="button"
              onClick={handleStartGame}
              className="mt-10 min-h-[48px] px-9 text-sm font-medium tracking-[0.24em] text-[#f4f1ea] bg-[#14171a]/80 border border-[#969185] hover:bg-[#23282e] hover:border-[#dbd4c5] active:scale-[0.98] transition-all duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ebe6da]/70"
            >
              もう一度遊ぶ
            </button>
          </div>
        </section>
      )}

      {/* GAME OVER SCREEN */}
      {phase === 'GAME_OVER' && (
        <section className="fixed inset-0 z-30 flex flex-col items-center justify-center w-full h-full bg-[#030304] px-6 text-center">
          <div className="animate-slow-fade flex flex-col items-center max-w-md">
            <h2 className="font-horror-serif text-[clamp(2rem,5.5vw,3.2rem)] font-semibold tracking-[0.22em] text-[#b34d47]">
              GAME OVER
            </h2>
            {failVisitorLabel && (
              <p className="mt-4 text-xs sm:text-sm tracking-[0.14em] text-[#9c9589]">
                {failVisitorLabel}
              </p>
            )}
            <p className="mt-3 font-horror-serif text-sm sm:text-base leading-relaxed tracking-wider text-[#d5cfc4]">
              {failReason}
            </p>
            <div className="mt-6 flex items-center gap-3 text-xs tracking-[0.18em] text-[#8d877c] font-horror-mono">
              <span>時刻 {currentHour}</span>
              <span aria-hidden="true">·</span>
              <span>
                生存 {visitorIndex} / {queue.length || NIGHT_LENGTH}
              </span>
            </div>
            <button
              type="button"
              onClick={handleStartGame}
              className="mt-10 min-h-[48px] px-9 text-sm font-medium tracking-[0.22em] text-[#f0ede6] bg-[#1a1312] border border-[#734a46] hover:bg-[#291b1a] hover:border-[#b06d66] active:scale-[0.98] transition-all duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b87169]/70"
            >
              もう一度やり直す
            </button>
          </div>
        </section>
      )}

      {cinematicEncounter && (
        <MonsterCinematic onDone={finishCinematic} onError={fallbackCinematic} />
      )}

      {/* Smooth shutter fade transition */}
      <div
        className={`pointer-events-none fixed inset-0 z-50 bg-black transition-opacity duration-150 ${
          screenBlackout ? 'opacity-100' : 'opacity-0'
        }`}
        aria-hidden="true"
      />
    </main>
  );
}

export default App;
