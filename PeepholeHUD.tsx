import { useEffect, useRef, useState } from 'react';
import { EyeOff, MessageSquare, X } from 'lucide-react';
import {
  QUESTION_OPTIONS,
  type DialogueEntry,
  type QuestionId,
} from '../game/dialogues';
import { soundEngine } from '../game/sound';
import type { PlayerDecision, VisitorEncounter } from '../game/types';

interface PeepholeHUDProps {
  encounter: VisitorEncounter;
  isTalking: boolean;
  isTenseReaction: boolean;
  dialogueLog: DialogueEntry[];
  hasIntroduced: boolean;
  onToggleTalk: (open: boolean) => void;
  onAskQuestion: (questionId: QuestionId) => void;
  onStepBack: () => void;
  onDecide: (decision: PlayerDecision) => void;
  disabled: boolean;
}

/**
 * Transparent, restrained React UI overlay mounted above the live Phaser 3
 * peephole viewport. Contains zero image processing or cheap CSS effects —
 * all visuals, lens masking, lighting, dust, and animations run inside Phaser.
 */
export function PeepholeHUD({
  encounter,
  isTalking,
  isTenseReaction,
  dialogueLog,
  hasIntroduced,
  onToggleTalk,
  onAskQuestion,
  onStepBack,
  onDecide,
  disabled,
}: PeepholeHUDProps) {
  const latestEntry = dialogueLog[dialogueLog.length - 1] ?? null;
  const previousEntries = dialogueLog.slice(Math.max(0, dialogueLog.length - 3), -1);

  const [typedText, setTypedText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const logRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!latestEntry) {
      setTypedText('');
      setIsTyping(false);
      return;
    }

    const full = latestEntry.reply;
    setTypedText('');
    setIsTyping(true);
    let idx = 0;

    const timer = window.setInterval(() => {
      idx += 1;
      setTypedText(full.slice(0, idx));
      if (idx % 3 === 1 && idx < full.length - 1) {
        const ch = full[idx];
        if (ch !== '「' && ch !== '」' && ch !== '…' && ch !== '。' && ch !== '、' && ch !== ' ') {
          soundEngine.playMuffledVoice(encounter.character.id, encounter.isGhost && isTenseReaction);
        }
      }
      if (idx >= full.length) {
        window.clearInterval(timer);
        setIsTyping(false);
      }
    }, 24);

    return () => window.clearInterval(timer);
  }, [encounter.character.id, encounter.isGhost, isTenseReaction, latestEntry]);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [dialogueLog.length, typedText]);

  const handleSkipType = () => {
    if (latestEntry && isTyping) {
      setTypedText(latestEntry.reply);
      setIsTyping(false);
    }
  };

  if (!isTalking) {
    return (
      <div className="pointer-events-none fixed inset-x-0 bottom-6 sm:bottom-10 z-20 flex flex-col items-center gap-2.5 px-4">
        {latestEntry && (
          <button
            type="button"
            onClick={() => onToggleTalk(true)}
            className="pointer-events-auto max-w-md px-3 py-1.5 text-center text-xs tracking-wide text-[#bdb7aa]/85 hover:text-[#eeeae1] truncate cursor-pointer transition-colors"
          >
            直前の言葉：{latestEntry.reply}
          </button>
        )}

        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 w-full max-w-lg">
          <button
            type="button"
            disabled={disabled}
            onClick={onStepBack}
            className="flex items-center justify-center gap-1.5 min-h-[46px] px-4 text-sm font-medium tracking-wide text-[#cbc6bb] bg-[#0e0e10]/90 border border-[#3a3833] hover:border-[#787266] hover:text-[#f2efe8] active:scale-[0.98] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c7bfb0]/60"
          >
            <EyeOff className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>離れる</span>
          </button>

          <button
            type="button"
            disabled={disabled}
            onClick={() => onToggleTalk(true)}
            className="flex items-center justify-center gap-1.5 min-h-[46px] px-5 text-sm font-medium tracking-wider text-[#e8e3d6] bg-[#141716]/92 border border-[#565c56] hover:bg-[#1e2321] hover:border-[#949e94] active:scale-[0.98] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c7d0c7]/60"
          >
            <MessageSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>話す</span>
          </button>

          <button
            type="button"
            disabled={disabled}
            onClick={() => onDecide('open')}
            className="min-h-[46px] px-5 text-sm font-medium tracking-wider text-[#f2efe8] bg-[#1c1b19]/92 border border-[#6e685c] hover:bg-[#2c2925] hover:border-[#a89f8e] active:scale-[0.98] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dfd7c8]/70"
          >
            ドアを開ける
          </button>

          <button
            type="button"
            disabled={disabled}
            onClick={() => onDecide('ignore')}
            className="min-h-[46px] px-5 text-sm font-medium tracking-wider text-[#e8d9d4] bg-[#1c1313]/92 border border-[#5c3b37] hover:bg-[#2b1c1b] hover:border-[#995c55] active:scale-[0.98] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b87169]/70"
          >
            開けない
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-3 sm:bottom-6 z-20 flex justify-center px-3 sm:px-6">
      <div className="pointer-events-auto flex flex-col w-full max-w-xl bg-[#09090b]/94 backdrop-blur-[2px] border border-[#2d2b27] px-4 sm:px-5 py-3.5 sm:py-4">
        {/* Dialogue header (neutral non-spoiling label) */}
        <div className="flex items-center justify-between gap-4 pb-2 border-b border-[#22201d]">
          <span className="font-horror-serif text-xs sm:text-sm tracking-[0.18em] text-[#cfc9bc]">
            {hasIntroduced ? '扉の向こう（会話中）' : '扉の向こうの人物'}
          </span>
          <button
            type="button"
            onClick={() => onToggleTalk(false)}
            className="flex items-center gap-1 min-h-[34px] px-2.5 text-xs tracking-wider text-[#b5afa2] hover:text-[#f0ede6] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c7bfb0]/60"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            <span>会話を終える</span>
          </button>
        </div>

        {/* Transcript & latest reply */}
        <div
          ref={logRef}
          onClick={handleSkipType}
          className="dialogue-scroll mt-2.5 max-h-[126px] sm:max-h-[146px] overflow-y-auto pr-1 space-y-2 cursor-pointer"
        >
          {previousEntries.map((entry, idx) => (
            <div
              key={`${entry.questionId}-${idx}`}
              className="text-xs leading-relaxed text-[#7c776d] space-y-0.5"
            >
              <p className="opacity-80">あなた：{entry.question}</p>
              <p>{entry.reply}</p>
            </div>
          ))}

          {latestEntry ? (
            <div className="space-y-1 pt-0.5">
              <p className="text-xs tracking-wide text-[#9c9689]">
                あなた：{latestEntry.question}
              </p>
              <p className="font-horror-serif text-sm sm:text-[15px] leading-relaxed tracking-wide text-[#eeeae1] min-h-[1.6em]">
                {typedText || latestEntry.reply.slice(0, 1)}
              </p>
              {!isTyping && latestEntry.attitudeNote && (
                <p className="text-[11px] sm:text-xs tracking-wider text-[#9b9588] animate-slow-fade">
                  {latestEntry.attitudeNote}
                </p>
              )}
            </div>
          ) : (
            <p className="font-horror-serif text-sm leading-relaxed tracking-wider text-[#9d978b] py-1.5">
              ドア越しに声をかけることができる。質問を選んでください。
            </p>
          )}
        </div>

        {/* Selectable Question Buttons */}
        <div className="mt-3 pt-2.5 border-t border-[#22201d] grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-2">
          {QUESTION_OPTIONS.map((q) => {
            const askedBefore = dialogueLog.some((e) => e.questionId === q.id);
            return (
              <button
                key={q.id}
                type="button"
                disabled={disabled}
                onClick={() => onAskQuestion(q.id)}
                className={`min-h-[42px] px-3.5 text-left text-xs sm:text-[13px] tracking-wide border transition-all duration-150 active:scale-[0.99] cursor-pointer disabled:opacity-40 whitespace-nowrap truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c7bfb0]/60 ${
                  q.id === 'repeat' && dialogueLog.length > 0
                    ? 'bg-[#181614] border-[#524c42] text-[#e5e0d5] hover:bg-[#25221e] hover:border-[#8c8273]'
                    : askedBefore
                    ? 'bg-[#101012] border-[#2c2a27] text-[#9b9589] hover:bg-[#1a1917] hover:text-[#dcd7cc]'
                    : 'bg-[#131315] border-[#3a3732] text-[#dcd7cc] hover:bg-[#1f1e1b] hover:border-[#787265]'
                }`}
              >
                {q.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
