import { SCREEN, COLORS } from './constants.js';

export const phaserConfig = {
  type: Phaser.AUTO,
  parent: 'app',
  width: SCREEN.WIDTH,
  height: SCREEN.HEIGHT,
  backgroundColor: COLORS.bg,
  pixelArt: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  physics: {
    default: 'arcade',
    arcade: { gravity: { y: 0 }, debug: false }
  },
  fps: { target: 60, forceSetTimeOut: false },
  input: { activePointers: 2 },
  scene: []
};
