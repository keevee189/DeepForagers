// Rich, colorful HTML5 Canvas renderer for Deep Dive Antarctica
export function lerp(a, b, t) {
    return a + (b - a) * Math.max(0, Math.min(1, t));
}
export function lerpColor(c1, c2, t) {
    const k = Math.max(0, Math.min(1, t));
    const r = Math.round(lerp(c1[0], c2[0], k));
    const g = Math.round(lerp(c1[1], c2[1], k));
    const b = Math.round(lerp(c1[2], c2[2], k));
    return `rgb(${r},${g},${b})`;
}
/** Pure ocean depth-to-gradient helper: vibrant blue (0–200m) -> twilight dark (200–1000m) -> pitch black (1000m+). */
export function computeOceanColors(cameraDepth) {
    if (cameraDepth < 200) {
        const t = Math.max(0, cameraDepth) / 200;
        return {
            topColor: lerpColor([26, 182, 228], [10, 42, 92], t),
            botColor: lerpColor([10, 104, 178], [5, 18, 48], t),
        };
    }
    if (cameraDepth < 1000) {
        const t = (cameraDepth - 200) / 800;
        const eased = Math.pow(t, 0.85);
        return {
            topColor: lerpColor([10, 34, 76], [0, 0, 0], eased),
            botColor: lerpColor([4, 14, 38], [0, 0, 0], eased),
        };
    }
    return { topColor: 'rgb(0,0,0)', botColor: 'rgb(0,0,0)' };
}
/**
 * Ensures a head-up (angle < 0) Sperm Whale stays cleanly submerged beneath the surface wave line
 * during vertical drift sleep and its entry/exit transitions, preventing snout overhang above water.
 */
export function computeSubmergedWhaleY(rawWhaleY, surfaceY, angle, scale, minClearancePx = 28) {
    if (angle >= -0.02 || minClearancePx <= 0)
        return rawWhaleY;
    const sinUp = Math.max(0, -Math.sin(angle));
    const cosTilt = Math.max(0, Math.cos(angle));
    const headTopPx = Math.max(112 * sinUp + 10 * cosTilt, 106 * sinUp + 24 * cosTilt, 96 * sinUp + 37 * cosTilt) * scale;
    const blend = Math.min(1, sinUp * 1.35);
    const minCenterY = surfaceY + blend * (headTopPx + minClearancePx);
    return Math.max(rawWhaleY, minCenterY);
}
export class OceanRenderer {
    canvas;
    ctx;
    width;
    height;
    dpr;
    snowflakes;
    marineSnow;
    icebergs;
    birds;
    constructor(canvas) {
        this.canvas = canvas;
        const context = canvas.getContext('2d');
        if (!context) {
            throw new Error('Could not acquire 2D rendering context for #ocean-canvas.');
        }
        this.ctx = context;
        this.width = window.innerWidth;
        this.height = window.innerHeight;
        this.dpr = Math.min(window.devicePixelRatio || 1, 2);
        this.snowflakes = Array.from({ length: 55 }, () => ({
            x: Math.random(),
            y: Math.random(),
            r: 1.2 + Math.random() * 2.4,
            speed: 14 + Math.random() * 26,
            drift: (Math.random() - 0.5) * 18,
        }));
        this.marineSnow = Array.from({ length: 120 }, () => ({
            x: Math.random(),
            y: Math.random(),
            r: 0.8 + Math.random() * 2.2,
            alpha: 0.15 + Math.random() * 0.5,
            hue: Math.random() < 0.35 ? (Math.random() < 0.5 ? 188 : 290) : 200,
            glow: Math.random() < 0.28,
            phase: Math.random() * Math.PI * 2,
        }));
        this.icebergs = [
            { x: 0.12, width: 175, above: 72, below: 110, tint: '#d8f6ff' },
            { x: 0.44, width: 130, above: 54, below: 82, tint: '#c5eeff' },
            { x: 0.82, width: 215, above: 92, below: 145, tint: '#e4faff' },
        ];
        this.birds = Array.from({ length: 6 }, (_, i) => ({
            x: (i / 6) * 1.2,
            y: 0.14 + Math.random() * 0.2,
            speed: 0.02 + Math.random() * 0.015,
            wingPhase: Math.random() * Math.PI * 2,
            scale: 0.7 + Math.random() * 0.5,
        }));
        this.resize();
    }
    resize() {
        this.width = window.innerWidth;
        this.height = window.innerHeight;
        this.dpr = Math.min(window.devicePixelRatio || 1, 2);
        this.canvas.width = Math.floor(this.width * this.dpr);
        this.canvas.height = Math.floor(this.height * this.dpr);
        this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    /** Convert world depth (meters) to screen Y given cameraDepth (meters). */
    depthToY(depthMeters, cameraDepth, pxPerMeter) {
        const surfaceScreenY = this.height * 0.44 - cameraDepth * pxPerMeter;
        return surfaceScreenY + depthMeters * pxPerMeter;
    }
    /** Returns the rendered screen coordinates of the hero diver (accounting for sleep submergence). */
    getHeroScreenPosition(state) {
        const { cameraX, cameraDepth, pxPerMeter, whale } = state;
        const surfaceY = this.depthToY(0, cameraDepth, pxPerMeter);
        const diverX = whale.x - cameraX;
        const rawDiverY = this.depthToY(whale.depth, cameraDepth, pxPerMeter);
        if (state.diver === 'seal') {
            return { x: diverX, y: rawDiverY, surfaceY };
        }
        const inSleepColumn = state.isSleepDive &&
            (state.phase === 'DESCENDING' || state.phase === 'SLEEPING' || state.phase === 'ASCENDING');
        if (!inSleepColumn) {
            return { x: diverX, y: rawDiverY, surfaceY };
        }
        const clearance = state.phase === 'ASCENDING'
            ? Math.min(1, Math.max(0, (whale.depth - 2.0) / 5.0)) * 28
            : 28;
        const diverY = computeSubmergedWhaleY(rawDiverY, surfaceY, whale.angle, whale.scale || 1, clearance);
        return { x: diverX, y: diverY, surfaceY };
    }
    render(state) {
        const { ctx, width, height } = this;
        const { time, cameraX, cameraDepth, pxPerMeter, whale, prey, creatures, sonarWaves, particles, popups, } = state;
        ctx.clearRect(0, 0, width, height);
        const surfaceY = this.depthToY(0, cameraDepth, pxPerMeter);
        // 1. Ocean background gradient (depth-aware!)
        this._drawOceanBackground(ctx, width, height, cameraDepth, surfaceY);
        // 2. Sky, Aurora, Mountains, Birds, Icebergs (when surface is visible)
        if (surfaceY > -220) {
            this._drawSkyAndSurface(ctx, width, surfaceY, time);
        }
        // 3. Sunlight God-Rays (0 – 260m)
        if (cameraDepth < 280) {
            this._drawGodRays(ctx, width, height, surfaceY, cameraDepth, time);
        }
        // 4. Subtle Depth Milestone Lines in background
        this._drawDepthMarkers(ctx, width, height, cameraDepth, pxPerMeter);
        // 5. Marine Snow & Bioluminescent Plankton
        this._drawMarineSnow(ctx, width, height, cameraX, cameraDepth, pxPerMeter, surfaceY, time);
        // 6. Expanding Sonar Waves
        this._drawSonarWaves(ctx, sonarWaves, cameraX, cameraDepth, pxPerMeter);
        // 6.5 Antarctic Continental-Shelf Seafloor (when hunting benthic prey)
        if (state.seafloorDepth !== null) {
            this._drawSeafloor(ctx, width, height, state.seafloorDepth, cameraX, cameraDepth, pxPerMeter, time);
        }
        // 7. Wildlife Creatures
        for (const c of creatures) {
            const sx = c.x - cameraX;
            const sy = this.depthToY(c.depth, cameraDepth, pxPerMeter);
            if (sy < -120 || sy > height + 120 || sx < -120 || sx > width + 120)
                continue;
            if (state.hoveredTarget?.kind === 'creature' && state.hoveredTarget.creatureId === c.data.id) {
                const r = Math.max(28, c.data.size + 10);
                this._drawHoverHalo(ctx, sx, sy, r, r * 0.72, 0, time);
            }
            this._drawCreature(ctx, c, sx, sy, time);
        }
        // 8. Target Prey (when spawned and not yet eaten)
        if (prey && prey.visible) {
            const px = prey.x - cameraX;
            const py = this.depthToY(prey.depth, cameraDepth, pxPerMeter);
            if (py > -180 && py < height + 180) {
                if (state.hoveredTarget?.kind === 'prey') {
                    const r = 52 * prey.data.size;
                    this._drawHoverHalo(ctx, px, py, r, r * 0.72, 0, time);
                }
                this._drawPrey(ctx, prey, px, py, time);
            }
        }
        // 9. Active Diver (Bull Sperm Whale or Bull Southern Elephant Seal with X-ray anatomy!)
        const { x: diverX, y: diverY } = this.getHeroScreenPosition(state);
        if (state.hoveredTarget?.kind === 'hero') {
            const scale = whale.scale || 1;
            const rx = (state.diver === 'seal' ? 84 : 124) * scale;
            const ry = (state.diver === 'seal' ? 36 : 44) * scale;
            this._drawHoverHalo(ctx, diverX, diverY, rx, ry, whale.angle, time);
        }
        if (state.diver === 'seal') {
            this._drawElephantSeal(ctx, whale, diverX, diverY, time, state.xrayMode, state.phase === 'SLEEPING');
        }
        else {
            const isWhaleSleeping = state.phase === 'SLEEPING';
            const inSleepColumn = state.isSleepDive &&
                (state.phase === 'DESCENDING' || state.phase === 'SLEEPING' || state.phase === 'ASCENDING');
            if (inSleepColumn && whale.angle < -0.25) {
                const podFade = isWhaleSleeping
                    ? 1
                    : Math.min(1, Math.max(0, (-whale.angle - 0.25) / 1.0));
                this._drawLoggingPodCompanions(ctx, whale, diverY, surfaceY, cameraX, cameraDepth, pxPerMeter, time, podFade);
            }
            this._drawSpermWhale(ctx, whale, diverX, diverY, time, state.xrayMode, isWhaleSleeping);
        }
        // 10. Animated Water Surface Wave Crest (drawn in front of whale when breaching)
        if (surfaceY > -60 && surfaceY < height + 60) {
            this._drawSurfaceWaves(ctx, width, surfaceY, time);
        }
        // 11. Particles (blowhole mist, bubbles, splashes, bioluminescent ink, sparkles)
        this._drawParticles(ctx, particles, cameraX, cameraDepth, pxPerMeter);
        // 12. Floating Interaction Callouts
        this._drawPopups(ctx, popups, cameraX, cameraDepth, pxPerMeter);
    }
    _drawOceanBackground(ctx, width, height, cameraDepth, surfaceY) {
        const { topColor, botColor } = computeOceanColors(cameraDepth);
        const waterTop = Math.max(0, surfaceY - 12);
        const grad = ctx.createLinearGradient(0, waterTop, 0, height);
        grad.addColorStop(0, topColor);
        grad.addColorStop(1, botColor);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
    }
    _drawSkyAndSurface(ctx, width, surfaceY, time) {
        const skyGrad = ctx.createLinearGradient(0, 0, 0, Math.max(20, surfaceY));
        skyGrad.addColorStop(0, '#0c234d');
        skyGrad.addColorStop(0.45, '#2b6cb0');
        skyGrad.addColorStop(0.82, '#8ae1fc');
        skyGrad.addColorStop(1, '#ffd6e0');
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, width, Math.max(0, surfaceY + 4));
        // Soft Aurora Australis ribbons in the upper Antarctic sky
        ctx.save();
        for (let i = 0; i < 2; i++) {
            ctx.beginPath();
            const baseY = surfaceY * (0.24 + i * 0.14);
            ctx.moveTo(0, baseY);
            for (let x = 0; x <= width; x += 40) {
                const y = baseY + Math.sin(x * 0.006 + time * (0.6 + i * 0.25) + i * 2) * 18;
                ctx.lineTo(x, y);
            }
            ctx.lineWidth = 26;
            ctx.strokeStyle = i === 0 ? 'rgba(91, 245, 200, 0.16)' : 'rgba(192, 132, 252, 0.14)';
            ctx.lineCap = 'round';
            ctx.stroke();
        }
        ctx.restore();
        // Crisp low Antarctic sun glow
        const sunX = width * 0.72;
        const sunY = surfaceY - 76;
        const sunGlow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 120);
        sunGlow.addColorStop(0, 'rgba(255, 247, 210, 0.95)');
        sunGlow.addColorStop(0.28, 'rgba(255, 224, 150, 0.45)');
        sunGlow.addColorStop(1, 'rgba(255, 224, 150, 0)');
        ctx.fillStyle = sunGlow;
        ctx.beginPath();
        ctx.arc(sunX, sunY, 120, 0, Math.PI * 2);
        ctx.fill();
        // Distant snowy Antarctic peaks
        ctx.fillStyle = 'rgba(218, 242, 255, 0.45)';
        ctx.beginPath();
        ctx.moveTo(0, surfaceY);
        const peaks = [0.0, 0.12, 0.24, 0.38, 0.52, 0.67, 0.81, 0.93, 1.0];
        const heights = [20, 58, 28, 72, 34, 62, 25, 50, 18];
        for (let i = 0; i < peaks.length; i++) {
            ctx.lineTo(peaks[i] * width, surfaceY - heights[i]);
        }
        ctx.lineTo(width, surfaceY);
        ctx.closePath();
        ctx.fill();
        // Floating Icebergs (above & underwater glowing keel!)
        for (const berg of this.icebergs) {
            const bx = berg.x * width + Math.sin(time * 0.4 + berg.x * 10) * 6;
            const bw = berg.width;
            ctx.save();
            const keelGrad = ctx.createLinearGradient(bx, surfaceY, bx, surfaceY + berg.below);
            keelGrad.addColorStop(0, 'rgba(130, 232, 255, 0.55)');
            keelGrad.addColorStop(1, 'rgba(32, 130, 195, 0.12)');
            ctx.fillStyle = keelGrad;
            ctx.beginPath();
            ctx.moveTo(bx - bw * 0.48, surfaceY);
            ctx.lineTo(bx - bw * 0.36, surfaceY + berg.below * 0.72);
            ctx.lineTo(bx - bw * 0.05, surfaceY + berg.below);
            ctx.lineTo(bx + bw * 0.34, surfaceY + berg.below * 0.68);
            ctx.lineTo(bx + bw * 0.48, surfaceY);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = berg.tint;
            ctx.beginPath();
            ctx.moveTo(bx - bw * 0.5, surfaceY + 2);
            ctx.lineTo(bx - bw * 0.32, surfaceY - berg.above * 0.72);
            ctx.lineTo(bx - bw * 0.08, surfaceY - berg.above);
            ctx.lineTo(bx + bw * 0.22, surfaceY - berg.above * 0.62);
            ctx.lineTo(bx + bw * 0.5, surfaceY + 2);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = 'rgba(120, 198, 240, 0.45)';
            ctx.beginPath();
            ctx.moveTo(bx - bw * 0.08, surfaceY - berg.above);
            ctx.lineTo(bx + bw * 0.05, surfaceY + 2);
            ctx.lineTo(bx + bw * 0.5, surfaceY + 2);
            ctx.lineTo(bx + bw * 0.22, surfaceY - berg.above * 0.62);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }
        // Snow Petrels wheeling in the sky
        ctx.save();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        for (const b of this.birds) {
            const bx = (((b.x + time * b.speed) % 1.15) - 0.08) * width;
            const by = surfaceY * b.y + Math.sin(time * 2 + b.wingPhase) * 6;
            const flap = Math.sin(time * 7 + b.wingPhase) * 5 * b.scale;
            ctx.beginPath();
            ctx.moveTo(bx - 10 * b.scale, by - flap);
            ctx.quadraticCurveTo(bx - 4 * b.scale, by - 5 * b.scale, bx, by);
            ctx.quadraticCurveTo(bx + 4 * b.scale, by - 5 * b.scale, bx + 10 * b.scale, by - flap);
            ctx.stroke();
        }
        ctx.restore();
        // Gentle Antarctic snow flurries above water
        ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
        for (const s of this.snowflakes) {
            const sx = (((s.x * width + time * s.drift) % width) + width) % width;
            const sy = (s.y * Math.max(120, surfaceY) + time * s.speed) % Math.max(120, surfaceY);
            if (sy < surfaceY - 4) {
                ctx.beginPath();
                ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }
    _drawSurfaceWaves(ctx, width, surfaceY, time) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(0, surfaceY);
        for (let x = 0; x <= width; x += 24) {
            const y = surfaceY +
                Math.sin(x * 0.018 + time * 2.4) * 5 +
                Math.cos(x * 0.032 - time * 1.6) * 2.5;
            ctx.lineTo(x, y);
        }
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(210, 248, 255, 0.85)';
        ctx.stroke();
        ctx.restore();
    }
    _drawGodRays(ctx, width, height, surfaceY, cameraDepth, time) {
        const intensity = Math.max(0, 1 - cameraDepth / 200) * 0.16;
        if (intensity <= 0.005)
            return;
        ctx.save();
        const topY = Math.max(-40, surfaceY);
        for (let i = 0; i < 6; i++) {
            const rx = width * (0.12 + i * 0.16) + Math.sin(time * 0.5 + i) * 28;
            const spread = 60 + (i % 3) * 32;
            const grad = ctx.createLinearGradient(rx, topY, rx + 70, height);
            grad.addColorStop(0, `rgba(170, 246, 255, ${intensity})`);
            grad.addColorStop(1, 'rgba(170, 246, 255, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.moveTo(rx - spread * 0.35, topY);
            ctx.lineTo(rx + spread * 0.35, topY);
            ctx.lineTo(rx + spread * 1.45, height);
            ctx.lineTo(rx - spread * 0.55, height);
            ctx.closePath();
            ctx.fill();
        }
        ctx.restore();
    }
    _drawDepthMarkers(ctx, width, height, cameraDepth, pxPerMeter) {
        const markers = [
            { depth: 200, label: '200 m — Twilight Zone Begins (Sunlight Fades)' },
            { depth: 500, label: '500 m — Typical Sperm Whale Hunting Grounds' },
            { depth: 1000, label: '1,000 m — Midnight Zone Begins (Total Darkness!)' },
            { depth: 1500, label: '1,500 m — Extreme Pressure (151 Atmospheres)' },
            { depth: 2000, label: '2,000 m+ — Abyssal Zone (Seal Record: 2,388 m!)' },
        ];
        ctx.save();
        ctx.font = '700 12px Nunito, sans-serif';
        ctx.textAlign = 'center';
        for (const m of markers) {
            const y = this.depthToY(m.depth, cameraDepth, pxPerMeter);
            if (y < -20 || y > height + 20)
                continue;
            ctx.strokeStyle = 'rgba(155, 226, 255, 0.16)';
            ctx.setLineDash([6, 8]);
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(240, y);
            ctx.lineTo(width - 240, y);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = 'rgba(180, 232, 255, 0.42)';
            ctx.fillText(m.label, width * 0.5, y - 6);
        }
        ctx.restore();
    }
    _drawMarineSnow(ctx, width, height, cameraX, cameraDepth, pxPerMeter, surfaceY, time) {
        const deepFactor = Math.min(1, Math.max(0, (cameraDepth - 220) / 700));
        ctx.save();
        for (const p of this.marineSnow) {
            const px = (((p.x * width - cameraX * 0.55 + Math.sin(time * 0.5 + p.phase) * 14) % width) + width) %
                width;
            const scrollY = (p.y * height * 2 - cameraDepth * pxPerMeter * 0.45) % height;
            const py = (scrollY + height) % height;
            if (py < surfaceY + 6)
                continue;
            if (p.glow && deepFactor > 0.15) {
                const pulse = 0.45 + 0.55 * Math.sin(time * 2.4 + p.phase);
                ctx.fillStyle = `hsla(${p.hue}, 100%, 72%, ${p.alpha * deepFactor * pulse})`;
                ctx.shadowColor = `hsl(${p.hue}, 100%, 65%)`;
                ctx.shadowBlur = 10;
            }
            else {
                ctx.shadowBlur = 0;
                ctx.fillStyle = `rgba(200, 238, 255, ${p.alpha * 0.45})`;
            }
            ctx.beginPath();
            ctx.arc(px, py, p.r, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }
    _drawSonarWaves(ctx, sonarWaves, cameraX, cameraDepth, pxPerMeter) {
        ctx.save();
        for (const w of sonarWaves) {
            const wx = w.x - cameraX;
            const wy = this.depthToY(w.depth, cameraDepth, pxPerMeter);
            const alpha = Math.max(0, 1 - w.radius / w.maxRadius);
            ctx.strokeStyle = w.isBuzz
                ? `rgba(255, 209, 102, ${alpha * 0.85})`
                : `rgba(56, 232, 255, ${alpha * 0.72})`;
            ctx.lineWidth = w.isBuzz ? 3 : 2.5;
            ctx.beginPath();
            ctx.arc(wx, wy, w.radius, w.angle - 0.52, w.angle + 0.52);
            ctx.stroke();
        }
        ctx.restore();
    }
    _drawSpermWhale(ctx, whale, x, y, time, xrayMode = true, isSleeping = false) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(whale.angle);
        if (whale.facing < 0)
            ctx.scale(-1, 1);
        if (whale.upsideDown)
            ctx.scale(1, -1);
        const scale = whale.scale || 1;
        ctx.scale(scale, scale);
        const tailWag = isSleeping || whale.swimFreq === 0 ? 0 : Math.sin(time * whale.swimFreq) * 14;
        const finWag = isSleeping || whale.swimFreq === 0 ? 0.05 : Math.sin(time * whale.swimFreq + 1.2) * 0.16;
        if (whale.depth > 220) {
            ctx.shadowColor = xrayMode ? 'rgba(92, 232, 255, 0.48)' : 'rgba(72, 202, 255, 0.38)';
            ctx.shadowBlur = xrayMode ? 18 : 22;
        }
        // Tail peduncle & mighty triangular flukes
        ctx.save();
        ctx.translate(-74, 0);
        ctx.rotate(tailWag * 0.015);
        const bodyGrad = ctx.createLinearGradient(0, -34, 0, 34);
        if (xrayMode) {
            bodyGrad.addColorStop(0, 'rgba(90, 140, 185, 0.36)');
            bodyGrad.addColorStop(0.55, 'rgba(56, 94, 136, 0.28)');
            bodyGrad.addColorStop(1, 'rgba(34, 62, 96, 0.36)');
        }
        else {
            bodyGrad.addColorStop(0, '#3a4f6c');
            bodyGrad.addColorStop(0.55, '#2a3a52');
            bodyGrad.addColorStop(1, '#1b2638');
        }
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.moveTo(18, -19);
        ctx.quadraticCurveTo(-24, -14, -64, -5 + tailWag * 0.3);
        ctx.lineTo(-64, 5 + tailWag * 0.3);
        ctx.quadraticCurveTo(-24, 15, 18, 17);
        ctx.closePath();
        ctx.fill();
        if (xrayMode) {
            ctx.strokeStyle = 'rgba(130, 224, 255, 0.55)';
            ctx.lineWidth = 1.4;
            ctx.stroke();
        }
        ctx.translate(-62, tailWag * 0.32);
        ctx.fillStyle = xrayMode ? 'rgba(66, 114, 158, 0.45)' : '#25354b';
        ctx.beginPath();
        ctx.moveTo(6, 0);
        ctx.quadraticCurveTo(-10, -28, -30, -38);
        ctx.quadraticCurveTo(-18, -12, -14, -2);
        ctx.lineTo(-10, 0);
        ctx.lineTo(-14, 2);
        ctx.quadraticCurveTo(-18, 12, -30, 38);
        ctx.quadraticCurveTo(-10, 28, 6, 0);
        ctx.closePath();
        ctx.fill();
        if (xrayMode) {
            ctx.strokeStyle = 'rgba(130, 224, 255, 0.55)';
            ctx.lineWidth = 1.3;
            ctx.stroke();
        }
        ctx.restore();
        // Main body & iconic boxy spermaceti head
        const mainGrad = ctx.createLinearGradient(-70, -40, 110, 36);
        if (xrayMode) {
            mainGrad.addColorStop(0, 'rgba(68, 112, 160, 0.28)');
            mainGrad.addColorStop(0.45, 'rgba(92, 148, 200, 0.22)');
            mainGrad.addColorStop(0.85, 'rgba(66, 114, 162, 0.26)');
            mainGrad.addColorStop(1, 'rgba(48, 84, 128, 0.32)');
        }
        else {
            mainGrad.addColorStop(0, '#374c69');
            mainGrad.addColorStop(0.45, '#4b6384');
            mainGrad.addColorStop(0.85, '#3b506e');
            mainGrad.addColorStop(1, '#293952');
        }
        ctx.fillStyle = mainGrad;
        ctx.beginPath();
        ctx.moveTo(106, -24);
        ctx.quadraticCurveTo(96, -37, 68, -36);
        ctx.quadraticCurveTo(14, -36, -18, -28);
        ctx.quadraticCurveTo(-34, -36, -48, -24);
        ctx.quadraticCurveTo(-60, -24, -72, -16);
        ctx.lineTo(-72, 16);
        ctx.quadraticCurveTo(-22, 29, 28, 26);
        ctx.quadraticCurveTo(56, 22, 74, 14);
        ctx.lineTo(104, 12);
        ctx.quadraticCurveTo(114, 6, 112, -10);
        ctx.quadraticCurveTo(112, -20, 106, -24);
        ctx.closePath();
        ctx.fill();
        if (xrayMode) {
            ctx.strokeStyle = 'rgba(138, 232, 255, 0.78)';
            ctx.lineWidth = 2;
            ctx.stroke();
        }
        ctx.shadowBlur = 0;
        if (xrayMode) {
            this._drawWhaleOrgans(ctx, whale, time);
        }
        else {
            ctx.fillStyle = 'rgba(176, 212, 240, 0.16)';
            ctx.beginPath();
            ctx.ellipse(2, 16, 56, 9, 0.05, 0, Math.PI * 2);
            ctx.fill();
        }
        // Wrinkly skin texture lines
        ctx.strokeStyle = xrayMode ? 'rgba(155, 226, 255, 0.16)' : 'rgba(20, 32, 50, 0.35)';
        ctx.lineWidth = 1.4;
        for (let i = 0; i < 6; i++) {
            const wx = -26 + i * 14;
            ctx.beginPath();
            ctx.moveTo(wx, -16);
            ctx.quadraticCurveTo(wx + 4, 0, wx - 2, 14);
            ctx.stroke();
        }
        // Colossal squid battle scars on head
        ctx.strokeStyle = 'rgba(215, 236, 255, 0.45)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(88, -10, 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(76, -20, 3.8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(92, 0);
        ctx.lineTo(103, -5);
        ctx.moveTo(89, 5);
        ctx.lineTo(101, 1);
        ctx.stroke();
        // Narrow underslung lower jaw
        ctx.save();
        ctx.translate(46, 15);
        ctx.rotate(whale.jawOpen * 0.45);
        ctx.fillStyle = xrayMode ? 'rgba(54, 92, 134, 0.55)' : '#25354c';
        ctx.beginPath();
        ctx.moveTo(0, -3);
        ctx.lineTo(54, -2);
        ctx.quadraticCurveTo(58, 4, 48, 7);
        ctx.lineTo(0, 8);
        ctx.closePath();
        ctx.fill();
        if (xrayMode) {
            ctx.strokeStyle = 'rgba(138, 232, 255, 0.6)';
            ctx.lineWidth = 1.2;
            ctx.stroke();
        }
        if (whale.jawOpen > 0.12) {
            ctx.fillStyle = '#f8fafc';
            for (let t = 12; t <= 48; t += 7) {
                ctx.beginPath();
                ctx.moveTo(t, -2);
                ctx.lineTo(t + 2.2, -7);
                ctx.lineTo(t + 4.4, -2);
                ctx.closePath();
                ctx.fill();
            }
        }
        ctx.restore();
        // Eye (peacefully closed curved lid during drift sleep)
        if (isSleeping) {
            ctx.strokeStyle = '#0d1524';
            ctx.lineWidth = 2.1;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.arc(48, 5, 4.2, 0.15, Math.PI - 0.15);
            ctx.stroke();
        }
        else {
            ctx.fillStyle = '#0d1524';
            ctx.beginPath();
            ctx.arc(48, 5, 4.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(49.4, 3.6, 1.5, 0, Math.PI * 2);
            ctx.fill();
        }
        // Blowhole (front-left top of boxy nose)
        ctx.fillStyle = '#142033';
        ctx.beginPath();
        ctx.ellipse(98, -28, 4.5, 2.2, -0.3, 0, Math.PI * 2);
        ctx.fill();
        // Pectoral fin
        ctx.save();
        ctx.translate(16, 17);
        ctx.rotate(0.45 + finWag);
        ctx.fillStyle = xrayMode ? 'rgba(66, 114, 158, 0.45)' : '#2d405b';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-8, 22, -24, 28);
        ctx.quadraticCurveTo(-28, 12, -12, -2);
        ctx.closePath();
        ctx.fill();
        if (xrayMode) {
            ctx.strokeStyle = 'rgba(138, 232, 255, 0.55)';
            ctx.lineWidth = 1.2;
            ctx.stroke();
        }
        ctx.restore();
        ctx.restore();
        if (xrayMode) {
            this._drawOrganLabels(ctx, whale, x, y);
        }
    }
    _drawWhaleOrgans(ctx, whale, time) {
        const lungVol = whale.lungVolume ?? 1;
        const coolFactor = whale.spermacetiCool ?? 0;
        // 1. Myoglobin-rich dorsal muscle band
        const oxyAlpha = 0.22 + (whale.oxygen / 100) * 0.45;
        ctx.save();
        ctx.strokeStyle = `rgba(239, 68, 98, ${oxyAlpha})`;
        ctx.lineWidth = 6.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-58, -8);
        ctx.quadraticCurveTo(-18, -22, 28, -21);
        ctx.stroke();
        ctx.restore();
        // 2. Spermaceti organ (warm amber/gold -> cooled icy cyan)
        ctx.save();
        const spermFill = lerpColor([255, 196, 78], [76, 224, 255], coolFactor);
        const spermGlow = coolFactor > 0.5 ? 'rgba(76, 224, 255, 0.85)' : 'rgba(255, 196, 78, 0.85)';
        ctx.shadowColor = spermGlow;
        ctx.shadowBlur = 12;
        ctx.fillStyle = spermFill;
        ctx.globalAlpha = 0.78;
        ctx.beginPath();
        ctx.ellipse(76, -15, 29, 13.5, -0.05, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.3;
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(54, -15);
        ctx.quadraticCurveTo(76, -21 + Math.sin(time * 3) * 3, 98, -15);
        ctx.stroke();
        // Acoustic "Junk" lenses below spermaceti
        ctx.fillStyle = 'rgba(126, 249, 255, 0.42)';
        for (let j = 0; j < 4; j++) {
            ctx.beginPath();
            ctx.ellipse(62 + j * 10, 2, 3.2, 6.5, 0.12, 0, Math.PI * 2);
            ctx.fill();
        }
        // Phonic lips sound generator
        const flash = whale.sonarFlash || 0;
        ctx.fillStyle = flash > 0.05 ? '#ffe066' : 'rgba(180, 240, 255, 0.65)';
        if (flash > 0.05) {
            ctx.shadowColor = '#ffd166';
            ctx.shadowBlur = 16;
        }
        ctx.beginPath();
        ctx.arc(103, -12, 3.8 + flash * 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        // 3. Lungs (visibly compress/collapse under pressure)
        ctx.save();
        const breathPulse = lungVol > 0.7 ? Math.sin(time * 2.8) * 1.4 : 0;
        const lungH = Math.max(3.2, 13.5 * lungVol + breathPulse);
        const lungW = 22 + (1 - lungVol) * 2.5;
        const lungY = -5 + (1 - lungVol) * 5;
        ctx.shadowColor = 'rgba(255, 118, 152, 0.75)';
        ctx.shadowBlur = 10;
        ctx.fillStyle = lungVol < 0.35 ? 'rgba(255, 130, 165, 0.9)' : 'rgba(255, 154, 182, 0.85)';
        ctx.beginPath();
        ctx.ellipse(10, lungY, lungW, lungH, -0.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 228, 236, 0.9)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(30, lungY - 1);
        ctx.lineTo(0, lungY);
        ctx.stroke();
        ctx.restore();
        // 4. Flexible hinged ribcage
        ctx.save();
        ctx.strokeStyle = 'rgba(226, 244, 255, 0.62)';
        ctx.lineWidth = 1.6;
        const ribFlex = (1 - lungVol) * 5.5;
        for (let r = 0; r < 6; r++) {
            const rx = -10 + r * 7.2;
            ctx.beginPath();
            ctx.moveTo(rx, -18 + ribFlex * 0.4);
            ctx.quadraticCurveTo(rx - 3, 0, rx + 1, 14 - ribFlex);
            ctx.stroke();
        }
        ctx.restore();
        // 5. Live beating heart
        ctx.save();
        const beatPulse = Math.pow(Math.max(0, Math.sin(whale.heartPhase || 0)), 6);
        const hScale = 1 + beatPulse * 0.36;
        ctx.translate(29, 7);
        ctx.scale(hScale, hScale);
        ctx.shadowColor = '#ff3b5c';
        ctx.shadowBlur = 10 + beatPulse * 10;
        ctx.fillStyle = '#ff3b5c';
        ctx.beginPath();
        ctx.moveTo(0, 5);
        ctx.bezierCurveTo(-7, 1, -7, -6, 0, -3);
        ctx.bezierCurveTo(7, -6, 7, 1, 0, 5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }
    _projectDiverPoint(whale, wx, wy, lx, ly) {
        const s = whale.scale || 1;
        const cos = Math.cos(whale.angle);
        const sin = Math.sin(whale.angle);
        const f = whale.facing < 0 ? -1 : 1;
        const u = whale.upsideDown ? -1 : 1;
        const rx = lx * f * s;
        const ry = ly * u * s;
        return {
            x: wx + rx * cos - ry * sin,
            y: wy + rx * sin + ry * cos,
        };
    }
    _renderLabelPills(ctx, labels) {
        ctx.save();
        ctx.font = '700 10.5px Nunito, sans-serif';
        ctx.textAlign = 'center';
        for (const lbl of labels) {
            const tw = ctx.measureText(lbl.text).width;
            const bw = tw + 12;
            const bh = 18;
            const lx = Math.max(bw / 2 + 10, Math.min(this.width - bw / 2 - 10, lbl.slot.x));
            const ly = Math.max(92, Math.min(this.height - 134, lbl.slot.y));
            ctx.strokeStyle = `${lbl.color}88`;
            ctx.lineWidth = 1;
            ctx.setLineDash([3, 3]);
            ctx.beginPath();
            ctx.moveTo(lbl.organ.x, lbl.organ.y);
            ctx.lineTo(lx, ly);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = 'rgba(4, 12, 28, 0.82)';
            ctx.strokeStyle = lbl.color;
            ctx.lineWidth = 1;
            this._roundRect(ctx, lx - bw / 2, ly - bh / 2, bw, bh, 9);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#f8fbff';
            ctx.fillText(lbl.text, lx, ly + 3.5);
        }
        ctx.restore();
    }
    _drawOrganLabels(ctx, whale, wx, wy) {
        const lungPct = Math.round((whale.lungVolume ?? 1) * 100);
        const coolState = (whale.spermacetiCool ?? 0) > 0.5 ? 'Cooled (Dense)' : 'Warm (Buoyant)';
        const isVertical = Math.abs(Math.sin(whale.angle)) > 0.7;
        const labels = [
            {
                organ: this._projectDiverPoint(whale, wx, wy, 76, -15),
                slot: isVertical ? { x: wx + 112, y: wy - 84 } : { x: wx + 115, y: wy - 64 },
                text: `Spermaceti • ${coolState}`,
                color: (whale.spermacetiCool ?? 0) > 0.5 ? '#5ce1ff' : '#ffd166',
            },
            {
                organ: this._projectDiverPoint(whale, wx, wy, 10, -5),
                slot: isVertical ? { x: wx - 114, y: wy - 14 } : { x: wx - 105, y: wy - 64 },
                text: `Lungs ${lungPct}%${lungPct <= 25 ? ' (Flat)' : ''}`,
                color: '#ff9ab6',
            },
            {
                organ: this._projectDiverPoint(whale, wx, wy, 29, 7),
                slot: isVertical ? { x: wx + 110, y: wy + 24 } : { x: wx + 18, y: wy + 78 },
                text: `♥ ${Math.round(whale.bpm)} bpm`,
                color: '#ff5c7c',
            },
        ];
        this._renderLabelPills(ctx, labels);
    }
    _drawElephantSeal(ctx, seal, x, y, time, xrayMode, isSleeping) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(seal.angle);
        if (seal.facing < 0)
            ctx.scale(-1, 1);
        if (seal.upsideDown)
            ctx.scale(1, -1);
        const scale = seal.scale || 1;
        ctx.scale(scale, scale);
        const kick = isSleeping ? 0 : Math.sin(time * seal.swimFreq) * 12;
        const finBob = isSleeping ? 0.1 : Math.sin(time * seal.swimFreq + 1.0) * 0.14;
        if (seal.depth > 220) {
            ctx.shadowColor = xrayMode ? 'rgba(92, 232, 255, 0.48)' : 'rgba(130, 210, 255, 0.32)';
            ctx.shadowBlur = 18;
        }
        // Rear twin flippers (side-to-side pinniped propulsion!)
        ctx.save();
        ctx.translate(-56, 0);
        ctx.fillStyle = xrayMode ? 'rgba(110, 148, 178, 0.42)' : '#5f5246';
        ctx.beginPath();
        ctx.moveTo(4, -7);
        ctx.quadraticCurveTo(-18, -19 + kick * 0.65, -36, -24 + kick);
        ctx.quadraticCurveTo(-22, -4 + kick * 0.4, -20, 0 + kick * 0.25);
        ctx.quadraticCurveTo(-22, 4 + kick * 0.4, -36, 24 + kick);
        ctx.quadraticCurveTo(-18, 19 + kick * 0.65, 4, 7);
        ctx.closePath();
        ctx.fill();
        if (xrayMode) {
            ctx.strokeStyle = 'rgba(130, 224, 255, 0.55)';
            ctx.lineWidth = 1.3;
            ctx.stroke();
        }
        ctx.restore();
        // Plump bull elephant seal body & bulbous proboscis nose
        const bodyGrad = ctx.createLinearGradient(-60, -28, 72, 28);
        if (xrayMode) {
            bodyGrad.addColorStop(0, 'rgba(128, 114, 98, 0.24)');
            bodyGrad.addColorStop(0.55, 'rgba(154, 140, 122, 0.20)');
            bodyGrad.addColorStop(1, 'rgba(104, 92, 80, 0.28)');
        }
        else {
            bodyGrad.addColorStop(0, '#6e6052');
            bodyGrad.addColorStop(0.5, '#8a7967');
            bodyGrad.addColorStop(1, '#5b4e42');
        }
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.moveTo(64, -8);
        // Iconic bulbous bull proboscis (trunk-like snout!)
        ctx.quadraticCurveTo(78, -14, 78, -2);
        ctx.quadraticCurveTo(79, 8, 68, 10);
        // Lower jaw & thick neck/chest
        ctx.quadraticCurveTo(54, 14, 34, 22);
        ctx.quadraticCurveTo(-8, 30, -56, 10);
        ctx.lineTo(-56, -10);
        // Rounded back & shoulders
        ctx.quadraticCurveTo(-10, -28, 32, -22);
        ctx.quadraticCurveTo(48, -20, 64, -8);
        ctx.closePath();
        ctx.fill();
        if (xrayMode) {
            ctx.strokeStyle = 'rgba(138, 232, 255, 0.78)';
            ctx.lineWidth = 1.9;
            ctx.stroke();
        }
        ctx.shadowBlur = 0;
        if (xrayMode) {
            this._drawSealOrgans(ctx, seal, time);
        }
        else {
            ctx.fillStyle = 'rgba(232, 218, 198, 0.2)';
            ctx.beginPath();
            ctx.ellipse(-6, 14, 38, 9, 0.04, 0, Math.PI * 2);
            ctx.fill();
        }
        // Lower jaw opening during capture
        if (seal.jawOpen > 0.08) {
            ctx.save();
            ctx.translate(48, 8);
            ctx.rotate(seal.jawOpen * 0.42);
            ctx.fillStyle = xrayMode ? 'rgba(90, 82, 74, 0.55)' : '#5b4e42';
            ctx.beginPath();
            ctx.moveTo(0, -2);
            ctx.lineTo(22, 0);
            ctx.quadraticCurveTo(22, 6, 0, 6);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }
        // Huge light-gathering night-vision eye (closed gently when sleeping!)
        if (isSleeping) {
            ctx.strokeStyle = '#111827';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(49, -6, 4.5, 0.15, Math.PI - 0.15);
            ctx.stroke();
        }
        else {
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(49, -6, 5.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#a5f3fc';
            ctx.beginPath();
            ctx.arc(50.8, -7.8, 1.9, 0, Math.PI * 2);
            ctx.fill();
        }
        // Ultra-sensitive bumpy whiskers (vibrissae) with wake-sensing glow!
        const wGlow = seal.whiskerGlow || 0;
        ctx.strokeStyle = wGlow > 0.1 ? `rgba(94, 242, 255, ${0.45 + wGlow * 0.55})` : 'rgba(236, 244, 255, 0.68)';
        ctx.lineWidth = wGlow > 0.1 ? 1.8 : 1.1;
        if (wGlow > 0.1) {
            ctx.shadowColor = '#38e8ff';
            ctx.shadowBlur = 10;
        }
        for (let i = -1; i <= 1; i++) {
            ctx.beginPath();
            ctx.moveTo(64, 3 + i * 2.5);
            ctx.quadraticCurveTo(78, 7 + i * 5, 86, 12 + i * 6);
            ctx.stroke();
        }
        ctx.shadowBlur = 0;
        // Front pectoral flipper
        ctx.save();
        ctx.translate(16, 15);
        ctx.rotate(0.45 + finBob);
        ctx.fillStyle = xrayMode ? 'rgba(110, 148, 178, 0.45)' : '#574a3e';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-4, 18, -16, 22);
        ctx.quadraticCurveTo(-20, 10, -8, -2);
        ctx.closePath();
        ctx.fill();
        if (xrayMode) {
            ctx.strokeStyle = 'rgba(138, 232, 255, 0.55)';
            ctx.lineWidth = 1.2;
            ctx.stroke();
        }
        ctx.restore();
        ctx.restore();
        if (xrayMode) {
            this._drawSealOrganLabels(ctx, seal, x, y);
        }
    }
    _drawSealOrgans(ctx, seal, time) {
        const lungVol = seal.lungVolume ?? 0.38;
        const vaso = seal.vasoconstriction ?? 0;
        // 1. Peripheral Blood Flow (shifts from warm crimson -> icy cool blue when restricted!)
        const periphColor = lerpColor([239, 68, 98], [76, 175, 255], vaso);
        ctx.save();
        ctx.strokeStyle = periphColor;
        ctx.globalAlpha = 0.68;
        ctx.lineWidth = 2.6 - vaso * 1.1;
        ctx.beginPath();
        ctx.moveTo(20, 6);
        ctx.lineTo(10, 22); // to front flipper
        ctx.moveTo(-22, 4);
        ctx.lineTo(-56, 2); // to rear flippers
        ctx.stroke();
        ctx.restore();
        // 2. Core Oxygen-Rich Blood Tank (Heart -> Brain & Spine stays vivid crimson!)
        const oxyAlpha = 0.4 + (seal.oxygen / 100) * 0.5;
        ctx.save();
        ctx.strokeStyle = `rgba(244, 63, 94, ${oxyAlpha})`;
        ctx.shadowColor = 'rgba(244, 63, 94, 0.7)';
        ctx.shadowBlur = 8;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(45, -10);
        ctx.quadraticCurveTo(28, -4, 18, 4);
        ctx.quadraticCurveTo(-6, -2, -26, -3);
        ctx.stroke();
        // Brain highlight
        ctx.fillStyle = 'rgba(255, 130, 160, 0.88)';
        ctx.beginPath();
        ctx.ellipse(44, -11, 8, 5.5, -0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        // 3. Exhaled & Collapsing Lungs
        ctx.save();
        const breathPulse = lungVol > 0.5 ? Math.sin(time * 3.2) * 1.2 : 0;
        const lungH = Math.max(2.6, 11 * lungVol + breathPulse);
        const lungW = 16 + (1 - lungVol) * 2;
        const lungY = -4 + (1 - lungVol) * 4;
        ctx.shadowColor = 'rgba(255, 118, 152, 0.75)';
        ctx.shadowBlur = 9;
        ctx.fillStyle = 'rgba(255, 146, 176, 0.85)';
        ctx.beginPath();
        ctx.ellipse(4, lungY, lungW, lungH, -0.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 228, 236, 0.9)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
        // 4. Hinged Ribcage flexing inward
        ctx.save();
        ctx.strokeStyle = 'rgba(226, 244, 255, 0.58)';
        ctx.lineWidth = 1.4;
        const ribFlex = (1 - lungVol) * 4.5;
        for (let r = 0; r < 5; r++) {
            const rx = -10 + r * 6.5;
            ctx.beginPath();
            ctx.moveTo(rx, -15 + ribFlex * 0.35);
            ctx.quadraticCurveTo(rx - 2, 0, rx + 1, 12 - ribFlex);
            ctx.stroke();
        }
        ctx.restore();
        // 5. Live Beating Heart (drops from 100 bpm -> 6–8 bpm!)
        ctx.save();
        const beatPulse = Math.pow(Math.max(0, Math.sin(seal.heartPhase || 0)), 6);
        const hScale = 1 + beatPulse * 0.38;
        ctx.translate(22, 6);
        ctx.scale(hScale, hScale);
        ctx.shadowColor = '#ff3b5c';
        ctx.shadowBlur = 10 + beatPulse * 10;
        ctx.fillStyle = '#ff3b5c';
        ctx.beginPath();
        ctx.moveTo(0, 4.5);
        ctx.bezierCurveTo(-6, 1, -6, -5.5, 0, -2.5);
        ctx.bezierCurveTo(6, -5.5, 6, 1, 0, 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }
    _drawSealOrganLabels(ctx, seal, sx, sy) {
        const lungPct = Math.round((seal.lungVolume ?? 0.38) * 100);
        const coreOnly = (seal.vasoconstriction ?? 0) > 0.55;
        const labels = [
            {
                organ: this._projectDiverPoint(seal, sx, sy, 44, -11),
                slot: { x: sx + 108, y: sy - 58 },
                text: coreOnly ? 'Core Blood (Restricted)' : 'Blood: Full Circulation',
                color: coreOnly ? '#5ce1ff' : '#fb7185',
            },
            {
                organ: this._projectDiverPoint(seal, sx, sy, 4, -4),
                slot: { x: sx - 96, y: sy - 58 },
                text: `Lungs ${lungPct}%${lungPct <= 20 ? ' (Exhaled/Flat)' : ''}`,
                color: '#ff9ab6',
            },
            {
                organ: this._projectDiverPoint(seal, sx, sy, 22, 6),
                slot: { x: sx + 14, y: sy + 68 },
                text: `♥ ${Math.round(seal.bpm)} bpm`,
                color: '#ff5c7c',
            },
        ];
        this._renderLabelPills(ctx, labels);
    }
    _drawPrey(ctx, prey, x, y, time) {
        ctx.save();
        ctx.translate(x, y);
        if (prey.facing < 0)
            ctx.scale(-1, 1);
        const bob = Math.sin(time * 3.5) * 4;
        ctx.translate(0, bob);
        const halo = ctx.createRadialGradient(0, 0, 8, 0, 0, 68 * prey.data.size);
        halo.addColorStop(0, prey.data.type === 'colossal' ? 'rgba(255, 56, 100, 0.35)' : 'rgba(91, 245, 200, 0.28)');
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, 68 * prey.data.size, 0, Math.PI * 2);
        ctx.fill();
        const id = prey.data.id;
        const s = prey.data.size;
        ctx.scale(s, s);
        if (id === 'colossal_squid' || id === 'warty_squid' || id === 'glass_squid') {
            const isColossal = id === 'colossal_squid';
            const isGlass = id === 'glass_squid';
            // Mantle visibly swells during water-intake pause & narrows during jet push!
            const swell = 0.88 + (prey.mantleExpand ?? 0.5) * 0.3;
            ctx.strokeStyle = isGlass ? 'rgba(180, 252, 255, 0.72)' : prey.data.color;
            ctx.lineCap = 'round';
            for (let i = 0; i < (isColossal ? 8 : 6); i++) {
                const offset = (i - (isColossal ? 3.5 : 2.5)) * 2.5;
                const isFeedingTentacle = isColossal && (i === 1 || i === 6);
                const len = isFeedingTentacle ? 86 : isColossal ? 48 : 38;
                ctx.lineWidth = isFeedingTentacle ? 2.1 : isColossal ? 2.5 : 2.0;
                ctx.beginPath();
                ctx.moveTo(-14, offset);
                ctx.bezierCurveTo(-14 - len * 0.4, offset + Math.sin(time * 5 + i) * 9, -14 - len * 0.75, offset - Math.cos(time * 4.5 + i) * 11, -14 - len, offset + Math.sin(time * 6 + i * 1.3) * 8);
                ctx.stroke();
                if (isFeedingTentacle) {
                    ctx.fillStyle = '#ffe066';
                    ctx.beginPath();
                    ctx.arc(-14 - len + 4, offset + Math.sin(time * 6 + i * 1.3) * 7, 2.2, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
            // Sleek triangular tail fins (mantle tip)
            ctx.fillStyle = isGlass ? 'rgba(130, 245, 255, 0.35)' : prey.data.accent;
            ctx.beginPath();
            ctx.moveTo(14, 0);
            ctx.lineTo(34, -14 * swell);
            ctx.lineTo(42, 0);
            ctx.lineTo(34, 14 * swell);
            ctx.closePath();
            ctx.fill();
            // Slim, muscular torpedo mantle (much less bulky than the sperm whale!)
            ctx.fillStyle = isGlass ? 'rgba(150, 250, 255, 0.38)' : prey.data.color;
            ctx.strokeStyle = isGlass ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.28)';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(40, 0);
            ctx.quadraticCurveTo(16, -12 * swell, -14, -8 * swell);
            ctx.lineTo(-14, 8 * swell);
            ctx.quadraticCurveTo(16, 12 * swell, 40, 0);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // Dinner-plate eye on Colossal Squid
            const eyeR = isColossal ? 6.2 : 4.2;
            ctx.fillStyle = '#fff59d';
            ctx.shadowColor = '#ffd166';
            ctx.shadowBlur = isColossal ? 12 : 5;
            ctx.beginPath();
            ctx.arc(-8, -2.5, eyeR, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#111827';
            ctx.beginPath();
            ctx.arc(-9, -2.5, eyeR * 0.45, 0, Math.PI * 2);
            ctx.fill();
        }
        else if (id === 'starry_skate') {
            const flap = Math.sin(time * 4.5) * 8;
            ctx.fillStyle = prey.data.color;
            ctx.beginPath();
            ctx.moveTo(32, 0);
            ctx.quadraticCurveTo(6, -34 + flap, -16, -6);
            ctx.lineTo(-42, 0);
            ctx.lineTo(-16, 6);
            ctx.quadraticCurveTo(6, 34 - flap, 32, 0);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = prey.data.accent;
            const spots = [
                [-4, -10],
                [8, -7],
                [4, 9],
                [-6, 11],
                [14, 0],
            ];
            for (const [sx, sy] of spots) {
                ctx.beginPath();
                ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        else if (id === 'deep_octopus') {
            ctx.strokeStyle = prey.data.color;
            ctx.lineWidth = 4;
            ctx.lineCap = 'round';
            for (let i = 0; i < 6; i++) {
                const ang = (i / 5 - 0.5) * 1.4;
                ctx.beginPath();
                ctx.moveTo(-4, 6);
                ctx.quadraticCurveTo(-18 + Math.cos(ang) * 8, 18 + Math.sin(time * 5 + i) * 7, -28 + i * 10, 26 + Math.cos(time * 4 + i) * 6);
                ctx.stroke();
            }
            ctx.fillStyle = prey.data.color;
            ctx.beginPath();
            ctx.ellipse(0, -4, 18, 20, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(-6, 0, 3.5, 0, Math.PI * 2);
            ctx.arc(6, 0, 3.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#111';
            ctx.beginPath();
            ctx.arc(-6, 0, 1.8, 0, Math.PI * 2);
            ctx.arc(6, 0, 1.8, 0, Math.PI * 2);
            ctx.fill();
        }
        else if (id === 'grenadier') {
            const offsets = [
                [0, 0],
                [-22, -16],
                [18, -14],
                [-14, 16],
            ];
            offsets.forEach(([ox, oy], idx) => {
                ctx.save();
                ctx.translate(ox, oy + Math.sin(time * 5 + idx) * 4);
                ctx.fillStyle = prey.data.color;
                ctx.beginPath();
                ctx.moveTo(16, 0);
                ctx.quadraticCurveTo(4, -9, -22, 0);
                ctx.quadraticCurveTo(4, 9, 16, 0);
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = '#fff';
                ctx.beginPath();
                ctx.arc(9, -2, 2.8, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#0f172a';
                ctx.beginPath();
                ctx.arc(9.5, -2, 1.3, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            });
        }
        else {
            const tail = Math.sin(time * 6) * 6;
            ctx.fillStyle = prey.data.color;
            ctx.beginPath();
            ctx.moveTo(34, 0);
            ctx.quadraticCurveTo(10, -18, -24, -7);
            ctx.lineTo(-38, -14 + tail);
            ctx.lineTo(-34, tail * 0.4);
            ctx.lineTo(-38, 14 + tail);
            ctx.lineTo(-24, 7);
            ctx.quadraticCurveTo(10, 18, 34, 0);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = prey.data.accent;
            ctx.beginPath();
            ctx.ellipse(4, 6, 18, 5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(20, -4, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(21, -4, 2, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }
    _drawCreature(ctx, c, x, y, time) {
        ctx.save();
        ctx.translate(x, y);
        if (c.vx < 0)
            ctx.scale(-1, 1);
        const k = c.data.kind;
        const t = time + c.phase;
        if (c.flashTimer > 0) {
            ctx.strokeStyle = `rgba(91, 245, 200, ${c.flashTimer})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, 0, c.data.size + 8, 0, Math.PI * 2);
            ctx.stroke();
        }
        if (k === 'penguin') {
            const flap = Math.sin(t * 10) * 6;
            ctx.fillStyle = '#1e293b';
            ctx.beginPath();
            ctx.ellipse(0, 0, 22, 10, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#f8fafc';
            ctx.beginPath();
            ctx.ellipse(0, 3.5, 17, 6, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fbbf24';
            ctx.beginPath();
            ctx.ellipse(12, 1, 5, 4, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#f97316';
            ctx.beginPath();
            ctx.moveTo(21, -1);
            ctx.lineTo(29, 1);
            ctx.lineTo(21, 3);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.ellipse(2, 5 + flap * 0.35, 10, 3.5, 0.4, 0, Math.PI * 2);
            ctx.fill();
        }
        else if (k === 'krill') {
            for (let i = 0; i < 9; i++) {
                const kx = Math.cos(i * 1.7 + t) * 20;
                const ky = Math.sin(i * 2.1 + t * 1.4) * 12;
                ctx.fillStyle = i % 2 === 0 ? '#ff7b89' : '#ffb3b8';
                ctx.beginPath();
                ctx.ellipse(kx, ky, 5, 2.2, 0.15, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        else if (k === 'seal') {
            const wag = Math.sin(t * 5) * 4;
            ctx.fillStyle = '#7c8ea6';
            ctx.beginPath();
            ctx.ellipse(0, 0, 26, 12, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#cbd5e1';
            ctx.beginPath();
            ctx.arc(20, -2, 9, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#64748b';
            ctx.beginPath();
            ctx.moveTo(-22, 0);
            ctx.lineTo(-34, -8 + wag);
            ctx.lineTo(-34, 8 + wag);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(23, -4, 2.2, 0, Math.PI * 2);
            ctx.fill();
        }
        else if (k === 'orca') {
            const tail = Math.sin(t * 4.5) * 6;
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.ellipse(0, 0, 42, 16, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(-6, -14);
            ctx.lineTo(-14, -38);
            ctx.lineTo(8, -14);
            ctx.closePath();
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(-36, 0);
            ctx.lineTo(-54, -14 + tail);
            ctx.lineTo(-48, tail * 0.3);
            ctx.lineTo(-54, 14 + tail);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#f8fafc';
            ctx.beginPath();
            ctx.ellipse(6, 8, 24, 6, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.ellipse(24, -4, 6, 3, -0.2, 0, Math.PI * 2);
            ctx.fill();
        }
        else if (k === 'comb_jelly') {
            const hue = (t * 80) % 360;
            ctx.fillStyle = 'rgba(190, 245, 255, 0.24)';
            ctx.strokeStyle = `hsla(${hue}, 100%, 72%, 0.85)`;
            ctx.lineWidth = 2;
            ctx.shadowColor = `hsl(${hue}, 100%, 65%)`;
            ctx.shadowBlur = 12;
            ctx.beginPath();
            ctx.ellipse(0, 0, 14, 19, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            for (let r = -1; r <= 1; r++) {
                ctx.strokeStyle = `hsla(${(hue + r * 70 + 360) % 360}, 100%, 70%, 0.9)`;
                ctx.beginPath();
                ctx.moveTo(r * 6, -14);
                ctx.lineTo(r * 6, 14);
                ctx.stroke();
            }
            ctx.shadowBlur = 0;
        }
        else if (k === 'elephant_seal') {
            const wag = Math.sin(t * 4) * 5;
            ctx.fillStyle = '#8a7967';
            ctx.beginPath();
            ctx.ellipse(0, 0, 28, 13, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#6e6052';
            ctx.beginPath();
            ctx.arc(24, -1, 10, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(-24, 0);
            ctx.lineTo(-38, -9 + wag);
            ctx.lineTo(-38, 9 + wag);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(27, -3, 2.5, 0, Math.PI * 2);
            ctx.fill();
        }
        else if (k === 'sperm_whale') {
            const tail = Math.sin(t * 3) * 5;
            ctx.fillStyle = '#3b506e';
            ctx.beginPath();
            ctx.ellipse(0, 0, 52, 17, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillRect(14, -17, 38, 28);
            ctx.beginPath();
            ctx.moveTo(-48, 0);
            ctx.lineTo(-66, -15 + tail);
            ctx.lineTo(-60, tail * 0.4);
            ctx.lineTo(-66, 15 + tail);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#f8fafc';
            ctx.beginPath();
            ctx.arc(28, 3, 2.2, 0, Math.PI * 2);
            ctx.fill();
        }
        else if (k === 'lanternfish') {
            const pts = [
                [0, 0],
                [-18, -10],
                [16, -9],
                [-10, 12],
            ];
            pts.forEach(([ox, oy], idx) => {
                ctx.save();
                ctx.translate(ox, oy + Math.sin(t * 6 + idx) * 3);
                ctx.fillStyle = '#60a5fa';
                ctx.beginPath();
                ctx.ellipse(0, 0, 10, 4.5, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#7ef9ff';
                ctx.shadowColor = '#38e8ff';
                ctx.shadowBlur = 8;
                for (let p = -5; p <= 4; p += 3) {
                    ctx.beginPath();
                    ctx.arc(p, 3, 1.3, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.shadowBlur = 0;
                ctx.restore();
            });
        }
        else if (k === 'icefish') {
            ctx.fillStyle = 'rgba(206, 242, 255, 0.48)';
            ctx.strokeStyle = 'rgba(230, 250, 255, 0.85)';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(26, 0);
            ctx.quadraticCurveTo(4, -10, -24, -4);
            ctx.lineTo(-32, -10);
            ctx.lineTo(-32, 10);
            ctx.lineTo(-24, 4);
            ctx.quadraticCurveTo(4, 10, 26, 0);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#e0f2fe';
            ctx.beginPath();
            ctx.arc(14, -2, 2.5, 0, Math.PI * 2);
            ctx.fill();
        }
        else if (k === 'shark') {
            const wag = Math.sin(t * 2.5) * 6;
            ctx.fillStyle = '#475569';
            ctx.beginPath();
            ctx.moveTo(46, 0);
            ctx.quadraticCurveTo(10, -18, -36, -6);
            ctx.lineTo(-56, -16 + wag);
            ctx.lineTo(-46, wag * 0.4);
            ctx.lineTo(-52, 12 + wag);
            ctx.lineTo(-36, 7);
            ctx.quadraticCurveTo(10, 16, 46, 0);
            ctx.closePath();
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(0, -14);
            ctx.lineTo(-10, -24);
            ctx.lineTo(-16, -12);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#cbd5e1';
            ctx.beginPath();
            ctx.arc(30, -3, 2.5, 0, Math.PI * 2);
            ctx.fill();
        }
        else if (k === 'crabeater_seal') {
            const wag = Math.sin(t * 5.2) * 4;
            ctx.fillStyle = '#c8c3b8';
            ctx.beginPath();
            ctx.ellipse(0, 0, 26, 10.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#e2ddd3';
            ctx.beginPath();
            ctx.ellipse(4, 3, 18, 5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#b4afa4';
            ctx.beginPath();
            ctx.arc(22, -2, 8.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(-22, 0);
            ctx.lineTo(-34, -7 + wag);
            ctx.lineTo(-34, 7 + wag);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(25, -3.5, 2.2, 0, Math.PI * 2);
            ctx.fill();
        }
        else if (k === 'leopard_seal') {
            const wag = Math.sin(t * 4.4) * 5;
            ctx.fillStyle = '#52606d';
            ctx.beginPath();
            ctx.ellipse(0, 0, 32, 11.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#cbd5e1';
            ctx.beginPath();
            ctx.ellipse(2, 4, 24, 5.5, 0, 0, Math.PI * 2);
            ctx.fill();
            // Spots
            ctx.fillStyle = '#334155';
            for (const [sx, sy] of [[-10, 2], [-2, 4], [8, 3], [16, 2]]) {
                ctx.beginPath();
                ctx.arc(sx, sy, 2.1, 0, Math.PI * 2);
                ctx.fill();
            }
            // Long reptilian predator snout
            ctx.fillStyle = '#475569';
            ctx.beginPath();
            ctx.ellipse(30, -2, 12, 7.5, -0.05, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(-28, 0);
            ctx.lineTo(-42, -9 + wag);
            ctx.lineTo(-42, 9 + wag);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(32, -4, 2.2, 0, Math.PI * 2);
            ctx.fill();
        }
        else if (k === 'bottlenose_whale') {
            const tail = Math.sin(t * 3.5) * 5;
            ctx.fillStyle = '#5b728e';
            ctx.beginPath();
            ctx.ellipse(0, 0, 38, 13.5, 0, 0, Math.PI * 2);
            ctx.fill();
            // Bulbous melon forehead + slender beak
            ctx.beginPath();
            ctx.arc(24, -4, 11, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.ellipse(38, 1, 9, 3.5, 0, 0, Math.PI * 2);
            ctx.fill();
            // Falcate dorsal fin
            ctx.beginPath();
            ctx.moveTo(-8, -11);
            ctx.lineTo(-18, -24);
            ctx.lineTo(-22, -10);
            ctx.closePath();
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(-34, 0);
            ctx.lineTo(-50, -12 + tail);
            ctx.lineTo(-45, tail * 0.3);
            ctx.lineTo(-50, 12 + tail);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(28, -2, 2.1, 0, Math.PI * 2);
            ctx.fill();
        }
        else if (k === 'dragonfish') {
            const swish = Math.sin(t * 5) * 3;
            ctx.fillStyle = '#0f172a';
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(26, -2);
            ctx.quadraticCurveTo(0, -9, -32, -3);
            ctx.lineTo(-40, -9 + swish);
            ctx.lineTo(-37, swish * 0.4);
            ctx.lineTo(-40, 8 + swish);
            ctx.lineTo(-32, 3);
            ctx.quadraticCurveTo(0, 8, 26, 2);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // Chin barbel lure
            ctx.strokeStyle = '#94a3b8';
            ctx.beginPath();
            ctx.moveTo(18, 4);
            ctx.quadraticCurveTo(26, 15, 32, 11);
            ctx.stroke();
            ctx.fillStyle = '#fda4af';
            ctx.shadowColor = '#fb7185';
            ctx.shadowBlur = 12;
            ctx.beginPath();
            ctx.arc(32, 11, 2.8, 0, Math.PI * 2);
            ctx.fill();
            // Deep-red stealth cheek photophore ("sniper flashlight")
            ctx.fillStyle = '#f43f5e';
            ctx.shadowColor = '#f43f5e';
            ctx.shadowBlur = 14;
            ctx.beginPath();
            ctx.arc(19, 1, 2.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
        }
        else if (k === 'sea_spider') {
            const step = Math.sin(t * 2.8) * 3;
            ctx.strokeStyle = '#fda4af';
            ctx.lineWidth = 2.1;
            ctx.lineCap = 'round';
            for (let side = -1; side <= 1; side += 2) {
                for (let leg = 0; leg < 4; leg++) {
                    const angleOffset = (leg - 1.5) * 0.42;
                    const kneeX = Math.cos(angleOffset) * 14 * (leg < 2 ? 1 : -1);
                    const kneeY = side * (10 + leg * 2) + (leg % 2 === 0 ? step : -step) * 0.4;
                    const footX = kneeX * 1.9;
                    const footY = side * (16 + Math.abs(leg - 1.5) * 3) + (leg % 2 === 0 ? -step : step);
                    ctx.beginPath();
                    ctx.moveTo(0, 0);
                    ctx.lineTo(kneeX, kneeY);
                    ctx.lineTo(footX, footY);
                    ctx.stroke();
                }
            }
            ctx.fillStyle = '#fecdd3';
            ctx.beginPath();
            ctx.ellipse(0, 0, 7, 3.2, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        else if (k === 'dumbo') {
            const flap = Math.sin(t * 5) * 6;
            ctx.fillStyle = '#f472b6';
            ctx.beginPath();
            ctx.ellipse(-12, -8 + flap * 0.4, 9, 4.5, -0.4, 0, Math.PI * 2);
            ctx.ellipse(12, -8 + flap * 0.4, 9, 4.5, 0.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(0, 0, 14, Math.PI, 0);
            ctx.lineTo(14, 10);
            ctx.quadraticCurveTo(7, 16, 0, 10);
            ctx.quadraticCurveTo(-7, 16, -14, 10);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(-5, 0, 2.2, 0, Math.PI * 2);
            ctx.arc(5, 0, 2.2, 0, Math.PI * 2);
            ctx.fill();
        }
        else if (k === 'jellyfish') {
            const pulse = Math.sin(t * 4) * 3;
            ctx.shadowColor = '#c084fc';
            ctx.shadowBlur = 14;
            ctx.fillStyle = 'rgba(192, 132, 252, 0.65)';
            ctx.beginPath();
            ctx.arc(0, -4, 15 + pulse * 0.4, Math.PI, 0);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#22d3ee';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(-15 - pulse * 0.4, -4);
            ctx.lineTo(15 + pulse * 0.4, -4);
            ctx.stroke();
            ctx.strokeStyle = 'rgba(232, 121, 249, 0.72)';
            ctx.lineWidth = 1.6;
            for (let i = -2; i <= 2; i++) {
                ctx.beginPath();
                ctx.moveTo(i * 5, -3);
                ctx.quadraticCurveTo(i * 5 + Math.sin(t * 4 + i) * 6, 12, i * 4, 24);
                ctx.stroke();
            }
            ctx.shadowBlur = 0;
        }
        else if (k === 'elephant_seal') {
            const wag = Math.sin(t * 4) * 5;
            ctx.fillStyle = '#8a7967';
            ctx.beginPath();
            ctx.ellipse(0, 0, 28, 13, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#6e6052';
            ctx.beginPath();
            ctx.arc(24, -1, 10, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(-24, 0);
            ctx.lineTo(-38, -9 + wag);
            ctx.lineTo(-38, 9 + wag);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(27, -3, 2.5, 0, Math.PI * 2);
            ctx.fill();
        }
        else if (k === 'sperm_whale') {
            const tail = Math.sin(t * 3) * 5;
            ctx.fillStyle = '#3b506e';
            ctx.beginPath();
            ctx.ellipse(0, 0, 52, 17, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillRect(14, -17, 38, 28);
            ctx.beginPath();
            ctx.moveTo(-48, 0);
            ctx.lineTo(-66, -15 + tail);
            ctx.lineTo(-60, tail * 0.4);
            ctx.lineTo(-66, 15 + tail);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#f8fafc';
            ctx.beginPath();
            ctx.arc(28, 3, 2.2, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }
    _drawParticles(ctx, particles, cameraX, cameraDepth, pxPerMeter) {
        ctx.save();
        for (const p of particles) {
            const px = p.x - cameraX;
            const py = this.depthToY(p.depth, cameraDepth, pxPerMeter);
            const alpha = Math.max(0, p.life / p.maxLife);
            if (p.glow) {
                ctx.shadowColor = p.color;
                ctx.shadowBlur = 10;
            }
            else {
                ctx.shadowBlur = 0;
            }
            ctx.globalAlpha = alpha * (p.opacity ?? 1);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(px, py, p.r, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }
    _drawPopups(ctx, popups, cameraX, cameraDepth, pxPerMeter) {
        ctx.save();
        ctx.font = '700 13px Fredoka, sans-serif';
        ctx.textAlign = 'center';
        for (const pop of popups) {
            const rawPx = pop.x - cameraX;
            const rawPy = this.depthToY(pop.depth, cameraDepth, pxPerMeter);
            const py = Math.max(98, Math.min(this.height - 142, rawPy));
            const alpha = Math.min(1, pop.life / 0.6);
            ctx.globalAlpha = Math.max(0, alpha);
            const textWidth = ctx.measureText(pop.text).width;
            const padX = 10;
            const boxW = textWidth + padX * 2;
            const boxH = 26;
            const px = Math.max(boxW / 2 + 12, Math.min(this.width - boxW / 2 - 12, rawPx));
            ctx.fillStyle = 'rgba(8, 22, 48, 0.85)';
            ctx.strokeStyle = pop.color || '#38e8ff';
            ctx.lineWidth = 1.5;
            this._roundRect(ctx, px - boxW / 2, py - boxH / 2, boxW, boxH, 12);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.fillText(pop.text, px, py + 4.5);
        }
        ctx.restore();
    }
    _drawSeafloor(ctx, width, height, seafloorDepth, cameraX, cameraDepth, pxPerMeter, time) {
        const floorY = this.depthToY(seafloorDepth, cameraDepth, pxPerMeter);
        if (floorY > height + 40)
            return;
        ctx.save();
        // Undulating continental-shelf silt bed
        ctx.beginPath();
        ctx.moveTo(0, height);
        for (let sx = 0; sx <= width + 24; sx += 24) {
            const worldX = cameraX + sx;
            const ridge = Math.sin(worldX * 0.0045) * 14 +
                Math.cos(worldX * 0.013) * 6 +
                Math.sin(worldX * 0.029) * 3;
            ctx.lineTo(sx, floorY + ridge);
        }
        ctx.lineTo(width, height);
        ctx.closePath();
        const bedGrad = ctx.createLinearGradient(0, floorY - 18, 0, Math.max(floorY + 120, height));
        bedGrad.addColorStop(0, '#1e2c44');
        bedGrad.addColorStop(0.28, '#141e30');
        bedGrad.addColorStop(1, '#080e1a');
        ctx.fillStyle = bedGrad;
        ctx.fill();
        // Soft pale rim light along shelf sediment
        ctx.strokeStyle = 'rgba(148, 197, 235, 0.26)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let sx = 0; sx <= width + 24; sx += 24) {
            const worldX = cameraX + sx;
            const ridge = Math.sin(worldX * 0.0045) * 14 +
                Math.cos(worldX * 0.013) * 6 +
                Math.sin(worldX * 0.029) * 3;
            if (sx === 0)
                ctx.moveTo(sx, floorY + ridge);
            else
                ctx.lineTo(sx, floorY + ridge);
        }
        ctx.stroke();
        // Glass sponges & brittle stars anchored along the Antarctic shelf
        const spacing = 190;
        const firstTile = Math.floor((cameraX - 80) / spacing);
        const lastTile = Math.ceil((cameraX + width + 80) / spacing);
        for (let tile = firstTile; tile <= lastTile; tile++) {
            const worldX = tile * spacing + ((Math.abs(tile * 97) % 70) - 35);
            const sx = worldX - cameraX;
            const ridge = Math.sin(worldX * 0.0045) * 14 +
                Math.cos(worldX * 0.013) * 6 +
                Math.sin(worldX * 0.029) * 3;
            const sy = floorY + ridge + 6;
            if (sy < -40 || sy > height + 20)
                continue;
            if (Math.abs(tile) % 2 === 0) {
                // Glass sponge chimney
                const h = 24 + (Math.abs(tile * 13) % 14);
                ctx.fillStyle = 'rgba(186, 230, 253, 0.28)';
                ctx.strokeStyle = 'rgba(125, 211, 252, 0.55)';
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.moveTo(sx - 6, sy);
                ctx.quadraticCurveTo(sx - 9, sy - h * 0.6, sx - 5, sy - h);
                ctx.lineTo(sx + 5, sy - h);
                ctx.quadraticCurveTo(sx + 9, sy - h * 0.6, sx + 6, sy);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            }
            else {
                // Tiny pink sea star / benthic anemone
                const pulse = Math.sin(time * 2 + tile) * 1.2;
                ctx.strokeStyle = 'rgba(253, 164, 175, 0.65)';
                ctx.lineWidth = 2;
                for (let a = 0; a < 5; a++) {
                    const ang = -Math.PI + (a / 4) * Math.PI;
                    ctx.beginPath();
                    ctx.moveTo(sx, sy);
                    ctx.lineTo(sx + Math.cos(ang) * (9 + pulse), sy + Math.sin(ang) * 5);
                    ctx.stroke();
                }
            }
        }
        ctx.restore();
    }
    _drawLoggingPodCompanions(ctx, hero, heroVisualY, surfaceY, cameraX, _cameraDepth, pxPerMeter, time, podFade) {
        const offsets = [
            { dx: -195, dDepth: 2.5, scale: 0.76, phase: 0.9, tilt: -1.44, clearance: 34, alpha: 0.48 },
            { dx: 195, dDepth: 3.5, scale: 0.68, phase: 2.3, tilt: -1.53, clearance: 42, alpha: 0.42 },
            { dx: -335, dDepth: 4.5, scale: 0.56, phase: 4.1, tilt: -1.41, clearance: 52, alpha: 0.30 },
        ];
        ctx.save();
        for (const o of offsets) {
            const cx = hero.x + o.dx - cameraX;
            const bobPx = Math.sin(time * 0.45 + o.phase) * 3.5;
            const compAngle = o.tilt + Math.sin(time * 0.35 + o.phase) * 0.04;
            const rawCy = heroVisualY + o.dDepth * pxPerMeter + bobPx;
            const cy = computeSubmergedWhaleY(rawCy, surfaceY, compAngle, o.scale, o.clearance);
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(compAngle);
            ctx.scale(o.scale, o.scale);
            ctx.globalAlpha = o.alpha * podFade;
            // Companion vertical drift-sleep silhouette (nose cleanly underwater, motionless flukes)
            ctx.fillStyle = '#1e334f';
            ctx.beginPath();
            ctx.moveTo(106, -26);
            ctx.quadraticCurveTo(109, 8, 92, 22);
            ctx.quadraticCurveTo(38, 25, -45, 16);
            ctx.quadraticCurveTo(-96, 8, -118, 2);
            ctx.lineTo(-142, -18);
            ctx.lineTo(-132, 0);
            ctx.lineTo(-142, 18);
            ctx.lineTo(-118, -2);
            ctx.quadraticCurveTo(-84, -22, -25, -28);
            ctx.quadraticCurveTo(45, -34, 106, -26);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }
        ctx.restore();
    }
    _drawHoverHalo(ctx, x, y, rx, ry, angle, time) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        const pulse = 1 + Math.sin(time * 5) * 0.03;
        ctx.scale(pulse, pulse);
        ctx.strokeStyle = 'rgba(91, 245, 200, 0.78)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.shadowColor = '#38e8ff';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
    }
    _roundRect(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
    }
}
//# sourceMappingURL=renderer.js.map