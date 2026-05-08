// 화면/레이아웃 상수
export const SCREEN = {
  WIDTH: 390,
  HEIGHT: 844
};

// 배경 영역 (상단 60%)
export const BG_RECT = {
  x: 0,
  y: 0,
  w: 390,
  h: 500
};

// 용사/적 위치
export const POS = {
  HERO_X: 130,
  HERO_Y: 360,
  ENEMY_X: 280,
  ENEMY_Y: 360
};

// 색상 팔레트 (placeholder)
export const COLORS = {
  bg: 0x1a1228,
  hpBar: 0xe74c3c,
  hpBarBg: 0x442222,
  mentalBar: 0x6a89cc,
  mentalBarBg: 0x2c3e50,
  expBar: 0xf1c40f,
  gold: 0xf39c12,
  panel: 0x2d1f3f,
  panelLine: 0x6c5b87,
  text: 0xffffff,
  textDim: 0xb0a8c0,
  damage: 0xffeb3b,
  critDamage: 0xff5252,
  heroBody: 0xf2c2a8,
  heroHair: 0x8b5a3c,
  heroAwake: 0xfff89c
};

// 멘탈 시스템 디폴트 (data/mental-config.json 참조)
export const MENTAL_DEFAULT = {
  MAX: 100,
  START: 80
};

// 게임 페이즈/상태 키
export const STATE = {
  IDLE: 'idle',
  BATTLE: 'battle',
  BOSS: 'boss',
  FLEE: 'flee',
  VICTORY: 'victory'
};

export const Z = {
  BG: 0,
  ENTITIES: 10,
  EFFECTS: 20,
  UI: 30,
  POPUP: 40,
  TOP: 50
};
