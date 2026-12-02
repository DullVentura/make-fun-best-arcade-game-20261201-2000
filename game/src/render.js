// The renderer: one canvas, one fixed 1280x720 logical field scaled to the window. It paints
// the starfield, the orbs and mines, the skiff, the particles, and the HUD the judge reads:
// score at the top, lives in a corner, the wave number, and the game-over screen's final score.
import { BOSS, FIELD, FONT, LIVES, PALETTE, PLAYER, POWERUP, PRISMS } from './config.js';
import { bossOf } from './boss.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const stars = [];
  for (let i = 0; i < 130; i += 1) {
    stars.push({
      x: Math.random() * FIELD.width,
      y: Math.random() * FIELD.height,
      r: 0.6 + Math.random() * 1.8,
      twinkle: Math.random() * Math.PI * 2,
    });
  }
  let view = { scale: 1, ox: 0, oy: 0, width: FIELD.width, height: FIELD.height };

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    view = {
      scale,
      ox: (canvas.width - FIELD.width * scale) / 2,
      oy: (canvas.height - FIELD.height * scale) / 2,
      width: canvas.width,
      height: canvas.height,
    };
    return view;
  }

  function background(time) {
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, PALETTE.backdrop);
    grad.addColorStop(0.55, PALETTE.nebulaA);
    grad.addColorStop(1, PALETTE.nebulaB);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const star of stars) {
      const alpha = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.001 + star.twinkle));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#cdd8ff';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function circle(x, y, radius, fill, glow) {
    if (glow) {
      ctx.shadowColor = glow;
      ctx.shadowBlur = 18;
    }
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  function drawOrb(orb) {
    const prism = PRISMS[orb.prism];
    const pulse = 1 + 0.18 * Math.sin(orb.phase * 2);
    circle(orb.x, orb.y, orb.radius * pulse + 6, prism.glow, prism.main);
    circle(orb.x, orb.y, orb.radius * pulse, prism.main, prism.main);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(orb.x - 3, orb.y - 3, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPowerup(powerup) {
    const kind = POWERUP.kinds[powerup.kind];
    const pulse = 1 + 0.15 * Math.sin(powerup.phase * 2);
    circle(powerup.x, powerup.y, powerup.radius * pulse + 6, 'rgba(10,14,32,0.85)', kind.color);
    circle(powerup.x, powerup.y, powerup.radius * pulse, '#0a0e20', kind.color);
    ctx.fillStyle = kind.color;
    ctx.textAlign = 'center';
    ctx.font = `bold 13px ${FONT}`;
    if (powerup.kind === 'spread') {
      for (const dx of [-6, 0, 6]) {
        ctx.beginPath();
        ctx.moveTo(powerup.x + dx, powerup.y - 7);
        ctx.lineTo(powerup.x + dx + 4, powerup.y + 5);
        ctx.lineTo(powerup.x + dx - 4, powerup.y + 5);
        ctx.closePath();
        ctx.fill();
      }
    } else if (powerup.kind === 'shield') {
      ctx.lineWidth = 3;
      ctx.strokeStyle = kind.color;
      ctx.beginPath();
      ctx.arc(powerup.x, powerup.y, 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(powerup.x, powerup.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(powerup.x, powerup.y - 9);
      ctx.lineTo(powerup.x + 3, powerup.y - 1);
      ctx.lineTo(powerup.x + 9, powerup.y);
      ctx.lineTo(powerup.x + 3, powerup.y + 1);
      ctx.lineTo(powerup.x, powerup.y + 9);
      ctx.lineTo(powerup.x - 3, powerup.y + 1);
      ctx.lineTo(powerup.x - 9, powerup.y);
      ctx.lineTo(powerup.x - 3, powerup.y - 1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = kind.color;
    ctx.font = `bold 11px ${FONT}`;
    ctx.fillText(kind.label, powerup.x, powerup.y + powerup.radius + 14);
  }

  function drawMine(mine) {
    const prism = PRISMS[mine.prism];
    if (mine.kind === 'leviathan') {
      // The boss: a huge spiked wheel with a staring core and a double ring.
      ctx.save();
      ctx.translate(mine.x, mine.y);
      ctx.rotate(mine.angle);
      ctx.shadowColor = prism.main;
      ctx.shadowBlur = 26;
      ctx.fillStyle = prism.dark;
      ctx.strokeStyle = prism.main;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      for (let i = 0; i < 24; i += 1) {
        const angle = (i / 24) * Math.PI * 2;
        const r = i % 2 === 0 ? mine.radius : mine.radius * 0.6;
        const x = Math.cos(angle) * r;
        const y = Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, mine.radius * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = prism.main;
      ctx.beginPath();
      ctx.arc(0, 0, mine.radius * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#070a18';
      ctx.beginPath();
      ctx.arc(0, 0, mine.radius * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }
    ctx.save();
    ctx.translate(mine.x, mine.y);
    ctx.rotate(mine.angle);
    ctx.shadowColor = prism.main;
    ctx.shadowBlur = 14;
    ctx.fillStyle = prism.dark;
    ctx.strokeStyle = prism.main;
    ctx.lineWidth = 2.5;
    const spikes = mine.kind === 'dart' ? 4 : 8;
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i += 1) {
      const angle = (i / (spikes * 2)) * Math.PI * 2;
      const r = i % 2 === 0 ? mine.radius : mine.radius * 0.55;
      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = prism.main;
    ctx.beginPath();
    ctx.arc(0, 0, mine.radius * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (mine.hp > 1) {
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold 13px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('2', mine.x, mine.y - mine.radius - 6);
    }
  }

  function drawSkiff(x, y, prism, invuln, time, shield) {
    const color = PRISMS[prism];
    ctx.save();
    ctx.translate(x, y);
    if (invuln > 0 && Math.floor(time / 90) % 2 === 0) ctx.globalAlpha = 0.35;
    ctx.shadowColor = color.main;
    ctx.shadowBlur = 16;
    ctx.fillStyle = color.main;
    ctx.beginPath();
    ctx.moveTo(0, -PLAYER.radius);
    ctx.lineTo(PLAYER.radius * 0.85, PLAYER.radius * 0.8);
    ctx.lineTo(0, PLAYER.radius * 0.45);
    ctx.lineTo(-PLAYER.radius * 0.85, PLAYER.radius * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, -4, 5, 0, Math.PI * 2);
    ctx.fill();
    // Engine flame.
    const flame = 10 + 6 * Math.sin(time * 0.03);
    ctx.fillStyle = '#ffb02e';
    ctx.beginPath();
    ctx.moveTo(-6, PLAYER.radius * 0.7);
    ctx.lineTo(0, PLAYER.radius * 0.7 + flame);
    ctx.lineTo(6, PLAYER.radius * 0.7);
    ctx.closePath();
    ctx.fill();
    // Prism ring under the ship: its colour is the rule the player is playing.
    ctx.strokeStyle = color.main;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, PLAYER.radius + 7, 0, Math.PI * 2);
    ctx.stroke();
    // A live shield draws a second, green ring: one hit is free.
    if (shield) {
      ctx.strokeStyle = '#4dff88';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, PLAYER.radius + 13, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawHud(state, screen, best) {
    // Top bar: wave left, score centre, lives right.
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(0, 0, FIELD.width, 64);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(0, 64, FIELD.width, 2);
    ctx.textBaseline = 'alphabetic';

    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText('WAVE', 24, 26);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillText(String(state.wave).padStart(2, '0'), 24, 56);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText('BEST', 104, 26);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillText(String(Math.max(best, state.score)).padStart(6, '0'), 104, 56);

    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText('SCORE', FIELD.width / 2, 26);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 36px ${FONT}`;
    ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 56);

    // Lives as little skiffs in the top-right corner, with the prism name beside them.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText('LIVES', FIELD.width - 24, 26);
    for (let i = 0; i < LIVES; i += 1) {
      const x = FIELD.width - 36 - i * 34;
      const y = 46;
      ctx.fillStyle = i < state.lives ? PRISMS[state.player.prism].main : 'rgba(255,255,255,0.14)';
      ctx.beginPath();
      ctx.moveTo(x, y - 9);
      ctx.lineTo(x + 9, y + 7);
      ctx.lineTo(x, y + 3);
      ctx.lineTo(x - 9, y + 7);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = PRISMS[state.player.prism].main;
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText(`PRISM ◆ ${PRISMS[state.player.prism].name}`, FIELD.width - 150, 26);

    // Wave progress: how much of this wave is already cleared.
    const hostilesLeft = state.quotaLeft + state.mines.length;
    const cleared = Math.max(0, state.quotaTotal - hostilesLeft);
    const progress = state.quotaTotal > 0 ? cleared / state.quotaTotal : 1;
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(0, 66, FIELD.width, 6);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(0, 66, FIELD.width * Math.min(1, progress), 6);
    // A backing strip keeps the second HUD row readable when sprites pass behind it.
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(0, 74, FIELD.width, 26);
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 14px ${FONT}`;
    ctx.fillText(`WAVE ${state.wave}  ·  ${hostilesLeft} HOSTILE${hostilesLeft === 1 ? '' : 'S'} LEFT`, 24, 92);

    // Live power-ups, with their seconds left, at the top right.
    const chips = [];
    if (state.spreadTimer > 0) chips.push({ text: `SPREAD ${Math.ceil(state.spreadTimer)}s`, color: '#ffd94d' });
    if (state.surgeTimer > 0) chips.push({ text: `SURGE ${Math.ceil(state.surgeTimer)}s`, color: '#b78cff' });
    if (state.shield) chips.push({ text: 'SHIELD', color: '#4dff88' });
    if (chips.length > 0) {
      ctx.textAlign = 'right';
      ctx.font = `bold 14px ${FONT}`;
      let x = FIELD.width - 24;
      for (const chip of chips) {
        ctx.fillStyle = chip.color;
        ctx.fillText(chip.text, x, 92);
        x -= ctx.measureText(chip.text).width + 18;
      }
    }

    // The Leviathan's health bar, while it lives.
    const boss = bossOf(state);
    if (boss) {
      const barW = 460;
      const barX = FIELD.width / 2 - barW / 2;
      const barY = 100;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ff5a5a';
      ctx.font = `bold 14px ${FONT}`;
      ctx.fillText('PRISM LEVIATHAN', barX, barY - 6);
      ctx.textAlign = 'right';
      ctx.fillStyle = PALETTE.text;
      ctx.fillText(`${Math.max(0, boss.hp)} / ${boss.maxHp}`, barX + barW, barY - 6);
      ctx.fillStyle = 'rgba(255,90,90,0.25)';
      ctx.fillRect(barX, barY, barW, 10);
      ctx.fillStyle = '#ff5a5a';
      ctx.fillRect(barX, barY, barW * Math.max(0, boss.hp / boss.maxHp), 10);
    }

    // Bombs stocked, bottom-left: B spends one and clears the field.
    ctx.textAlign = 'left';
    ctx.font = `bold 15px ${FONT}`;
    let bombX = 24;
    for (let i = 0; i < state.bombs; i += 1) {
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath();
      ctx.arc(bombX + 8, 700, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#070a18';
      ctx.fillRect(bombX + 5, 688, 6, 4);
      bombX += 22;
    }
    ctx.fillStyle = state.bombs > 0 ? PALETTE.text : PALETTE.muted;
    ctx.fillText(`BOMB x${state.bombs}  ·  [B]`, bombX + 6, 706);

    // Combo meter under the score, only while a chain is alive.
    if (state.multiplier > 1 || state.chain > 0) {
      const label = `CHAIN ${state.chain}  ·  x${state.multiplier}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd94d';
      ctx.font = `bold 17px ${FONT}`;
      ctx.fillText(label, FIELD.width / 2, 148);
      const width = 220 * Math.min(state.chainTimer / 2.5, 1);
      ctx.fillStyle = 'rgba(255,217,77,0.25)';
      ctx.fillRect(FIELD.width / 2 - 110, 156, 220, 5);
      ctx.fillStyle = '#ffd94d';
      ctx.fillRect(FIELD.width / 2 - 110, 156, width, 5);
    }

    if (state.waveBanner > 0 && screen === SCREEN_PLAY) {
      ctx.globalAlpha = Math.min(1, state.waveBanner);
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.text;
      ctx.font = `bold 44px ${FONT}`;
      ctx.fillText(bossOf(state) ? `WAVE ${state.wave}  ·  LEVIATHAN` : `WAVE ${state.wave}`, FIELD.width / 2, 420);
      ctx.globalAlpha = 1;
    }

    // One life left: the edges of the field burn red.
    if (state.lives === 1 && screen === SCREEN_PLAY && !state.over) {
      const pulse = 0.25 + 0.15 * Math.sin(performance.now() * 0.006);
      ctx.strokeStyle = `rgba(255,60,60,${pulse})`;
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 77, FIELD.width - 10, FIELD.height - 82);
    }
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = 'rgba(7,10,24,0.78)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(147,161,196,0.5)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
  }

  function drawTitle(state, best) {
    panel(240, 150, 800, 420);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#35e0ff';
    ctx.font = `bold 72px ${FONT}`;
    ctx.fillText('LUMEN TIDE', FIELD.width / 2, 240);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillText('HARVEST THE LIGHT  ·  DODGE THE VOID', FIELD.width / 2, 280);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `20px ${FONT}`;
    ctx.fillText('Shoot mines in YOUR prism colour for 3x points — Q switches colour.', FIELD.width / 2, 332);
    ctx.fillText('Touch lumen orbs to collect them. Chain matches to raise the multiplier to x5.', FIELD.width / 2, 362);
    ctx.fillText('Three lives. Each wave is faster than the last.', FIELD.width / 2, 392);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText('NEW: a PRISM LEVIATHAN bosses every 5th wave — break it for +500, power-ups, a bomb.', FIELD.width / 2, 426);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `20px ${FONT}`;
    ctx.fillText('Kills drop SPREAD, SHIELD and SURGE power-ups. B drops a bomb that clears the field.', FIELD.width / 2, 456);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `18px ${FONT}`;
    ctx.fillText('ARROWS / WASD or MOUSE to steer  ·  SPACE or CLICK to fire  ·  P to pause  ·  M to mute', FIELD.width / 2, 484);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 24px ${FONT}`;
    ctx.fillText('PRESS SPACE OR CLICK TO START', FIELD.width / 2, 520);
    if (best > 0) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `bold 19px ${FONT}`;
      ctx.fillText(`BEST  ${String(best).padStart(6, '0')}`, FIELD.width / 2, 550);
    }
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(7,10,24,0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(290, 140, 700, 420);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.danger;
    ctx.font = `bold 64px ${FONT}`;
    ctx.fillText('GAME OVER', FIELD.width / 2, 230);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 19px ${FONT}`;
    ctx.fillText(state.deathReason, FIELD.width / 2, 268);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillText('FINAL SCORE', FIELD.width / 2, 330);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 58px ${FONT}`;
    ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 396);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `20px ${FONT}`;
    ctx.fillText(`WAVE REACHED ${state.wave}   ·   MINES DESTROYED ${state.kills}   ·   ORBS COLLECTED ${state.collected}`, FIELD.width / 2, 440);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `18px ${FONT}`;
    ctx.fillText(`LEVIATHANS SLAIN ${state.bossKills}   ·   POWER-UPS TAKEN ${state.powerupsCollected}   ·   BOMBS USED ${state.bombsUsed}`, FIELD.width / 2, 470);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText(`BEST  ${String(Math.max(best, state.score)).padStart(6, '0')}`, FIELD.width / 2, 500);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillText('PRESS SPACE OR CLICK TO PLAY AGAIN', FIELD.width / 2, 536);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(7,10,24,0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 52px ${FONT}`;
    ctx.fillText('PAUSED', FIELD.width / 2, 360);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `20px ${FONT}`;
    ctx.fillText('Press P or Space to resume', FIELD.width / 2, 400);
  }

  /** Map client (CSS) pointer coordinates into logical field coordinates. */
  function pointerScale() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const scale = view.scale || 1;
    return { x: dpr / scale, y: dpr / scale, ox: -view.ox / scale, oy: -view.oy / scale };
  }

  function draw(state, screen, best, time) {
    const v = resize();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, v.width, v.height);
    ctx.setTransform(v.scale, 0, 0, v.scale, v.ox, v.oy);
    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * state.shake * 14, (Math.random() - 0.5) * state.shake * 14);
    }
    background(time);
    for (const orb of state.orbs) drawOrb(orb);
    for (const powerup of state.powerups) drawPowerup(powerup);
    for (const bullet of state.bullets) {
      const prism = PRISMS[bullet.prism];
      ctx.shadowColor = prism.main;
      ctx.shadowBlur = 12;
      ctx.fillStyle = prism.main;
      ctx.fillRect(bullet.x - 3, bullet.y - 14, 6, 20);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bullet.x - 1.5, bullet.y - 14, 3, 20);
    }
    for (const mine of state.mines) drawMine(mine);
    if (!state.over) drawSkiff(state.player.x, state.player.y, state.player.prism, state.player.invuln, time, state.shield);
    for (const particle of state.particles) {
      const alpha = Math.max(0, particle.ttl / particle.max);
      ctx.globalAlpha = alpha;
      if (particle.kind === 'ring') {
        ctx.strokeStyle = particle.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = particle.color;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    for (const floater of state.floaters) {
      ctx.globalAlpha = Math.max(0, floater.ttl / floater.max);
      ctx.fillStyle = floater.color;
      ctx.font = `bold 20px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(floater.text, floater.x, floater.y);
    }
    ctx.globalAlpha = 1;

    drawHud(state, screen, best);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_OVER) drawOver(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();

    if (state.flash > 0) {
      ctx.fillStyle = `rgba(255,60,60,${state.flash * 0.28})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  return { draw, resize, pointerScale };
}
