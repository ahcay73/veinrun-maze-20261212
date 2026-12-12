// VEINRUN data tables. Every counted system in the title lives here as a
// table the engine actually reads: 5 biomes, 8 enemies, 5 guardians,
// 6 traps, 4 collectibles, 12 mutations, 14 quests, 28 achievements,
// 18 decorations per biome (90 total), 4 difficulties, 100 floors.

export const FLOORS_TOTAL = 100;
export const FLOORS_PER_BIOME = 20;

export const BIOMES = [
  {
    id: 'intestine', name: 'INTESTINE', organ: 'the gut wall',
    algorithm: 'backtracker',
    wall: '#1d4d2b', wallTop: '#2e7d46', floor: '#0e2a18', floorAlt: '#12351f',
    glow: '#7dff9a', accent: '#c6ff7d', fog: 'rgba(20,80,40,0.55)',
    decorations: ['villi tuft', 'mucus bead', 'food crumb', 'bile pool', 'fiber strand',
      'enzyme crystal', 'gas bubble', 'nutrient mote', 'fold ridge', 'bacteria colony',
      'digestive spark', 'peristalsis ring', 'amino bead', 'lipid droplet', 'fiber knot',
      'mucus trail', 'enzyme pool', 'nutrient cluster'],
  },
  {
    id: 'bloodstream', name: 'BLOODSTREAM', organ: 'the great artery',
    algorithm: 'prim',
    wall: '#5c1220', wallTop: '#96203a', floor: '#2b0a12', floorAlt: '#38101a',
    glow: '#ff5d73', accent: '#ffb3ba', fog: 'rgba(90,10,25,0.55)',
    decorations: ['red cell', 'platelet raft', 'plasma swirl', 'fibrin thread', 'oxygen bubble',
      'clot pebble', 'iron mote', 'pulse ring', 'serum bead', 'hemoglobin crystal',
      'vessel fold', 'flow streak', 'protein cluster', 'cholesterol flake', 'antibody shard',
      'plasma pool', 'cell fragment', 'heartbeat ripple'],
  },
  {
    id: 'lung', name: 'LUNG TISSUE', organ: 'the breathing sponge',
    algorithm: 'kruskal',
    wall: '#0f4a4a', wallTop: '#1b7a76', floor: '#082828', floorAlt: '#0d3634',
    glow: '#5df2e0', accent: '#b8fff4', fog: 'rgba(10,70,70,0.55)',
    decorations: ['alveolus sac', 'air bubble', 'bronchiole ring', 'surfactant film', 'dust mote',
      'capillary net', 'breath ripple', 'oxygen pearl', 'tissue fold', 'cilia strand',
      'moisture bead', 'air pocket', 'elastic fiber', 'gas crystal', 'sponge pore',
      'mist wisp', 'capillary bead', 'breath ring'],
  },
  {
    id: 'marrow', name: 'BONE MARROW', organ: 'the ivory factory',
    algorithm: 'division',
    wall: '#6b5a34', wallTop: '#a8894e', floor: '#332a16', floorAlt: '#40361d',
    glow: '#ffd97d', accent: '#fff0c2', fog: 'rgba(90,70,25,0.55)',
    decorations: ['trabecula beam', 'stem cell', 'calcium crystal', 'marrow pool', 'bone shard',
      'fat droplet', 'growth factor', 'iron store', 'cell nursery', 'mineral vein',
      'osteoblast knot', 'marrow bubble', 'collagen rope', 'calcium bead', 'blood island',
      'bone ridge', 'nutrient canal', 'stem cluster'],
  },
  {
    id: 'brain', name: 'BRAIN CORE', organ: 'the dreaming core',
    algorithm: 'backtracker',
    wall: '#341a5c', wallTop: '#5b2ea6', floor: '#1a0d33', floorAlt: '#221242',
    glow: '#b98cff', accent: '#e6d4ff', fog: 'rgba(50,20,100,0.55)',
    decorations: ['synapse spark', 'neuron branch', 'myelin bead', 'dendrite fan', 'axon cable',
      'memory crystal', 'dream mote', 'neurotransmitter', 'glial cell', 'signal ripple',
      'cortex fold', 'thought bubble', 'electric arc', 'vesicle cluster', 'receptor ring',
      'dream shard', 'signal node', 'memory pool'],
  },
];

export const ENEMIES = [
  { id: 'white-cell', name: 'White Cell', behavior: 'chase', speed: 2.1, hp: 2, damage: 1, color: '#f4f7ff', radius: 0.34, score: 40 },
  { id: 'macrophage', name: 'Macrophage', behavior: 'chase', speed: 1.5, hp: 4, damage: 1, color: '#ffd9a0', radius: 0.42, score: 70 },
  { id: 't-cell', name: 'T-Cell', behavior: 'dash', speed: 2.6, hp: 2, damage: 1, color: '#9be7ff', radius: 0.3, score: 60 },
  { id: 'platelet', name: 'Platelet Swarm', behavior: 'patrol', speed: 1.9, hp: 1, damage: 1, color: '#ffb3ba', radius: 0.26, score: 25 },
  { id: 'antibody', name: 'Antibody', behavior: 'shoot', speed: 1.4, hp: 2, damage: 1, color: '#c6ff7d', radius: 0.3, score: 80 },
  { id: 'nerve-impulse', name: 'Nerve Impulse', behavior: 'dash', speed: 3.2, hp: 1, damage: 1, color: '#ffe95d', radius: 0.24, score: 90 },
  { id: 'bacteria-swarm', name: 'Bacteria Swarm', behavior: 'wander', speed: 1.7, hp: 1, damage: 1, color: '#8dff6e', radius: 0.28, score: 30 },
  { id: 'fever-cell', name: 'Fever Cell', behavior: 'chase', speed: 2.3, hp: 3, damage: 2, color: '#ff8a5d', radius: 0.36, score: 110 },
];

export const GUARDIANS = [
  { floor: 20, name: 'VILLUS WARDEN', biome: 'intestine', hp: 14, color: '#7dff9a', phases: 3 },
  { floor: 40, name: 'HEMOGLOBIN SENTINEL', biome: 'bloodstream', hp: 20, color: '#ff5d73', phases: 3 },
  { floor: 60, name: 'ALVEOLUS KEEPER', biome: 'lung', hp: 26, color: '#5df2e0', phases: 3 },
  { floor: 80, name: 'MARROW SMITH', biome: 'marrow', hp: 32, color: '#ffd97d', phases: 3 },
  { floor: 100, name: 'THE DREAMING CORE', biome: 'brain', hp: 42, color: '#b98cff', phases: 3 },
];

export const TRAPS = [
  { id: 'acid-pool', name: 'Acid Pool', damage: 1, color: '#a6ff3d', trigger: 'stand' },
  { id: 'electric-membrane', name: 'Electric Membrane', damage: 1, color: '#5df2ff', trigger: 'pulse' },
  { id: 'pressure-valve', name: 'Pressure Valve', damage: 1, color: '#ffb35d', trigger: 'pulse' },
  { id: 'virus-spore', name: 'Virus Spore', damage: 1, color: '#ff5dd2', trigger: 'stand' },
  { id: 'bone-spur', name: 'Bone Spur', damage: 1, color: '#fff0c2', trigger: 'stand' },
  { id: 'blood-flow', name: 'Blood Flow', damage: 0, color: '#ff3d5d', trigger: 'push' },
];

export const COLLECTIBLES = [
  { id: 'dna', name: 'DNA Fragment', color: '#7dffce', score: 25 },
  { id: 'organelle', name: 'Health Organelle', color: '#ff7d9a', score: 10 },
  { id: 'vesicle', name: 'Speed Vesicle', color: '#5dc8ff', score: 15 },
  { id: 'membrane', name: 'Shield Membrane', color: '#ffe95d', score: 15 },
];

export const MUTATIONS = [
  { id: 'swift-flagella', name: 'Swift Flagella', stat: 'speed', tiers: 3, text: '+12% swim speed per tier' },
  { id: 'thick-wall', name: 'Thick Cell Wall', stat: 'hearts', tiers: 3, text: '+1 max heart per tier' },
  { id: 'wide-senses', name: 'Wide Senses', stat: 'mapRange', tiers: 3, text: 'minimap reveals +2 cells per tier' },
  { id: 'greedy-genome', name: 'Greedy Genome', stat: 'scoreMult', tiers: 3, text: '+25% score per tier' },
  { id: 'pulse-gland', name: 'Pulse Gland', stat: 'pulse', tiers: 3, text: 'enzyme pulse +1 damage per tier' },
  { id: 'regen-cytoplasm', name: 'Regen Cytoplasm', stat: 'regen', tiers: 3, text: 'heal 1 heart every 45s per tier faster' },
  { id: 'dna-magnet', name: 'DNA Magnet', stat: 'magnet', tiers: 3, text: 'collect DNA from +1 cell away per tier' },
  { id: 'trap-skin', name: 'Trap Skin', stat: 'trapResist', tiers: 3, text: 'traps hurt 1 less every tier (min 0)' },
  { id: 'guardian-bane', name: 'Guardian Bane', stat: 'bossDamage', tiers: 3, text: '+1 pulse damage vs guardians per tier' },
  { id: 'second-heart', name: 'Second Heart', stat: 'revive', tiers: 3, text: 'revive once per tier at half hearts' },
  { id: 'quiet-swim', name: 'Quiet Swim', stat: 'stealth', tiers: 3, text: 'enemies notice you 1 cell later per tier' },
  { id: 'time-dilation', name: 'Time Dilation', stat: 'slowEnemies', tiers: 3, text: 'enemies 8% slower per tier' },
];

export const QUESTS = [
  { id: 'q-gut-1', biome: 'intestine', name: 'Graze the villi: collect 15 DNA in the Intestine', metric: 'dnaBiome', target: 15 },
  { id: 'q-gut-2', biome: 'intestine', name: 'Dodge digestion: clear 5 Intestine floors', metric: 'floorsBiome', target: 5 },
  { id: 'q-gut-3', biome: 'intestine', name: 'Swarm breaker: defeat 6 enemies in the Intestine', metric: 'killsBiome', target: 6 },
  { id: 'q-blood-1', biome: 'bloodstream', name: 'Ride the artery: collect 20 DNA in the Bloodstream', metric: 'dnaBiome', target: 20 },
  { id: 'q-blood-2', biome: 'bloodstream', name: 'Against the flow: clear 5 Bloodstream floors', metric: 'floorsBiome', target: 5 },
  { id: 'q-blood-3', biome: 'bloodstream', name: 'Clot cutter: defeat 8 enemies in the Bloodstream', metric: 'killsBiome', target: 8 },
  { id: 'q-lung-1', biome: 'lung', name: 'Breath harvest: collect 20 DNA in Lung Tissue', metric: 'dnaBiome', target: 20 },
  { id: 'q-lung-2', biome: 'lung', name: 'Deep breath: clear 5 Lung floors', metric: 'floorsBiome', target: 5 },
  { id: 'q-lung-3', biome: 'lung', name: 'Still air: defeat 8 enemies in Lung Tissue', metric: 'killsBiome', target: 8 },
  { id: 'q-marrow-1', biome: 'marrow', name: 'Ivory tithe: collect 25 DNA in Bone Marrow', metric: 'dnaBiome', target: 25 },
  { id: 'q-marrow-2', biome: 'marrow', name: 'Factory floor: clear 5 Marrow floors', metric: 'floorsBiome', target: 5 },
  { id: 'q-marrow-3', biome: 'marrow', name: 'Smith breaker: defeat 10 enemies in Bone Marrow', metric: 'killsBiome', target: 10 },
  { id: 'q-brain-1', biome: 'brain', name: 'Dream thief: collect 30 DNA in the Brain Core', metric: 'dnaBiome', target: 30 },
  { id: 'q-brain-2', biome: 'brain', name: 'Wake the giant: reach floor 100', metric: 'floor', target: 100 },
];

export const ACHIEVEMENTS = [
  { id: 'a-first-pore', name: 'First Pore', text: 'Clear your first floor', metric: 'floors', target: 1 },
  { id: 'a-floors-10', name: 'Ten Deep', text: 'Clear 10 floors in one run', metric: 'floors', target: 10 },
  { id: 'a-floors-25', name: 'Quarter Giant', text: 'Clear 25 floors in one run', metric: 'floors', target: 25 },
  { id: 'a-floors-50', name: 'Half Giant', text: 'Clear 50 floors in one run', metric: 'floors', target: 50 },
  { id: 'a-floors-100', name: 'Giant Woken', text: 'Escape through floor 100', metric: 'floors', target: 100 },
  { id: 'a-dna-50', name: 'Gene Thief', text: 'Collect 50 DNA in one run', metric: 'dna', target: 50 },
  { id: 'a-dna-150', name: 'Genome Raider', text: 'Collect 150 DNA in one run', metric: 'dna', target: 150 },
  { id: 'a-dna-300', name: 'Living Library', text: 'Collect 300 DNA in one run', metric: 'dna', target: 300 },
  { id: 'a-kills-10', name: 'Immune Nuisance', text: 'Defeat 10 enemies in one run', metric: 'kills', target: 10 },
  { id: 'a-kills-30', name: 'Immune Menace', text: 'Defeat 30 enemies in one run', metric: 'kills', target: 30 },
  { id: 'a-kills-60', name: 'Plague Vector', text: 'Defeat 60 enemies in one run', metric: 'kills', target: 60 },
  { id: 'a-steps-500', name: 'Long Swim', text: 'Swim 500 steps in one run', metric: 'steps', target: 500 },
  { id: 'a-steps-2000', name: 'Marathon Microbe', text: 'Swim 2000 steps in one run', metric: 'steps', target: 2000 },
  { id: 'a-fast-floor', name: 'Blink Floor', text: 'Clear a floor in under 20 seconds', metric: 'fastFloor', target: 1 },
  { id: 'a-no-damage', name: 'Untouched', text: 'Clear a floor taking no damage', metric: 'noDamageFloors', target: 1 },
  { id: 'a-no-damage-5', name: 'Ghost Cell', text: 'Clear 5 floors taking no damage', metric: 'noDamageFloors', target: 5 },
  { id: 'a-mutations-3', name: 'Mutating', text: 'Hold 3 mutation tiers', metric: 'mutationTiers', target: 3 },
  { id: 'a-mutations-8', name: 'New Species', text: 'Hold 8 mutation tiers', metric: 'mutationTiers', target: 8 },
  { id: 'a-quests-3', name: 'Organ Errands', text: 'Complete 3 quests', metric: 'quests', target: 3 },
  { id: 'a-quests-8', name: 'Giant Tourist', text: 'Complete 8 quests', metric: 'quests', target: 8 },
  { id: 'a-guardian-1', name: 'Warden Down', text: 'Defeat a guardian', metric: 'guardians', target: 1 },
  { id: 'a-guardian-3', name: 'Organ Breaker', text: 'Defeat 3 guardians', metric: 'guardians', target: 3 },
  { id: 'a-guardian-5', name: 'Core Breaker', text: 'Defeat all 5 guardians', metric: 'guardians', target: 5 },
  { id: 'a-score-5000', name: 'Five Thousand', text: 'Score 5,000 in one run', metric: 'score', target: 5000 },
  { id: 'a-score-20000', name: 'Twenty Thousand', text: 'Score 20,000 in one run', metric: 'score', target: 20000 },
  { id: 'a-map-90', name: 'Cartographer', text: 'Reveal 90% of one floor map', metric: 'mapPercent', target: 90 },
  { id: 'a-revive', name: 'Second Chance', text: 'Revive with Second Heart', metric: 'revives', target: 1 },
  { id: 'a-plague', name: 'Plague Runner', text: 'Clear 10 floors on Plague difficulty', metric: 'plagueFloors', target: 10 },
];

export const DIFFICULTIES = [
  { id: 'casual', name: 'Casual', hearts: 6, enemySpeed: 0.8, enemyCount: 0.7, scoreMult: 0.8, permadeath: false },
  { id: 'standard', name: 'Standard', hearts: 5, enemySpeed: 1.0, enemyCount: 1.0, scoreMult: 1.0, permadeath: false },
  { id: 'septic', name: 'Septic', hearts: 4, enemySpeed: 1.15, enemyCount: 1.3, scoreMult: 1.4, permadeath: false },
  { id: 'plague', name: 'Plague', hearts: 3, enemySpeed: 1.3, enemyCount: 1.6, scoreMult: 2.0, permadeath: true },
];

export function biomeForFloor(floor) {
  const index = Math.min(BIOMES.length - 1, Math.floor((floor - 1) / FLOORS_PER_BIOME));
  return BIOMES[index];
}

export function guardianForFloor(floor) {
  return GUARDIANS.find((g) => g.floor === floor) || null;
}

export const TITLE = 'VEINRUN: escape the sleeping giant - 100 floors, 5 organ biomes, ' +
  '4 maze algorithms, 8 immune enemies, 5 guardians, 6 traps, 4 collectibles, ' +
  '12 mutations, 14 quests, 28 achievements, 90 decorations, 24 synth sounds, ' +
  '16 particles, 4 difficulties';
