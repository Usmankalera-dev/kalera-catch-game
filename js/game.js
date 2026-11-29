/* Kalera Catch — a Phaser 4.2.1 arcade catcher.
 * Built following the awesome-gamedev-agent-skills catalog:
 *   router            -> Phaser 4.2 (new project, engine named in the task)
 *   phaser-core       -> one Phaser.Game, one Scene per screen, run state
 *                        reset in init(), HUD as a parallel scene driven by
 *                        registry events, window.game exposed for smoke tests
 *   phaser-arcade-physics -> Arcade bodies, velocity movement, one overlap
 *                        registered in create(), pooled item group
 *   game-ui-ux        -> FIT scaling, safe top HUD, one focused control per
 *                        screen, event-driven HUD (no per-frame polling)
 *   input-systems     -> one "move" action fed by keyboard AND pointer drag
 * All art is generated with Phaser Graphics — no external image assets.
 * Static-host safe: relative paths only, no build step, no server needed.
 */
(function () {
  'use strict';

  var W = 480;
  var H = 800;
  var BASKET_Y = 724;
  var BASKET_SPEED = 430;
  var BEST_KEY = 'kalera-catch-best';

  function loadBest() {
    try {
      var v = window.localStorage.getItem(BEST_KEY);
      return v ? parseInt(v, 10) || 0 : 0;
    } catch (e) { return 0; }
  }

  function saveBest(score) {
    try { window.localStorage.setItem(BEST_KEY, String(score)); } catch (e) { /* private mode */ }
  }

  /* ---------------- BootScene: generate every texture ---------------- */

  function BootScene() { Phaser.Scene.call(this, { key: 'boot' }); }
  BootScene.prototype = Object.create(Phaser.Scene.prototype);
  BootScene.prototype.constructor = BootScene;

  BootScene.prototype.create = function () {
    makeBackground(this);
    makeBasket(this);
    makeStar(this);
    makeGem(this);
    makeBomb(this);
    makeHeart(this);
    makeDot(this);
    this.scene.start('menu');
  };

  function makeBackground(scene) {
    var g = scene.make.graphics({ x: 0, y: 0, add: false });
    // Night-sky gradient.
    g.fillGradientStyle(0x0b1026, 0x0b1026, 0x3b2063, 0x1a2a5e, 1);
    g.fillRect(0, 0, W, H);
    // Moon.
    g.fillStyle(0xf5efc8, 1);
    g.fillCircle(398, 92, 34);
    g.fillStyle(0xd9cf9e, 1);
    g.fillCircle(388, 84, 7);
    g.fillCircle(408, 102, 5);
    g.fillCircle(396, 106, 4);
    // Stars.
    var i, x, y, r;
    for (i = 0; i < 70; i++) {
      x = 8 + Math.random() * (W - 16);
      y = 8 + Math.random() * (H - 220);
      r = Math.random() < 0.15 ? 2.2 : 1.2;
      g.fillStyle(0xffffff, 0.35 + Math.random() * 0.6);
      g.fillCircle(x, y, r);
    }
    // Distant hills along the bottom.
    g.fillStyle(0x241640, 1);
    g.fillPoints([
      { x: 0, y: H }, { x: 0, y: 748 }, { x: 120, y: 716 },
      { x: 260, y: 752 }, { x: 380, y: 722 }, { x: W, y: 756 }, { x: W, y: H }
    ], true);
    g.generateTexture('bg', W, H);
    g.destroy();
  }

  function makeBasket(scene) {
    var g = scene.make.graphics({ x: 0, y: 0, add: false });
    // Handle.
    g.lineStyle(5, 0x8a5a22, 1);
    g.beginPath();
    g.arc(48, 16, 26, Math.PI, 0, false);
    g.strokePath();
    // Body (trapezoid).
    g.fillStyle(0xc98a3d, 1);
    g.fillPoints([
      { x: 8, y: 16 }, { x: 88, y: 16 }, { x: 78, y: 56 }, { x: 18, y: 56 }
    ], true);
    // Weave lines.
    g.lineStyle(2, 0x9c6a28, 0.9);
    g.beginPath();
    g.moveTo(16, 30); g.lineTo(80, 30);
    g.moveTo(19, 43); g.lineTo(77, 43);
    g.moveTo(34, 16); g.lineTo(30, 56);
    g.moveTo(62, 16); g.lineTo(66, 56);
    g.strokePath();
    // Rim.
    g.fillStyle(0x8a5a22, 1);
    g.fillRoundedRect(4, 12, 88, 10, 5);
    g.generateTexture('basket', 96, 60);
    g.destroy();
  }

  function starPoints(cx, cy, outer, inner, points) {
    var pts = [];
    var i, angle;
    for (i = 0; i < points * 2; i++) {
      angle = (i * Math.PI) / points - Math.PI / 2;
      var r = (i % 2 === 0) ? outer : inner;
      pts.push({ x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r });
    }
    return pts;
  }

  function makeStar(scene) {
    var g = scene.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0xffd93b, 1);
    g.lineStyle(2, 0xfff3b0, 1);
    g.fillPoints(starPoints(20, 20, 18, 8, 5), true);
    g.fillStyle(0xfff3b0, 1);
    g.fillPoints(starPoints(20, 20, 8, 3.5, 5), true);
    g.generateTexture('star', 40, 40);
    g.destroy();
  }

  function makeGem(scene) {
    var g = scene.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0x35d0ff, 1);
    g.lineStyle(2, 0xd8f6ff, 1);
    g.fillPoints([
      { x: 18, y: 2 }, { x: 34, y: 18 }, { x: 18, y: 34 }, { x: 2, y: 18 }
    ], true);
    g.lineStyle(1.5, 0xffffff, 0.85);
    g.beginPath();
    g.moveTo(18, 2); g.lineTo(18, 34);
    g.moveTo(2, 18); g.lineTo(34, 18);
    g.strokePath();
    g.generateTexture('gem', 36, 36);
    g.destroy();
  }

  function makeBomb(scene) {
    var g = scene.make.graphics({ x: 0, y: 0, add: false });
    // Fuse.
    g.lineStyle(3, 0x8a5a22, 1);
    g.beginPath();
    g.moveTo(24, 8); g.lineTo(30, 2);
    g.strokePath();
    // Spark.
    g.fillStyle(0xff9d00, 1);
    g.fillCircle(31, 2, 4);
    g.fillStyle(0xffe14d, 1);
    g.fillCircle(31, 2, 2);
    // Body.
    g.fillStyle(0x1c1c26, 1);
    g.fillCircle(20, 22, 15);
    g.fillStyle(0x4a4a58, 1);
    g.fillCircle(14, 16, 4);
    g.generateTexture('bomb', 40, 40);
    g.destroy();
  }

  function makeHeart(scene) {
    var g = scene.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0xff4d6d, 1);
    g.fillCircle(9, 9, 7);
    g.fillCircle(19, 9, 7);
    g.fillPoints([
      { x: 2, y: 11 }, { x: 26, y: 11 }, { x: 14, y: 26 }
    ], true);
    g.generateTexture('heart', 28, 26);
    g.destroy();
  }

  function makeDot(scene) {
    var g = scene.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0xffffff, 1);
    g.fillCircle(8, 8, 6);
    g.generateTexture('dot', 16, 16);
    g.destroy();
  }

  /* ---------------- MenuScene: title / how to play / play ---------------- */

  function MenuScene() { Phaser.Scene.call(this, { key: 'menu' }); }
  MenuScene.prototype = Object.create(Phaser.Scene.prototype);
  MenuScene.prototype.constructor = MenuScene;

  MenuScene.prototype.create = function () {
    this.add.image(W / 2, H / 2, 'bg');
    this.add.image(W / 2, 200, 'star').setScale(2.4);
    this.add.image(W / 2 - 90, 250, 'gem').setScale(1.4);
    this.add.image(W / 2 + 92, 252, 'bomb').setScale(1.2);

    this.add.text(W / 2, 320, 'KALERA CATCH', {
      fontFamily: '"Trebuchet MS", Verdana, sans-serif',
      fontSize: '52px', fontStyle: 'bold', color: '#ffd93b'
    }).setOrigin(0.5).setShadow(0, 4, '#000000', 6);

    this.add.text(W / 2, 372, 'Catch the falling stars. Dodge the bombs.', {
      fontFamily: '"Trebuchet MS", Verdana, sans-serif',
      fontSize: '20px', color: '#e8ecff'
    }).setOrigin(0.5);

    var best = loadBest();
    this.add.text(W / 2, 414, best > 0 ? 'Best score: ' + best : 'No best score yet — set one!', {
      fontFamily: '"Trebuchet MS", Verdana, sans-serif',
      fontSize: '20px', fontStyle: 'bold', color: '#4de3ff'
    }).setOrigin(0.5);

    var howTo = [
      'Move:  ←  →  or  A / D  —  or drag on touch',
      'Star  +10      Gem  +25      Bomb  −1 life',
      '3 lives. Every 10 catches the game speeds up!'
    ];
    this.add.text(W / 2, 480, howTo.join('\n'), {
      fontFamily: '"Trebuchet MS", Verdana, sans-serif',
      fontSize: '19px', color: '#ffffff', align: 'center', lineSpacing: 12
    }).setOrigin(0.5);

    var btnBg = this.add.rectangle(W / 2, 620, 240, 72, 0xffd93b).setInteractive({ useHandCursor: true });
    btnBg.setStrokeStyle(4, 0xffffff, 1);
    var btnText = this.add.text(W / 2, 620, '▶  PLAY', {
      fontFamily: '"Trebuchet MS", Verdana, sans-serif',
      fontSize: '32px', fontStyle: 'bold', color: '#231303'
    }).setOrigin(0.5);

    var startGame = function () {
      window.KaleraAudio.unlock();
      this.scene.start('play');
    }.bind(this);

    btnBg.on('pointerover', function () { btnBg.setFillStyle(0xffe14d, 1); });
    btnBg.on('pointerout', function () { btnBg.setFillStyle(0xffd93b, 1); });
    btnBg.on('pointerdown', startGame);
    btnText.setInteractive({ useHandCursor: true }).on('pointerdown', startGame);

    this.input.keyboard.once('keydown-ENTER', startGame);
    this.input.keyboard.once('keydown-SPACE', startGame);
    this.add.text(W / 2, 690, 'or press Enter', {
      fontFamily: '"Trebuchet MS", Verdana, sans-serif',
      fontSize: '16px', color: '#9aa5d6'
    }).setOrigin(0.5);

    this.tweens.add({
      targets: btnBg, scaleX: 1.05, scaleY: 1.05, duration: 500,
      yoyo: true, repeat: -1, ease: 'Sine.inOut'
    });
  };

  /* ---------------- PlayScene: the game ---------------- */

  function PlayScene() { Phaser.Scene.call(this, { key: 'play' }); }
  PlayScene.prototype = Object.create(Phaser.Scene.prototype);
  PlayScene.prototype.constructor = PlayScene;

  PlayScene.prototype.init = function () {
    // Run state is reset here on every (re)start — never in the constructor.
    this.run = window.KaleraRules.createRun();
    this.run.best = loadBest();
    this.isOver = false;
    this.pointerTargetX = null;
  };

  PlayScene.prototype.create = function () {
    this.add.image(W / 2, H / 2, 'bg');

    // Basket — one dynamic Arcade body, moved by velocity only.
    this.basket = this.physics.add.sprite(W / 2, BASKET_Y, 'basket');
    this.basket.setCollideWorldBounds(true);
    this.basket.body.setSize(80, 44, true);

    // Pooled falling items; one overlap registered once, here.
    this.items = this.physics.add.group({ maxSize: 40 });
    this.physics.add.overlap(this.basket, this.items, this.onCatch, null, this);

    // Particle bursts (one emitter per colour).
    this.burstGold = this.add.particles(0, 0, 'dot', {
      emitting: false, speed: { min: 70, max: 240 },
      lifespan: 550, scale: { start: 0.9, end: 0 }, tint: 0xffd93b
    });
    this.burstCyan = this.add.particles(0, 0, 'dot', {
      emitting: false, speed: { min: 70, max: 260 },
      lifespan: 600, scale: { start: 1, end: 0 }, tint: 0x35d0ff
    });
    this.burstRed = this.add.particles(0, 0, 'dot', {
      emitting: false, speed: { min: 90, max: 300 },
      lifespan: 500, scale: { start: 1, end: 0 }, tint: 0xff4d6d
    });

    // Input: keyboard arrows / A-D, plus pointer drag — one "move" action.
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keysAD = this.input.keyboard.addKeys('A,D');
    this.input.on('pointerdown', function (p) {
      window.KaleraAudio.unlock();
      this.pointerTargetX = p.x;
    }, this);
    this.input.on('pointermove', function (p) {
      if (p.isDown) { this.pointerTargetX = p.x; }
    }, this);
    this.input.on('pointerup', function () { this.pointerTargetX = null; }, this);
    this.input.keyboard.on('keydown', function () { window.KaleraAudio.unlock(); });

    // HUD state in the registry; the parallel HUD scene listens to changes.
    this.registry.set('score', 0);
    this.registry.set('lives', 3);
    this.registry.set('level', 1);
    if (!this.scene.isActive('hud')) { this.scene.launch('hud'); }

    this.scheduleNextSpawn();
  };

  PlayScene.prototype.scheduleNextSpawn = function () {
    if (this.isOver) { return; }
    var delay = window.KaleraRules.spawnDelay(this.run.level) * (0.75 + Math.random() * 0.5);
    this.time.delayedCall(delay, function () {
      this.spawnItem();
      this.scheduleNextSpawn();
    }, null, this);
  };

  PlayScene.prototype.spawnItem = function () {
    if (this.isOver) { return; }
    var kind = window.KaleraRules.pickKindForLevel(Math.random(), this.run.level);
    var x = 30 + Math.random() * (W - 60);
    var item = this.items.get(x, -30, kind);
    if (!item) { return; } // pool exhausted — skip this spawn
    item.setData('kind', kind);
    item.enableBody(true, x, -30, true, true);
    item.body.setAllowGravity(false);
    var speed = window.KaleraRules.fallSpeed(this.run.level) * (0.85 + Math.random() * 0.4);
    item.setVelocityY(speed);
    item.setScale(kind === 'gem' ? 0.95 : 1);
    item.setAngle(kind === 'star' ? (Math.random() * 40 - 20) : 0);
  };

  PlayScene.prototype.onCatch = function (basket, item) {
    if (!item.active || this.isOver) { return; }
    var kind = item.getData('kind');
    var ix = item.x, iy = item.y;
    item.disableBody(true, true);

    if (kind === 'bomb') {
      this.run.lives -= 1;
      this.registry.set('lives', this.run.lives);
      window.KaleraAudio.bomb();
      this.burstRed.explode(16, ix, iy);
      this.cameras.main.flash(140, 255, 60, 60);
      this.cameras.main.shake(220, 0.012);
      this.floatText(ix, iy, '−1 LIFE', '#ff4d6d');
      if (this.run.lives <= 0) { this.gameOver(); }
      return;
    }

    var pts = window.KaleraRules.pointsFor(kind);
    this.run.score += pts;
    this.run.caught += 1;
    this.registry.set('score', this.run.score);
    if (kind === 'gem') {
      window.KaleraAudio.gem();
      this.burstCyan.explode(16, ix, iy);
    } else {
      window.KaleraAudio.catch();
      this.burstGold.explode(12, ix, iy);
    }
    this.floatText(ix, iy, '+' + pts, kind === 'gem' ? '#4de3ff' : '#ffd93b');
    // Basket squash juice.
    this.tweens.add({
      targets: this.basket, scaleY: 0.85, scaleX: 1.08,
      duration: 90, yoyo: true
    });

    var newLevel = window.KaleraRules.levelFor(this.run.caught);
    if (newLevel > this.run.level) {
      this.run.level = newLevel;
      this.registry.set('level', newLevel);
      window.KaleraAudio.level();
      this.floatText(W / 2, H / 2 - 60, 'LEVEL ' + newLevel + ' — FASTER!', '#ffffff');
    }
  };

  PlayScene.prototype.floatText = function (x, y, msg, color) {
    var t = this.add.text(x, y, msg, {
      fontFamily: '"Trebuchet MS", Verdana, sans-serif',
      fontSize: '26px', fontStyle: 'bold', color: color
    }).setOrigin(0.5).setShadow(0, 2, '#000000', 4);
    this.tweens.add({
      targets: t, y: y - 56, alpha: 0, duration: 750,
      onComplete: function () { t.destroy(); }
    });
  };

  PlayScene.prototype.gameOver = function () {
    if (this.isOver) { return; }
    this.isOver = true;
    var isNewBest = this.run.score > this.run.best;
    if (isNewBest) { saveBest(this.run.score); }
    window.KaleraAudio.gameOver();
    this.time.delayedCall(650, function () {
      this.scene.stop('hud');
      this.scene.start('gameover', {
        score: this.run.score, best: Math.max(this.run.score, this.run.best),
        isNewBest: isNewBest
      });
    }, null, this);
  };

  PlayScene.prototype.update = function () {
    if (this.isOver) { return; }

    // One move action: keyboard wins while held, otherwise pointer drag.
    var dir = 0;
    if (this.cursors.left.isDown || this.keysAD.A.isDown) { dir = -1; }
    else if (this.cursors.right.isDown || this.keysAD.D.isDown) { dir = 1; }

    if (dir !== 0) {
      this.pointerTargetX = null;
      this.basket.setVelocityX(dir * BASKET_SPEED);
    } else if (this.pointerTargetX !== null) {
      var dx = this.pointerTargetX - this.basket.x;
      if (Math.abs(dx) < 6) {
        this.basket.setVelocityX(0);
      } else {
        this.basket.setVelocityX(Math.max(-BASKET_SPEED, Math.min(BASKET_SPEED, dx * 10)));
      }
    } else {
      this.basket.setVelocityX(0);
    }

    // Recycle items that fell past the floor.
    var children = this.items.getChildren();
    for (var i = 0; i < children.length; i++) {
      var item = children[i];
      if (item.active && item.y > H + 40) {
        item.disableBody(true, true);
      }
    }
  };

  PlayScene.prototype.shutdown = function () {
    this.pointerTargetX = null;
  };

  /* ---------------- HudScene: parallel HUD, event-driven ---------------- */

  function HudScene() { Phaser.Scene.call(this, { key: 'hud' }); }
  HudScene.prototype = Object.create(Phaser.Scene.prototype);
  HudScene.prototype.constructor = HudScene;

  HudScene.prototype.create = function () {
    var style = {
      fontFamily: '"Trebuchet MS", Verdana, sans-serif',
      fontSize: '24px', fontStyle: 'bold', color: '#ffffff'
    };
    this.scoreText = this.add.text(14, 12, 'SCORE 0', style).setShadow(0, 2, '#000000', 4);
    this.levelText = this.add.text(W / 2, 12, 'LEVEL 1', style)
      .setOrigin(0.5, 0).setShadow(0, 2, '#000000', 4);
    this.hearts = [];
    var i;
    for (i = 0; i < 3; i++) {
      this.hearts.push(this.add.image(W - 20 - i * 34, 26, 'heart'));
    }

    // Initial values first — registry signals do not replay.
    this.onScore(null, this.registry.get('score') || 0);
    this.onLives(null, this.registry.get('lives') || 3);
    this.onLevel(null, this.registry.get('level') || 1);

    this.registry.events.on('changedata-score', this.onScore, this);
    this.registry.events.on('changedata-lives', this.onLives, this);
    this.registry.events.on('changedata-level', this.onLevel, this);
    // Remove listeners on shutdown so they never stack across restarts.
    this.events.once('shutdown', function () {
      this.registry.events.off('changedata-score', this.onScore, this);
      this.registry.events.off('changedata-lives', this.onLives, this);
      this.registry.events.off('changedata-level', this.onLevel, this);
    }, this);
  };

  HudScene.prototype.onScore = function (_parent, value) {
    this.scoreText.setText('SCORE ' + value);
  };

  HudScene.prototype.onLives = function (_parent, value) {
    for (var i = 0; i < this.hearts.length; i++) {
      this.hearts[i].setVisible(i < value);
    }
  };

  HudScene.prototype.onLevel = function (_parent, value) {
    this.levelText.setText('LEVEL ' + value);
  };

  /* ---------------- GameOverScene ---------------- */

  function GameOverScene() { Phaser.Scene.call(this, { key: 'gameover' }); }
  GameOverScene.prototype = Object.create(Phaser.Scene.prototype);
  GameOverScene.prototype.constructor = GameOverScene;

  GameOverScene.prototype.init = function (data) {
    this.finalScore = data.score || 0;
    this.best = data.best || 0;
    this.isNewBest = !!data.isNewBest;
  };

  GameOverScene.prototype.create = function () {
    this.add.image(W / 2, H / 2, 'bg');
    this.add.text(W / 2, 240, 'GAME OVER', {
      fontFamily: '"Trebuchet MS", Verdana, sans-serif',
      fontSize: '54px', fontStyle: 'bold', color: '#ff4d6d'
    }).setOrigin(0.5).setShadow(0, 4, '#000000', 6);

    if (this.isNewBest && this.finalScore > 0) {
      this.add.text(W / 2, 310, '★ NEW BEST SCORE! ★', {
        fontFamily: '"Trebuchet MS", Verdana, sans-serif',
        fontSize: '26px', fontStyle: 'bold', color: '#ffd93b'
      }).setOrigin(0.5);
    }

    this.add.text(W / 2, 380, 'Score: ' + this.finalScore, {
      fontFamily: '"Trebuchet MS", Verdana, sans-serif',
      fontSize: '32px', fontStyle: 'bold', color: '#ffffff'
    }).setOrigin(0.5);
    this.add.text(W / 2, 428, 'Best: ' + this.best, {
      fontFamily: '"Trebuchet MS", Verdana, sans-serif',
      fontSize: '24px', color: '#4de3ff'
    }).setOrigin(0.5);

    var btnBg = this.add.rectangle(W / 2, 540, 260, 72, 0xffd93b).setInteractive({ useHandCursor: true });
    btnBg.setStrokeStyle(4, 0xffffff, 1);
    var btnText = this.add.text(W / 2, 540, '↻  PLAY AGAIN', {
      fontFamily: '"Trebuchet MS", Verdana, sans-serif',
      fontSize: '30px', fontStyle: 'bold', color: '#231303'
    }).setOrigin(0.5);

    var restart = function () {
      window.KaleraAudio.unlock();
      this.scene.start('play');
    }.bind(this);

    btnBg.on('pointerover', function () { btnBg.setFillStyle(0xffe14d, 1); });
    btnBg.on('pointerout', function () { btnBg.setFillStyle(0xffd93b, 1); });
    btnBg.on('pointerdown', restart);
    btnText.setInteractive({ useHandCursor: true }).on('pointerdown', restart);

    this.input.keyboard.once('keydown-ENTER', restart);
    this.input.keyboard.once('keydown-SPACE', restart);
    this.add.text(W / 2, 610, 'or press Enter', {
      fontFamily: '"Trebuchet MS", Verdana, sans-serif',
      fontSize: '16px', color: '#9aa5d6'
    }).setOrigin(0.5);

    this.tweens.add({
      targets: btnBg, scaleX: 1.05, scaleY: 1.05, duration: 500,
      yoyo: true, repeat: -1, ease: 'Sine.inOut'
    });
  };

  /* ---------------- Game config & boot ---------------- */

  var config = {
    type: Phaser.AUTO,
    parent: 'game',
    width: W,
    height: H,
    backgroundColor: '#0b1026',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    physics: {
      default: 'arcade',
      arcade: { gravity: { x: 0, y: 0 }, debug: false }
    },
    scene: [BootScene, MenuScene, PlayScene, HudScene, GameOverScene]
  };

  window.game = new Phaser.Game(config);
})();
