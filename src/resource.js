const energyClasses = new Set(['beast','rogue','hunter']);

// Both resources use the same saved pool, equipment and consumables.
export const resourceName = player => energyClasses.has(player.classId) ? '기력' : '마나';
export const resourceSubject = player => resourceName(player) === '기력' ? '기력이' : '마나가';
export const resourceLabel = (text, player) => text.replaceAll('마나', resourceName(player));
