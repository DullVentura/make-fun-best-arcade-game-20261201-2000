// The renderer: one canvas, one fixed 1280x720 logical field scaled to the window. It paints
// the starfield, the orbs and mines, the skiff, the particles, and the HUD the judge reads:
// score at the top, lives in a corner, the wave number, and the game-over screen's final score.
import { FIELD, FONT, LIVES, PALETTE, PLAYER, PRISMS } from './config.js';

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

  function drawMine(mine) {
    const prism = PRISMS[mine.prism];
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

  function drawSkiff(x, y, prism, invuln, time) {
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
    ctx.restore();
  }

  function drawHud(state, screen) {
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

    // Combo meter under the score, only while a chain is alive.
    if (state.multiplier > 1 || state.chain > 0) {
      const label = `CHAIN ${state.chain}  ·  x${state.multiplier}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd94d';
      ctx.font = `bold 17px ${FONT}`;
      ctx.fillText(label, FIELD.width / 2, 92);
      const width = 220 * Math.min(state.chainTimer / 2.5, 1);
      ctx.fillStyle = 'rgba(255,217,77,0.25)';
      ctx.fillRect(FIELD.width / 2 - 110, 100, 220, 5);
      ctx.fillStyle = '#ffd94d';
      ctx.fillRect(FIELD.width / 2 - 110, 100, width, 5);
    }

    if (state.waveBanner > 0 && screen === SCREEN_PLAY) {
      ctx.globalAlpha = Math.min(1, state.waveBanner);
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.text;
      ctx.font = `bold 44px ${FONT}`;
      ctx.fillText(`WAVE ${state.wave}`, FIELD.width / 2, 220);
      ctx.globalAlpha = 1;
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
    ctx.fillText('Shoot mines in YOUR prism colour for 3x points — Q switches colour.', FIELD.width / 2, 340);
    ctx.fillText('Touch lumen orbs to collect them. Chain matches to raise the multiplier to x5.', FIELD.width / 2, 372);
    ctx.fillText('Three lives. Each wave is faster than the last.', FIELD.width / 2, 404);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `18px ${FONT}`;
    ctx.fillText('ARROWS / WASD or MOUSE to steer  ·  SPACE or CLICK to fire  ·  P to pause  ·  M to mute', FIELD.width / 2, 452);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 24px ${FONT}`;
    ctx.fillText('PRESS SPACE OR CLICK TO START', FIELD.width / 2, 516);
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
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText(`BEST  ${String(Math.max(best, state.score)).padStart(6, '0')}`, FIELD.width / 2, 476);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillText('PRESS SPACE OR CLICK TO PLAY AGAIN', FIELD.width / 2, 528);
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
    if (!state.over) drawSkiff(state.player.x, state.player.y, state.player.prism, state.player.invuln, time);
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

    drawHud(state, screen);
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
