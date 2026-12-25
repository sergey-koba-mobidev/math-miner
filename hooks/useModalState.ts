import { useState, useCallback } from 'react';
import type { Problem } from '../types';

export interface MathModalState {
  problem: Problem;
  type: 'dig' | 'superpower';
  row?: number;
  col?: number;
}

// Seconds to wait after the 1st, 2nd, 3rd... wrong answer in a row
const WRONG_ANSWER_DELAYS = [3, 5, 8];

export const useModalState = () => {
    const [mathModalState, setMathModalState] = useState<MathModalState | null>(null);
    // Kept outside of the modal, so that closing it and picking another cell does not skip the delay.
    const [wrongAnswers, setWrongAnswers] = useState(0);
    const [answersLockedUntil, setAnswersLockedUntil] = useState(0);

    const handleWrongAnswer = useCallback(() => {
        const delay = WRONG_ANSWER_DELAYS[Math.min(wrongAnswers, WRONG_ANSWER_DELAYS.length - 1)];
        setAnswersLockedUntil(Date.now() + delay * 1000);
        setWrongAnswers(wrongAnswers + 1);
    }, [wrongAnswers]);
    const resetWrongAnswers = useCallback(() => setWrongAnswers(0), []);

    const [rewardMessage, setRewardMessage] = useState<string | null>(null);
    const [freeUpgradeInfo, setFreeUpgradeInfo] = useState<{ name: string; stats: string } | null>(null);
    
    const [isShopOpen, setIsShopOpen] = useState(false);
    const [isBestiaryOpen, setIsBestiaryOpen] = useState(false);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [isTutorialOpen, setIsTutorialOpen] = useState(false);
    
    const [isResetConfirmationOpen, setIsResetConfirmationOpen] = useState(false);
    const [isRegenerateConfirmationOpen, setIsRegenerateConfirmationOpen] = useState(false);

    return {
        mathModalState, setMathModalState,
        answersLockedUntil, handleWrongAnswer, resetWrongAnswers,
        rewardMessage, setRewardMessage,
        freeUpgradeInfo, setFreeUpgradeInfo,
        isShopOpen, setIsShopOpen,
        isBestiaryOpen, setIsBestiaryOpen,
        isSettingsOpen, setIsSettingsOpen,
        isTutorialOpen, setIsTutorialOpen,
        isResetConfirmationOpen, setIsResetConfirmationOpen,
        isRegenerateConfirmationOpen, setIsRegenerateConfirmationOpen,
    };
};
