import React from 'react';
import type { ResourceType, CharacterStats, FloatingText, EquipmentLevels, AnimationState } from '../types';
import { RESOURCE_ICONS, DepthIcon, ShopIcon, BestiaryIcon, SettingsIcon } from './icons/GameIcons';
import { CharacterDisplay } from './CharacterDisplay';
import { Language, t } from '../services/translation';


interface TopBarProps {
  resources: Record<ResourceType, number>;
  accessibleDepth: number;
  hero: CharacterStats;
  mob: CharacterStats;
  floatingTexts: FloatingText[];
  onShopOpen: () => void;
  onBestiaryOpen: () => void;
  onSettingsOpen: () => void;
  equipmentLevels: EquipmentLevels;
  heroAnimation: AnimationState;
  mobAnimation: AnimationState;
  blinkingResources: Partial<Record<ResourceType, boolean>>;
  language: Language;
  onTriggerSuperpower: () => void;
  superpowerCooldown: number;
  superpowerTurnsLeft: number;
}

export const TopBar: React.FC<TopBarProps> = ({ 
  resources, accessibleDepth, hero, mob, floatingTexts, onShopOpen, onBestiaryOpen, onSettingsOpen, 
  equipmentLevels, heroAnimation, mobAnimation, blinkingResources, language, 
  onTriggerSuperpower, superpowerCooldown, superpowerTurnsLeft
}) => {
  const menuItems = [
    { label: t('shop', language), Icon: ShopIcon, onClick: onShopOpen, color: 'bg-yellow-600/50 hover:bg-yellow-500/50' },
    { label: t('bestiary', language), Icon: BestiaryIcon, onClick: onBestiaryOpen, color: 'bg-amber-600/50 hover:bg-amber-500/50' },
    { label: t('settings', language), Icon: SettingsIcon, onClick: onSettingsOpen, color: 'bg-stone-600/50 hover:bg-stone-500/50' },
  ];
  const resourceClasses = 'flex flex-col sm:flex-row short:flex-col items-center justify-center sm:gap-2 short:gap-0 bg-stone-900/50 p-1 sm:p-2 short:p-1 rounded-lg min-w-0';
  const amountClasses = 'font-bold text-xs sm:text-lg short:text-xs';

  // Bar on top of the mine; on landscape phones ("short") it becomes a side panel.
  return (
    <div
      data-testid="hud"
      className="relative w-full flex-shrink-0 z-10 bg-stone-800/90 backdrop-blur-sm shadow-lg p-2 flex flex-col items-center gap-2 short:w-[44%] short:max-w-[340px] short:h-full short:overflow-y-auto short:overflow-x-hidden"
    >
        {/* Combatants, with the menu between them (moves to the corner on wide screens) */}
        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-4 short:gap-2 w-full max-w-xl">
            <div className="flex justify-end">
                <CharacterDisplay 
                    stats={hero} 
                    floatingTexts={floatingTexts.filter(t => t.target === 'hero')} 
                    equipmentLevels={equipmentLevels}
                    animationState={heroAnimation}
                    language={language}
                    onTriggerSuperpower={onTriggerSuperpower}
                    superpowerCooldown={superpowerCooldown}
                    isSuperpowerActive={superpowerTurnsLeft > 0}
                />
            </div>
            <div>
                <span className="hidden lg:block short:hidden text-2xl font-bold text-stone-400 animate-pulse">{t('vs', language)}</span>
                <div className="flex flex-col gap-2 lg:absolute lg:top-2 lg:right-2 short:static">
                    {menuItems.map(({ label, Icon, onClick, color }) => (
                        <button key={label} onClick={onClick} title={label} aria-label={label} className={`flex items-center gap-2 min-h-[44px] px-1.5 sm:px-3 short:px-1.5 rounded-lg transition-colors font-bold text-sm ${color}`}>
                            <Icon />
                            <span className="hidden sm:inline short:hidden">{label}</span>
                        </button>
                    ))}
                </div>
            </div>
            <div className="flex justify-start" data-mob-display="true">
                <CharacterDisplay 
                    stats={mob} 
                    floatingTexts={floatingTexts.filter(t => t.target === 'mob')}
                    animationState={mobAnimation}
                    language={language}
                />
            </div>
        </div>

        {/* Resources */}
        <div className="grid grid-cols-7 sm:flex sm:justify-center short:grid short:grid-cols-4 gap-1 sm:gap-2 short:gap-1 bg-stone-900/70 p-1 sm:p-2 short:p-1 rounded-lg w-full max-w-2xl">
            {(Object.keys(resources) as ResourceType[]).map((key) => (
                <div 
                    key={key}
                    data-resource-icon={key}
                    className={`${resourceClasses} transition-all ${blinkingResources[key] ? 'animate-blink' : ''}`}
                >
                    {React.cloneElement(RESOURCE_ICONS[key] as React.ReactElement<{ className?: string }>, { className: 'w-6 h-6 sm:w-8 sm:h-8 short:w-6 short:h-6' })}
                    <span className={`${amountClasses} text-yellow-100`}>{resources[key]}</span>
                </div>
            ))}
            <div className={resourceClasses} title={t('depthTitle', language)}>
                <DepthIcon className="w-6 h-6 sm:w-8 sm:h-8 short:w-6 short:h-6" />
                <span className={`${amountClasses} text-stone-300`}>{accessibleDepth}m</span>
            </div>
        </div>
      <style>{`
          @keyframes blink {
            50% {
              background-color: rgba(252, 211, 77, 0.5); /* yellow-400 with opacity */
              transform: scale(1.1);
            }
          }
          .animate-blink {
            animation: blink 0.4s ease-in-out;
          }
        `}</style>
    </div>
  );
};