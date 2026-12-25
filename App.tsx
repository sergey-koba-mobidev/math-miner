
import React from 'react';
import { TopBar } from './components/TopBar';
import { Mine } from './components/Mine';
import { MathModal } from './components/MathModal';
import { ShopModal } from './components/ShopModal';
import { BestiaryModal } from './components/BestiaryModal';
import { LootAnimationLayer } from './components/animations/LootAnimationLayer';
import { FreeUpgradeModal } from './components/modals/FreeUpgradeModal';
import { RewardModal } from './components/modals/RewardModal';
import { ConfirmationModal } from './components/modals/ConfirmationModal';
import { TutorialModal } from './components/modals/TutorialModal';
import { SettingsModal } from './components/modals/SettingsModal';
import { useGameLoop } from './hooks/useGameLoop';
import { t } from './services/translation';

const App: React.FC = () => {
  const {
    // State & Refs
    lootAnimations,
    resources,
    accessibleDepth,
    combatants,
    floatingTexts,
    equipmentLevels,
    heroAnimation,
    mobAnimation,
    blinkingResources,
    language,
    mineGrid,
    deepestRow,
    diggingAnimationTarget,
    modalState,
    answersLockedUntil,
    handleWrongAnswer,
    rewardMessage,
    isShopOpen,
    freeUpgradeInfo,
    isBestiaryOpen,
    currentMobIndex,
    isSettingsOpen,
    isTestingMode,
    mathDifficulty,
    resourceMultiplier,
    isTutorialOpen,
    isResetConfirmationOpen,
    isRegenerateConfirmationOpen,
    superpowerCooldown,
    superpowerTurnsLeft,
    // Handlers
    handleLootAnimationEnd,
    setIsShopOpen,
    setIsBestiaryOpen,
    setIsSettingsOpen,
    handleSolveProblem,
    setRewardMessage,
    handleUpgradeEquipment,
    setFreeUpgradeInfo,
    setIsTutorialOpen,
    setIsResetConfirmationOpen,
    handleResetGame,
    setIsTestingMode,
    setMathDifficulty,
    setResourceMultiplier,
    setLanguage,
    handleDig,
    setIsRegenerateConfirmationOpen,
    handleRegenerateMine,
    handleTriggerSuperpower,
  } = useGameLoop();

  return (
    <div className="app-shell flex flex-col short:flex-row font-mono bg-[#3a2d27]">
      <LootAnimationLayer animations={lootAnimations} onAnimationEnd={handleLootAnimationEnd} />
      <TopBar 
        resources={resources} 
        accessibleDepth={accessibleDepth} 
        hero={combatants.hero}
        mob={combatants.mob}
        floatingTexts={floatingTexts}
        onShopOpen={() => setIsShopOpen(true)}
        onBestiaryOpen={() => setIsBestiaryOpen(true)}
        onSettingsOpen={() => setIsSettingsOpen(true)}
        equipmentLevels={equipmentLevels}
        heroAnimation={heroAnimation}
        mobAnimation={mobAnimation}
        blinkingResources={blinkingResources}
        language={language}
        onTriggerSuperpower={handleTriggerSuperpower}
        superpowerCooldown={superpowerCooldown}
        superpowerTurnsLeft={superpowerTurnsLeft}
      />
      <Mine 
        grid={mineGrid} 
        onDig={handleDig} 
        deepestRow={deepestRow} 
        diggingAnimationTarget={diggingAnimationTarget}
      />
      {modalState && (
        <MathModal 
          problem={modalState.problem} 
          onSolve={handleSolveProblem}
          onWrongAnswer={handleWrongAnswer}
          lockedUntil={answersLockedUntil}
          dynamiteCount={resources.DYNAMITE}
          language={language}
          title={modalState.type === 'superpower' ? t('superpowerModalTitle', language) : t('solveToDig', language)}
          allowDynamite={modalState.type !== 'superpower'}
        />
      )}
      {rewardMessage && (
        <RewardModal
            title={t('treasureFoundTitle', language)}
            message={rewardMessage}
            onClose={() => setRewardMessage(null)}
            language={language}
        />
      )}
      {isShopOpen && (
        <ShopModal
          onClose={() => setIsShopOpen(false)}
          onUpgrade={handleUpgradeEquipment}
          equipmentLevels={equipmentLevels}
          resources={resources}
          isTestingMode={isTestingMode}
          language={language}
        />
      )}
       {freeUpgradeInfo && (
        <FreeUpgradeModal
            item={freeUpgradeInfo}
            onClose={() => setFreeUpgradeInfo(null)}
            language={language}
        />
      )}
      {isBestiaryOpen && (
        <BestiaryModal
          isOpen={isBestiaryOpen}
          onClose={() => setIsBestiaryOpen(false)}
          highestMobIndexEncountered={currentMobIndex}
          language={language}
        />
      )}
      <SettingsModal 
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        isTestingMode={isTestingMode}
        onToggleTestingMode={() => setIsTestingMode(prev => !prev)}
        onResetGame={() => setIsResetConfirmationOpen(true)}
        onRegenerateMine={() => setIsRegenerateConfirmationOpen(true)}
        mathDifficulty={mathDifficulty}
        onDifficultyChange={setMathDifficulty}
        resourceMultiplier={resourceMultiplier}
        onResourceMultiplierChange={setResourceMultiplier}
        onOpenTutorial={() => {
          setIsSettingsOpen(false);
          setIsTutorialOpen(true);
        }}
        language={language}
        onLanguageChange={setLanguage}
      />
      <TutorialModal
        isOpen={isTutorialOpen}
        onClose={() => setIsTutorialOpen(false)}
        language={language}
      />
      <ConfirmationModal
        isOpen={isResetConfirmationOpen}
        onCancel={() => setIsResetConfirmationOpen(false)}
        onConfirm={handleResetGame}
        title={t('resetGameTitle', language)}
        message={t('resetGameMessage', language)}
        language={language}
      />
      <ConfirmationModal
        isOpen={isRegenerateConfirmationOpen}
        onCancel={() => setIsRegenerateConfirmationOpen(false)}
        onConfirm={handleRegenerateMine}
        title={t('regenerateMineTitle', language)}
        message={t('regenerateMineMessage', language)}
        confirmText={t('regenerate', language)}
        confirmButtonClass="bg-yellow-600 hover:bg-yellow-700 text-white font-bold py-3 px-8 rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:ring-offset-2 focus:ring-offset-stone-800"
        borderColorClass="border-yellow-500"
        language={language}
      />
    </div>
  );
};

export default App;