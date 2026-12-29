import * as THREE from '../vendor/three.module.min.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// 1. Pastel Carnival Toy-Pit Velvet Floor with Golden Chute Guides & Center Jackpot Star!
function createPitFloorTexture() {
  const size = 512;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');

  // Warm soft sky-cream checkered carnival playmat!
  const cells = 8;
  const step = size / cells;
  for (let r = 0; r < cells; r++) {
    for (let col = 0; col < cells; col++) {
      ctx.fillStyle = (r + col) % 2 === 0 ? '#eef7ff' : '#d6ebff';
      ctx.fillRect(col * step, r * step, step, step);
    }
  }

  // Soft warm spotlight vignette in center
  const rg = ctx.createRadialGradient(256, 256, 24, 256, 256, 230);
  rg.addColorStop(0, 'rgba(255, 238, 170, 0.42)');
  rg.addColorStop(1, 'rgba(180, 218, 255, 0.0)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, size, size);

  // Crisp center golden jackpot target star emblem
  ctx.strokeStyle = 'rgba(255, 194, 58, 0.65)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(256, 256, 86, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 210, 74, 0.35)';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 54 : 24;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const x = 256 + Math.cos(a) * r;
    const y = 256 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// 2. Cheerful Pastel Candy-Striped Arcade Back Wall!
function createArcadeWallTexture() {
  const w = 512;
  const h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  const stripes = 10;
  const sw = w / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#fff5eb' : '#ffe0d6';
    ctx.fillRect(i * sw, 0, sw + 1, h);
  }

  // Subtle decorative golden diamond & star motifs
  ctx.fillStyle = 'rgba(255, 184, 72, 0.25)';
  for (let y = 52; y < h; y += 96) {
    for (let x = 44; x < w; x += 96) {
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Warm coral base wainscoting trim
  ctx.fillStyle = '#ff6b7c';
  ctx.fillRect(0, h - 56, w, 56);
  ctx.fillStyle = '#ffe072';
  ctx.fillRect(0, h - 64, w, 10);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 3. Mystery Lucky Capsule ("?") Iridescent Band Texture
function createMysteryCapsuleTexture() {
  const w = 256;
  const h = 128;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0.0, '#ff5c9c');
  g.addColorStop(0.35, '#ffcf38');
  g.addColorStop(0.68, '#3ce4b8');
  g.addColorStop(1.0, '#5a9bff');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Crisp white seam & bold "?" marks around equator!
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.fillRect(0, h * 0.46, w, 10);

  ctx.font = '900 48px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#2c1848';
  ctx.lineWidth = 6;
  [44, 128, 212].forEach((qx) => {
    ctx.strokeText('?', qx, h * 0.50);
    ctx.fillText('?', qx, h * 0.50);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 4. Crisp Star-Spark & Glow Sprites
function createSparkSpriteTexture() {
  const size = 64;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 28);
  g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  g.addColorStop(0.35, 'rgba(255,246,195,0.85)');
  g.addColorStop(1.0, 'rgba(255,200,120,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(8, 32); ctx.lineTo(56, 32);
  ctx.moveTo(32, 8); ctx.lineTo(32, 56);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGlowTexture() {
  const size = 128;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 60);
  g.addColorStop(0.0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.45, 'rgba(255,238,175,0.42)');
  g.addColorStop(1.0, 'rgba(255,210,120,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 5. Warm Sunlit Tokyo Toy-Boutique PMREM Environment (glossy vinyl & brushed gold reflections!)
function createBoutiqueEnvMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const s = new THREE.Scene();
  s.background = new THREE.Color('#ffd8c4');

  const overhead = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 16),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#fffdf0').multiplyScalar(2.6), side: THREE.DoubleSide })
  );
  overhead.position.set(2, 11, 4);
  overhead.lookAt(0, 0, 0);
  s.add(overhead);

  const pinkPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 8),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff98b8').multiplyScalar(1.5), side: THREE.DoubleSide })
  );
  pinkPanel.position.set(-10, 4, 2);
  pinkPanel.lookAt(0, 0, 0);
  s.add(pinkPanel);

  const skyPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 8),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#80dcff').multiplyScalar(1.5), side: THREE.DoubleSide })
  );
  skyPanel.position.set(10, 4, 2);
  skyPanel.lookAt(0, 0, 0);
  s.add(skyPanel);

  const rt = pmrem.fromScene(s, 0.04);
  pmrem.dispose();
  return rt.texture;
}

export function createArcadeTextures(renderer) {
  return {
    pitFloor: createPitFloorTexture(),
    arcadeWall: createArcadeWallTexture(),
    mysteryCapsule: createMysteryCapsuleTexture(),
    spark: createSparkSpriteTexture(),
    glow: createGlowTexture(),
    envMap: createBoutiqueEnvMap(renderer),
  };
}
