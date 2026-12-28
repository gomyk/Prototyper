const energyClasses = new Set(['beast','rogue','hunter']);

// Both resources use the same saved pool, equipment and consumables.
export const resourceName = player => energyClasses.has(player.classId) ? '기력' : '마나';
export const resourceSubject = player => resourceName(player) === '기력' ? '기력이' : '마나가';
export const resourceLabel = (text, player) => resourceName(player)==='기력' ? text.replaceAll('마나를','기력을').replaceAll('마나가','기력이').replaceAll('마나는','기력은').replaceAll('마나','기력') : text;
