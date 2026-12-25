import React, { useState, useEffect, useRef } from 'react';
import type { Problem } from '../types';
import { DynamiteIcon } from './icons/GameIcons';
import { Language, t } from '../services/translation';

interface MathModalProps {
  problem: Problem;
  onSolve: (isCorrect: boolean, useDynamite: boolean) => void;
  onWrongAnswer: () => void;
  lockedUntil: number; // timestamp until which answers are not accepted
  dynamiteCount: number;
  language: Language;
  title: string;
  allowDynamite: boolean;
}

const getSecondsLeft = (until: number) => Math.max(0, Math.ceil((until - Date.now()) / 1000));

const useCountdown = (until: number): number => {
  const [secondsLeft, setSecondsLeft] = useState(() => getSecondsLeft(until));
  useEffect(() => {
    setSecondsLeft(getSecondsLeft(until));
    if (getSecondsLeft(until) === 0) return;
    const timer = setInterval(() => {
      const left = getSecondsLeft(until);
      setSecondsLeft(left);
      if (left === 0) clearInterval(timer);
    }, 200);
    return () => clearInterval(timer);
  }, [until]);
  return secondsLeft;
};

export const MathModal: React.FC<MathModalProps> = ({ problem, onSolve, onWrongAnswer, lockedUntil, dynamiteCount, language, title, allowDynamite }) => {
  const [answer, setAnswer] = useState('');
  const [isWrong, setIsWrong] = useState(false);
  const [useDynamite, setUseDynamite] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Helper to generate and shuffle hints
  const generateShuffledHints = (correctAnswer: number) => {
    const hints = new Set<number>([correctAnswer]);
    while (hints.size < 3) {
        const offset = Math.floor(Math.random() * 10) + 1;
        let wrongAnswer = correctAnswer + (Math.random() < 0.5 ? offset : -offset);
        if (wrongAnswer < 0) {
          wrongAnswer = correctAnswer + offset;
        }
        hints.add(wrongAnswer);
    }
    return Array.from(hints).sort(() => Math.random() - 0.5);
  };

  const [currentHints, setCurrentHints] = useState<number[]>(problem.hints || []);
  const [wrongHint, setWrongHint] = useState<number | null>(null);

  const secondsLeft = useCountdown(lockedUntil);
  const isLocked = secondsLeft > 0;

  useEffect(() => {
    if (isLocked) return;
    // Prevent auto-focus on mobile to avoid the keyboard covering the UI.
    // iPadOS Safari identifies itself as a Mac, so check for a touch screen instead of the user agent.
    const isTouch = window.matchMedia('(pointer: coarse)').matches;
    if (!isTouch) {
      inputRef.current?.focus();
    }
  }, [isLocked]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isLocked || answer === '') return;
    const isCorrect = Number(answer) === problem.answer;
    if (isCorrect) {
      onSolve(true, useDynamite);
    } else {
      onWrongAnswer();
      setIsWrong(true);
      setAnswer('');
      setTimeout(() => setIsWrong(false), 1000);
    }
  };

  const handleHintClick = (hint: number) => {
    if (hint === problem.answer) {
      onSolve(true, useDynamite);
    } else {
      // Set the wrong hint to trigger the animation
      onWrongAnswer();
      setWrongHint(hint);
      
      // After the animation finishes, clear the wrong state and generate new hints
      setTimeout(() => {
        setWrongHint(null);
        setCurrentHints(generateShuffledHints(problem.answer));
      }, 820); // Sync with shake animation
    }
  };

  const wrongAnswerClasses = isWrong ? 'animate-shake border-red-500' : 'border-gray-600';
  const dynamiteActiveClasses = useDynamite ? 'ring-2 ring-red-500 ring-offset-2 ring-offset-stone-800 animate-pulse' : '';

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-20">
      <div className="bg-stone-800 p-4 sm:p-8 short:p-4 rounded-lg shadow-2xl border border-stone-700 w-full max-w-md mx-4 max-h-[95%] overflow-y-auto">
        <div className="flex justify-between items-start">
            <div className="flex-grow">
                <h2 className="text-2xl sm:text-3xl short:text-xl font-bold text-center text-yellow-300 mb-4 sm:mb-6 short:mb-1">
                {title}
                </h2>
                <p className="text-center text-4xl sm:text-5xl short:text-3xl font-bold mb-6 sm:mb-8 short:mb-2 text-white tabular-nums">
                {problem.question}
                </p>
            </div>
            {allowDynamite && dynamiteCount > 0 && (
                 <button
                    onClick={() => setUseDynamite(d => !d)}
                    disabled={dynamiteCount <= 0}
                    className={`relative p-2 rounded-full transition-all ${dynamiteActiveClasses} ${dynamiteCount > 0 ? 'bg-stone-700 hover:bg-stone-600' : 'bg-stone-900 opacity-50 cursor-not-allowed'}`}
                    title={t('dynamiteTitle', language, { dynamiteCount })}
                >
                    <DynamiteIcon className="w-10 h-10" />
                    <span className="absolute -top-1 -right-1 bg-red-600 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
                        {dynamiteCount}
                    </span>
                </button>
            )}
        </div>
        <form onSubmit={handleSubmit}>
          <input
            ref={inputRef}
            type="number"
            inputMode="numeric"
            value={answer}
            disabled={isLocked}
            onChange={(e) => setAnswer(e.target.value)}
            className={`w-full p-4 short:p-1 text-3xl text-center bg-stone-900 rounded-md border-2 focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all ${wrongAnswerClasses}`}
          />
          
          {(isLocked || currentHints.length > 0) && (
            <p role="status" className={`mt-6 short:mt-2 text-center text-sm ${isLocked ? 'text-red-300 font-bold' : 'text-stone-400'}`}>
              {isLocked ? t('wrongAnswerWait', language, { seconds: secondsLeft }) : t('pickAnswer', language)}
            </p>
          )}
          {currentHints.length > 0 && (
            <div className="mt-3 short:mt-1 text-center">
              <div className="flex justify-center gap-4">
                {currentHints.map((hint, index) => (
                  <button
                    key={`${hint}-${index}`}
                    type="button"
                    onClick={() => handleHintClick(hint)}
                    disabled={isLocked}
                    className={`flex-1 max-w-[6rem] min-w-0 py-3 short:py-2 font-bold text-xl rounded-md transition-all duration-200 text-white shadow-lg ${
                      wrongHint === hint
                        ? 'animate-shake bg-red-600'
                        : 'bg-blue-600 hover:bg-blue-700 disabled:bg-blue-600/40'
                    }`}
                  >
                    {hint}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-4 mt-6 short:mt-3">
            <button
                type="button"
                onClick={() => onSolve(false, false)}
                className="flex-1 bg-gray-600 hover:bg-gray-700 text-white font-bold py-3 short:py-2 px-4 rounded-md transition-colors"
            >
                {t('cancel', language)}
            </button>
            <button
                type="submit"
                disabled={isLocked}
                className="flex-1 bg-green-600 hover:bg-green-700 disabled:bg-green-600/40 text-white font-bold py-3 short:py-2 px-4 rounded-md transition-colors"
            >
                {t('check', language)}
            </button>
          </div>
        </form>
      </div>
      {/* FIX: Removed 'jsx' prop from style tag as it's not supported in standard React. */}
      <style>{`
        @keyframes shake {
          10%, 90% { transform: translate3d(-1px, 0, 0); }
          20%, 80% { transform: translate3d(2px, 0, 0); }
          30%, 50%, 70% { transform: translate3d(-4px, 0, 0); }
          40%, 60% { transform: translate3d(4px, 0, 0); }
        }
        .animate-shake {
          animation: shake 0.82s cubic-bezier(.36,.07,.19,.97) both;
        }
      `}</style>
    </div>
  );
};