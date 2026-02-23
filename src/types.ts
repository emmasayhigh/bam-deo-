export type Difficulty = 'Dễ' | 'Bình thường' | 'Khó' | 'Ác mộng';

export interface Entity {
  id: string;
  x: number;
  y: number;
  radius: number;
}

export interface Player extends Entity {
  hp: number;
  maxHp: number;
  speed: number;
  infection: number;
  isInfected: boolean;
  hallucination: boolean;
  hallucinationTimer: number;
  weapon: 'knife' | 'spear' | 'machete';
  attackCooldown: number;
}

export interface Zombie extends Entity {
  hp: number;
  maxHp: number;
  speed: number;
  combo: number;
  lastAttackTime: number;
  state: 'chase' | 'trapped';
  trapTimer: number;
}

export interface Resource extends Entity {
  type: 'herb' | 'wood' | 'stone' | 'scrap' | 'vine';
}

export interface Structure extends Entity {
  type: 'wall' | 'spike_trap' | 'bear_trap' | 'supply_crate' | 'radio_station';
  hp: number;
  maxHp: number;
}

export interface NPC extends Entity {
  hp: number;
  maxHp: number;
  state: 'idle' | 'follow' | 'attack';
  targetId?: string;
  lastAttackTime: number;
}

export interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  type: string;
}

export interface Inventory {
  herb: number;
  wood: number;
  stone: number;
  scrap: number;
  vine: number;
  radio: number;
}
