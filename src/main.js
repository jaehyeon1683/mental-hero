import Phaser from 'phaser';
import { phaserConfig } from './config/game-config.js';
import BootScene from './scenes/BootScene.js';
import TitleScene from './scenes/TitleScene.js';
import BattleScene from './scenes/BattleScene.js';
import BossScene from './scenes/BossScene.js';
import VillageScene from './scenes/VillageScene.js';
import CompanionScene from './scenes/CompanionScene.js';
import RebirthScene from './scenes/RebirthScene.js';
import ResultScene from './scenes/ResultScene.js';
import AchievementsScene from './scenes/AchievementsScene.js';
import GachaScene from './scenes/GachaScene.js';
import PetScene from './scenes/PetScene.js';
import ShopScene from './scenes/ShopScene.js';
import TowerScene from './scenes/TowerScene.js';
import DailyBossScene from './scenes/DailyBossScene.js';
import CodexScene from './scenes/CodexScene.js';

const config = {
  ...phaserConfig,
  scene: [
    BootScene,
    TitleScene,
    BattleScene,
    BossScene,
    VillageScene,
    CompanionScene,
    RebirthScene,
    ResultScene,
    AchievementsScene,
    GachaScene,
    PetScene,
    ShopScene,
    TowerScene,
    DailyBossScene,
    CodexScene
  ]
};

new Phaser.Game(config);
