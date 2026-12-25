

import React, { useState, useMemo, useEffect } from 'react';
import { MOBS } from '../data/mobs';
// FIX: Changed type-only import to allow ResourceType enum to be used as a value.
import { type MobBaseStats, ResourceType } from '../types';
import { CharacterSprite } from './CharacterSprite';
import { Language, t, tMob, getMobName } from '../services/translation';
import { RESOURCE_ICONS } from './icons/GameIcons';

// Simplified loot generation logic for display purposes
const getPotentialLoot = (mobIndex: number): ResourceType[] => {
    // FIX: Used ResourceType enum members instead of string literals.
    const loot: ResourceType[] = [ResourceType.DIRT, ResourceType.STONE];
    if (mobIndex >= 9) loot.push(ResourceType.MINERAL);
    if (mobIndex >= 19) loot.push(ResourceType.SILVER);
    if (mobIndex >= 49) loot.push(ResourceType.GOLD);
    return loot;
}

interface BestiaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  highestMobIndexEncountered: number;
  language: Language;
}

export const BestiaryModal: React.FC<BestiaryModalProps> = ({ isOpen, onClose, highestMobIndexEncountered, language }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMob, setSelectedMob] = useState<MobBaseStats | null>(null);

  const filteredMobs = useMemo(() => {
    const lowerCaseSearch = searchTerm.toLowerCase();
    return MOBS.filter((mob, index) => {
        if (index > highestMobIndexEncountered + 1) return false;
        if (index > highestMobIndexEncountered && searchTerm === '') return true; // Show the next one as "???" only if not searching
        if (index > highestMobIndexEncountered) return false;

        return getMobName(mob, language).toLowerCase().includes(lowerCaseSearch);
    });
  }, [searchTerm, highestMobIndexEncountered, language]);
  
  useEffect(() => {
    if (isOpen && !selectedMob) {
        setSelectedMob(MOBS[highestMobIndexEncountered]);
    } else if (!isOpen) {
        setSearchTerm('');
        setSelectedMob(null);
    }
  }, [isOpen, highestMobIndexEncountered, selectedMob]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-30" onClick={onClose}>
      <div 
        className="bg-stone-800 p-4 rounded-lg shadow-2xl border border-amber-400 w-full max-w-4xl h-full sm:h-5/6 mx-0 sm:mx-4 flex flex-col md:flex-row gap-4"
        onClick={e => e.stopPropagation()}
      >
        {/* Mob List */}
        <div className="w-full md:w-1/3 flex flex-col flex-shrink-0">
            <div className="flex justify-between items-center mb-2">
                <h2 className="text-2xl font-bold text-amber-300">{t('bestiary', language)}</h2>
                <button onClick={onClose} className="text-3xl text-stone-400 hover:text-white md:hidden">&times;</button>
            </div>
          <input
            type="text"
            placeholder={`${t('search', language)}`}
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full p-2 mb-2 rounded bg-stone-900 border border-stone-600 text-white"
          />
          {/* Horizontal strip on small screens, vertical list on wide ones */}
          <div data-testid="mob-list" className="flex flex-row md:flex-col md:flex-grow md:min-h-0 gap-2 overflow-x-auto md:overflow-x-hidden md:overflow-y-auto p-2 bg-stone-900/50 rounded-md">
            {filteredMobs.map((mob) => {
              const mobIndex = MOBS.indexOf(mob);
              const isDiscovered = mobIndex <= highestMobIndexEncountered;
              return (
                <button
                  key={mob.nameKey + mobIndex}
                  onClick={() => setSelectedMob(mob)}
                  className={`p-2 rounded-md flex flex-col md:flex-row items-center gap-1 md:gap-2 transition-colors flex-shrink-0 w-28 md:w-full ${selectedMob?.nameKey === mob.nameKey ? 'bg-amber-600/50' : 'hover:bg-stone-700/50'}`}
                >
                  <CharacterSprite
                    spriteKey={mob.spriteKey}
                    coloration={mob.spriteColoration}
                    isSilhouette={!isDiscovered}
                    className="w-12 h-12 md:w-16 md:h-16 flex-shrink-0"
                  />
                  <span className={`font-bold text-xs md:text-base text-center md:text-left truncate md:whitespace-normal w-full ${isDiscovered ? 'text-stone-200' : 'text-stone-500'}`}>
                    {isDiscovered ? getMobName(mob, language) : t('unknownMob', language)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Mob Details */}
        <div className="w-full md:w-2/3 flex flex-col bg-stone-900/50 p-4 rounded-md overflow-y-auto flex-grow">
            {selectedMob ? (() => {
                const mobIndex = MOBS.indexOf(selectedMob);
                const isDiscovered = mobIndex <= highestMobIndexEncountered;
                const name = isDiscovered ? getMobName(selectedMob, language) : t('unknownMob', language);
                const lore = isDiscovered ? tMob(selectedMob.loreKey as any, language) : t('discoverPrompt', language);

                return (
                    <>
                        <div className="flex flex-col sm:flex-row items-center gap-4 border-b border-stone-700 pb-4 mb-4">
                            <CharacterSprite 
                                spriteKey={selectedMob.spriteKey} 
                                coloration={selectedMob.spriteColoration} 
                                isSilhouette={!isDiscovered} 
                                className="w-16 h-16 sm:w-24 sm:h-24 flex-shrink-0"
                            />
                            <div className="text-center sm:text-left">
                                <h3 className={`text-3xl font-bold ${isDiscovered ? 'text-amber-200' : 'text-stone-500'}`}>{name}</h3>
                                <p className="text-stone-400 italic mt-2">{lore}</p>
                            </div>
                        </div>
                        {isDiscovered && (
                             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-stone-300">
                                <div className="bg-stone-800/60 p-3 rounded-md">
                                    <h4 className="font-bold text-lg text-amber-300 border-b border-stone-600 mb-2">{t('hp', language)}</h4>
                                    <p className="text-2xl">{selectedMob.maxHp}</p>
                                </div>
                                <div className="bg-stone-800/60 p-3 rounded-md">
                                    <h4 className="font-bold text-lg text-amber-300 border-b border-stone-600 mb-2">{t('attack', language)}</h4>
                                    <p className="text-2xl">{selectedMob.attack}</p>
                                </div>
                                <div className="bg-stone-800/60 p-3 rounded-md">
                                    <h4 className="font-bold text-lg text-amber-300 border-b border-stone-600 mb-2">{t('defense', language)}</h4>
                                    <p className="text-2xl">{selectedMob.defense}</p>
                                </div>
                                <div className="bg-stone-800/60 p-3 rounded-md">
                                    <h4 className="font-bold text-lg text-amber-300 border-b border-stone-600 mb-2">{t('evasion', language)}</h4>
                                    <p className="text-2xl">{selectedMob.evasion}%</p>
                                </div>
                                 <div className="bg-stone-800/60 p-3 rounded-md">
                                    <h4 className="font-bold text-lg text-amber-300 border-b border-stone-600 mb-2">{t('critChance', language)}</h4>
                                    <p className="text-2xl">{selectedMob.critChance}%</p>
                                </div>
                                <div className="bg-stone-800/60 p-3 rounded-md">
                                    <h4 className="font-bold text-lg text-amber-300 border-b border-stone-600 mb-2">{t('potentialLoot', language)}</h4>
                                    <div className="flex gap-2 items-center mt-2 flex-wrap">
                                        {getPotentialLoot(mobIndex).map(res => (
                                             <div key={res} className="bg-stone-900 p-1 rounded-md" title={res}>
                                                {React.cloneElement(RESOURCE_ICONS[res] as React.ReactElement<{className?: string}>, {className: 'w-6 h-6'})}
                                             </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}
                    </>
                );
            })() : (
                <div className="flex-grow flex items-center justify-center">
                    <p className="text-stone-500">{t('discoverPrompt', language)}</p>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};