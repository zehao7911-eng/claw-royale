import * as THREE from '../vendor/three.module.min.js';

export const TOY_SPECS = {
  shiba:    { kind: 'shiba',    pts: 150, radius: 0.62, color: '#f49b38', accent: '#fff4de', emoji: '🐶' },
  cat:      { kind: 'cat',      pts: 150, radius: 0.60, color: '#ff8ea8', accent: '#fff5f0', emoji: '🐱' },
  bunny:    { kind: 'bunny',    pts: 200, radius: 0.60, color: '#44dca8', accent: '#e8fff6', emoji: '🐰' },
  bear:     { kind: 'bear',     pts: 250, radius: 0.64, color: '#9c78ff', accent: '#f4ecff', emoji: '🐻' },
  goldbear: { kind: 'goldbear', pts: 600, radius: 0.78, color: '#ffd438', accent: '#fff9cc', emoji: '👑' },
  mystery:  { kind: 'mystery',  pts: 200, radius: 0.62, color: '#ff60a8', accent: '#ffffff', emoji: '✨' },
  bomb:     { kind: 'bomb',     pts: 0,   radius: 0.60, color: '#26243c', accent: '#ff4848', emoji: '💣' },
};

// Build adorable sculpted 3D Plush Toy / Rainbow Mystery Capsule / Cartoon Bomb!
function buildToyVisual(spec, textures) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const eyeWhite = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const eyePupil = new THREE.MeshBasicMaterial({ color: '#1a1424' });
  const cheekMat = new THREE.MeshBasicMaterial({ color: '#ff7096' });

  const makeEye = (r = 0.085) => {
    const g = new THREE.Group();
    const p = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), eyePupil);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(r * 0.36, 6, 6), eyeWhite);
    gl.position.set(r * 0.28, r * 0.28, r * 0.78);
    g.add(p, gl);
    return g;
  };

  let haloMat = null;
  let fuseTip = null;

  if (spec.kind === 'mystery') {
    // Glossy Iridescent Rainbow "?" Mystery Capsule!
    const capMat = new THREE.MeshPhysicalMaterial({
      map: textures.mysteryCapsule, roughness: 0.14, metalness: 0.08, clearcoat: 1.0,
    });
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(spec.radius, 20, 16), capMat);
    body.add(sphere);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(spec.radius * 1.18, 0.045, 8, 28),
      new THREE.MeshBasicMaterial({ color: '#fff288' })
    );
    ring.rotation.x = 0.55;
    body.add(ring);

    haloMat = new THREE.MeshBasicMaterial({
      map: textures.glow, color: '#ff90d4', transparent: true, opacity: 0.52,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3), haloMat);
    body.add(halo);
  } else if (spec.kind === 'bomb') {
    // Glossy Mischievous Cartoon Party Bomb with Angry Glowing Eyes & Fuse!
    const bombMat = new THREE.MeshPhysicalMaterial({
      color: '#26233c', emissive: '#381224', emissiveIntensity: 0.35,
      roughness: 0.22, metalness: 0.45, clearcoat: 0.9,
    });
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(spec.radius, 18, 14), bombMat);
    body.add(sphere);

    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.22, 0.20, 12),
      new THREE.MeshStandardMaterial({ color: '#d8a43c', metalness: 0.85, roughness: 0.25 })
    );
    collar.position.y = spec.radius * 0.96;
    body.add(collar);

    const fuseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, spec.radius + 0.05, 0),
      new THREE.Vector3(0.14, spec.radius + 0.32, 0.06),
      new THREE.Vector3(0.28, spec.radius + 0.44, 0.10),
    ]);
    const fuse = new THREE.Mesh(
      new THREE.TubeGeometry(fuseCurve, 8, 0.042, 6, false),
      new THREE.MeshStandardMaterial({ color: '#d8bc90', roughness: 0.8 })
    );
    body.add(fuse);

    fuseTip = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.13, 0),
      new THREE.MeshBasicMaterial({ color: '#ffe44c' })
    );
    fuseTip.position.set(0.28, spec.radius + 0.46, 0.10);
    body.add(fuseTip);

    // Angry glowing yellow eyes!
    const angryEyeMat = new THREE.MeshBasicMaterial({ color: '#ffea54' });
    [-0.20, 0.20].forEach((ex) => {
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.088, 8, 8), angryEyeMat);
      e.position.set(ex, 0.06, spec.radius * 0.88);
      body.add(e);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.06), new THREE.MeshBasicMaterial({ color: '#ff3648' }));
      brow.position.set(ex, 0.16, spec.radius * 0.92);
      brow.rotation.z = ex < 0 ? -0.38 : 0.38;
      body.add(brow);
    });
  } else {
    // Adorable Chubby Plush Toy Animals (Shiba, Cat, Bunny, Berry Bear, Giant Golden Crown Bear!)
    const isGold = spec.kind === 'goldbear';
    const mainMat = new THREE.MeshPhysicalMaterial({
      color: spec.color,
      emissive: isGold ? '#ff9810' : '#000000',
      emissiveIntensity: isGold ? 0.32 : 0,
      roughness: isGold ? 0.16 : 0.48,
      metalness: isGold ? 0.82 : 0.02,
      clearcoat: isGold ? 1.0 : 0.35,
    });
    const creamMat = new THREE.MeshStandardMaterial({ color: spec.accent, roughness: 0.52 });

    const r = spec.radius;
    const head = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 16), mainMat);
    head.scale.set(1.06, 0.96, 0.98);
    body.add(head);

    // Cute cream muzzle / belly patch
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(r * 0.44, 12, 10), creamMat);
    muzzle.scale.set(1.15, 0.82, 0.65);
    muzzle.position.set(0, -r * 0.14, r * 0.78);
    body.add(muzzle);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(r * 0.13, 8, 8), eyePupil);
    nose.position.set(0, -r * 0.04, r * 1.04);
    body.add(nose);

    // Species-Specific Sculpted Ears!
    if (spec.kind === 'shiba' || spec.kind === 'cat') {
      const earGeo = new THREE.ConeGeometry(r * 0.34, r * 0.56, 8);
      const innerGeo = new THREE.ConeGeometry(r * 0.20, r * 0.34, 8);
      [-1, 1].forEach((s) => {
        const ear = new THREE.Mesh(earGeo, mainMat);
        ear.position.set(s * r * 0.56, r * 0.78, 0.05);
        ear.rotation.z = s * -0.36;
        body.add(ear);
        const inn = new THREE.Mesh(innerGeo, spec.kind === 'cat' ? cheekMat : creamMat);
        inn.position.set(s * r * 0.56, r * 0.74, 0.14);
        inn.rotation.z = s * -0.36;
        body.add(inn);
      });
    } else if (spec.kind === 'bunny') {
      // Long Adorable Floppy Bunny Ears!
      const earGeo = new THREE.CapsuleGeometry(r * 0.18, r * 0.68, 6, 10);
      [-1, 1].forEach((s) => {
        const ear = new THREE.Mesh(earGeo, mainMat);
        ear.position.set(s * r * 0.42, r * 1.06, 0.02);
        ear.rotation.z = s * -0.24;
        body.add(ear);
      });
    } else {
      // Round Teddy Bear Ears!
      const earGeo = new THREE.SphereGeometry(r * 0.30, 12, 10);
      [-1, 1].forEach((s) => {
        const ear = new THREE.Mesh(earGeo, mainMat);
        ear.position.set(s * r * 0.64, r * 0.72, 0.02);
        body.add(ear);
      });
    }

    // Glossy Sparkling Eyes & Rosy Cheeks!
    const eL = makeEye(r * 0.14);
    const eR = makeEye(r * 0.14);
    eL.position.set(-r * 0.34, r * 0.16, r * 0.86);
    eR.position.set( r * 0.34, r * 0.16, r * 0.86);
    body.add(eL, eR);

    [-r * 0.48, r * 0.48].forEach((cx) => {
      const ch = new THREE.Mesh(new THREE.SphereGeometry(r * 0.11, 8, 8), cheekMat);
      ch.scale.set(1.2, 0.7, 0.5);
      ch.position.set(cx, -r * 0.04, r * 0.84);
      body.add(ch);
    });

    // Giant Golden Crown Bear wears a Jeweled Mini-Crown + Golden Halo!
    if (isGold) {
      const crown = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.24, 0.24, 6),
        new THREE.MeshBasicMaterial({ color: '#fff282' })
      );
      crown.position.set(0, r + 0.14, 0);
      body.add(crown);
      const gem = new THREE.Mesh(new THREE.SphereGeometry(0.10, 8, 8), new THREE.MeshBasicMaterial({ color: '#ff3468' }));
      gem.position.set(0, r + 0.26, 0.18);
      body.add(gem);

      haloMat = new THREE.MeshBasicMaterial({
        map: textures.glow, color: '#ffe062', transparent: true, opacity: 0.65,
        blending: THREE.AdditiveBlending, depthWrite: false,
      });
      const halo = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.8), haloMat);
      body.add(halo);
    }
  }

  return { root, body, haloMat, fuseTip };
}

// Build Articulated 3-Prong Glossy Metal Arcade Claw with Swinging Pendulum & Laser Drop Ring!
function buildArticulatedClaw(colorHex, accentHex, glowTex) {
  const gantry = new THREE.Group(); // Tracks (x, z) on ceiling rails!
  const ceilingY = 6.9;

  const metalMat = new THREE.MeshPhysicalMaterial({
    color: colorHex, roughness: 0.18, metalness: 0.85, clearcoat: 0.9,
  });
  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: '#f2f8ff', roughness: 0.12, metalness: 0.95, clearcoat: 1.0,
  });
  const glowRingMat = new THREE.MeshBasicMaterial({ color: accentHex });

  // Ceiling Carriage Box
  const carriage = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.34, 0.76), metalMat);
  carriage.position.y = ceilingY;
  gantry.add(carriage);

  // Stretching Chrome Cable Rod
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.0, 8), chromeMat);
  gantry.add(cable);

  // Claw Head Pivot (descends vertically + swings like a real pendulum!)
  const headGroup = new THREE.Group();
  headGroup.position.y = ceilingY - 1.2;
  gantry.add(headGroup);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.46, 16), metalMat);
  headGroup.add(hub);

  const statusRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.055, 8, 24), glowRingMat);
  statusRing.rotation.x = Math.PI / 2;
  statusRing.position.y = -0.14;
  headGroup.add(statusRing);

  // 3 Articulated Hinged Curved Metal Prongs!
  const prongs = [];
  for (let i = 0; i < 3; i++) {
    const armHolder = new THREE.Group();
    armHolder.rotation.y = (i / 3) * Math.PI * 2;
    armHolder.position.y = -0.22;

    const hinge = new THREE.Group();
    armHolder.add(hinge);

    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.62, 0.13), chromeMat);
    upper.position.set(0.24, -0.28, 0);
    upper.rotation.z = 0.44;
    hinge.add(upper);

    const lower = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.60, 0.12), chromeMat);
    lower.position.set(0.28, -0.74, 0);
    lower.rotation.z = -0.42;
    hinge.add(lower);

    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), metalMat);
    tip.position.set(0.16, -0.98, 0);
    hinge.add(tip);

    headGroup.add(armHolder);
    prongs.push(hinge);
  }

  // Super Magnet Spinning Aura Ring (hidden unless Magnet Fever is active!)
  const magnetAura = new THREE.Mesh(
    new THREE.TorusGeometry(1.15, 0.065, 8, 28),
    new THREE.MeshBasicMaterial({ color: '#ffea54', transparent: true, opacity: 0.9 })
  );
  magnetAura.rotation.x = Math.PI / 2;
  magnetAura.position.y = -0.75;
  magnetAura.visible = false;
  headGroup.add(magnetAura);

  // 3D Vertical Drop Sightline + Glowing Target Ring projected onto the toy pit floor!
  const dropBeamMat = new THREE.MeshBasicMaterial({
    color: colorHex, transparent: true, opacity: 0.24, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const dropBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.18, 6.0, 10), dropBeamMat);
  dropBeam.position.y = 3.0;
  gantry.add(dropBeam);

  const targetRingMat = new THREE.MeshBasicMaterial({
    color: colorHex, transparent: true, opacity: 0.85, side: THREE.DoubleSide,
  });
  const targetRing = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.78, 28), targetRingMat);
  targetRing.rotation.x = -Math.PI / 2;
  targetRing.position.y = 0.06;
  gantry.add(targetRing);

  const glowSpot = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 2.2),
    new THREE.MeshBasicMaterial({
      map: glowTex, color: colorHex, transparent: true, opacity: 0.35,
      blending: THREE.AdditiveBlending, depthWrite: false,
    })
  );
  glowSpot.rotation.x = -Math.PI / 2;
  glowSpot.position.y = 0.05;
  gantry.add(glowSpot);

  return {
    gantry,
    carriage,
    cable,
    headGroup,
    prongs,
    magnetAura,
    dropBeam,
    targetRing,
    targetRingMat,
    ceilingY,
  };
}

export class ClawCabinetScene {
  constructor(renderer, textures) {
    this.renderer = renderer;
    this.textures = textures;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#ffdfd2');
    this.scene.fog = new THREE.Fog('#ffdfd2', 24, 52);
    this.scene.environment = textures.envMap;

    // 9:16 Portrait Boutique Claw Cabinet Framing (clear depth view of entire toy pit + overhead rails + chutes!)
    this.baseFov = 46;
    this.camera = new THREE.PerspectiveCamera(this.baseFov, 390 / 844, 0.1, 80);
    this.baseCamPos = new THREE.Vector3(0, 7.2, 13.8);
    this.baseLookAt = new THREE.Vector3(0, 2.55, 0.0);
    this.camera.position.copy(this.baseCamPos);
    this.camera.lookAt(this.baseLookAt);

    this.aimPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.65);
    this.raycaster = new THREE.Raycaster();

    this.shakeTime = 0;
    this.shakeAmp = 0;
    this.fovPunch = 0;

    // Entities
    this.marqueeBulbs = [];
    this.chuteGlows = [];
    this.claws = [];

    // Additive Sparkles & 180-piece 3D Tumbling Confetti!
    this.maxSparks = 520;
    this.sparks = [];
    this.sparkCursor = 0;
    this.maxConfetti = 180;
    this.confetti = [];
    this.confettiCursor = 0;
    this._dummy = new THREE.Object3D();

    this._initLighting();
    this._buildArcadeCabinet();
    this._buildClaws();
    this._buildTrophy();
    this._buildParticlesAndConfetti();
  }

  _initLighting() {
    const hemi = new THREE.HemisphereLight('#fffdf6', '#ffbfa8', 0.90);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight('#fff8e6', 1.18);
    key.position.set(5, 14, 9);
    this.scene.add(key);

    const fill = new THREE.DirectionalLight('#9ce6ff', 0.55);
    fill.position.set(-8, 7, 4);
    this.scene.add(fill);
  }

  _buildArcadeCabinet() {
    const pitW = 8.4;
    const pitD = 6.2;

    // 1. Pastel Checkered Toy-Pit Velvet Floor
    const floorMat = new THREE.MeshStandardMaterial({ map: this.textures.pitFloor, roughness: 0.72 });
    const floor = new THREE.Mesh(new THREE.BoxGeometry(pitW, 0.4, pitD), floorMat);
    floor.position.set(0, -0.2, 0);
    this.scene.add(floor);

    // 2. Cheerful Candy-Striped Back Wall & Glossy Coral-Cream Arcade Pillars!
    const backWall = new THREE.Mesh(
      new THREE.PlaneGeometry(pitW + 0.8, 8.2),
      new THREE.MeshStandardMaterial({ map: this.textures.arcadeWall, roughness: 0.65 })
    );
    backWall.position.set(0, 3.8, -pitD * 0.5 - 0.15);
    this.scene.add(backWall);

    const coralMat = new THREE.MeshPhysicalMaterial({ color: '#ff5e78', roughness: 0.25, clearcoat: 0.85 });
    const creamMat = new THREE.MeshPhysicalMaterial({ color: '#fff8ee', roughness: 0.30, clearcoat: 0.70 });
    const goldMat = new THREE.MeshPhysicalMaterial({ color: '#ffca44', roughness: 0.22, metalness: 0.88, clearcoat: 0.75 });

    // 4 Corner Arcade Pillars
    [
      [-pitW * 0.5 - 0.22, -pitD * 0.5 - 0.15],
      [ pitW * 0.5 + 0.22, -pitD * 0.5 - 0.15],
      [-pitW * 0.5 - 0.22,  pitD * 0.5 + 0.15],
      [ pitW * 0.5 + 0.22,  pitD * 0.5 + 0.15],
    ].forEach(([px, pz]) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.46, 8.2, 0.46), coralMat);
      col.position.set(px, 3.8, pz);
      this.scene.add(col);
    });

    // Front Lower Cabinet Skirt & Glossy Apron
    const frontBase = new THREE.Mesh(new THREE.BoxGeometry(pitW + 0.9, 2.2, 0.6), coralMat);
    frontBase.position.set(0, -1.1, pitD * 0.5 + 0.18);
    this.scene.add(frontBase);
    const frontRim = new THREE.Mesh(new THREE.BoxGeometry(pitW + 0.95, 0.24, 0.72), creamMat);
    frontRim.position.set(0, 0.08, pitD * 0.5 + 0.18);
    this.scene.add(frontRim);

    // Overhead Champagne-Gold Gantry Rails & Canopy Frame!
    const topCanopy = new THREE.Mesh(new THREE.BoxGeometry(pitW + 1.0, 0.65, pitD + 0.8), coralMat);
    topCanopy.position.set(0, 7.75, 0);
    this.scene.add(topCanopy);

    [-pitD * 0.42, pitD * 0.42].forEach((rz) => {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, pitW, 10), goldMat);
      rail.rotation.z = Math.PI / 2;
      rail.position.set(0, 7.05, rz);
      this.scene.add(rail);
    });

    // Subtle Glass Side Walls for genuine arcade depth!
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: '#e8f8ff', transparent: true, opacity: 0.16, roughness: 0.05, clearcoat: 1.0, depthWrite: false,
    });
    [-pitW * 0.5, pitW * 0.5].forEach((gx) => {
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(pitD, 7.4), glassMat);
      pane.rotation.y = Math.PI / 2;
      pane.position.set(gx, 3.6, 0);
      this.scene.add(pane);
    });

    // 20 Chasing Warm Carnival Marquee Bulbs along the Front Top Canopy & Pillars!
    const bulbGeo = new THREE.SphereGeometry(0.11, 8, 8);
    for (let i = 0; i < 10; i++) {
      const bx = THREE.MathUtils.lerp(-pitW * 0.46, pitW * 0.46, i / 9);
      const bm = new THREE.MeshBasicMaterial({ color: '#fff4a8' });
      const b = new THREE.Mesh(bulbGeo, bm);
      b.position.set(bx, 7.52, pitD * 0.5 + 0.42);
      this.scene.add(b);
      this.marqueeBulbs.push(bm);
    }

    // LEFT (P1 GOLD) & RIGHT (P2/AI PINK) ILLUMINATED PRIZE DROP CHUTES!
    [
      { x: -3.25, z: 2.05, col: '#ffbe26' },
      { x:  3.25, z: 2.05, col: '#ff488c' },
    ].forEach((ch) => {
      const box = new THREE.Group();
      box.position.set(ch.x, 0.02, ch.z);

      const frameMat = new THREE.MeshPhysicalMaterial({ color: ch.col, roughness: 0.22, clearcoat: 0.85 });
      const rim = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.72, 1.78), frameMat);
      rim.position.y = 0.34;
      box.add(rim);

      const hole = new THREE.Mesh(
        new THREE.BoxGeometry(1.44, 0.72, 1.44),
        new THREE.MeshBasicMaterial({ color: '#1c1434' })
      );
      hole.position.y = 0.36;
      box.add(hole);

      const glowMat = new THREE.MeshBasicMaterial({
        map: this.textures.glow, color: ch.col, transparent: true, opacity: 0.65,
        blending: THREE.AdditiveBlending, depthWrite: false,
      });
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), glowMat);
      glow.rotation.x = -Math.PI / 2;
      glow.position.y = 0.78;
      box.add(glow);

      this.scene.add(box);
      this.chuteGlows.push({ mat: glowMat, flash: 0 });
    });
  }

  _buildClaws() {
    // Claw 0 = P1 Sunny Gold | Claw 1 = P2 / AI Hot Pink!
    const c0 = buildArticulatedClaw('#ffbe26', '#fff59c', this.textures.glow);
    const c1 = buildArticulatedClaw('#ff488c', '#ffc8df', this.textures.glow);
    this.scene.add(c0.gantry, c1.gantry);
    this.claws.push(c0, c1);
  }

  _buildTrophy() {
    this.trophyGroup = new THREE.Group();
    this.trophyGroup.position.set(0, 2.4, 0.4);
    this.trophyGroup.visible = false;

    const goldMat = new THREE.MeshPhysicalMaterial({
      color: '#ffd83c', emissive: '#ff9614', emissiveIntensity: 0.42,
      roughness: 0.14, metalness: 0.94, clearcoat: 1.0,
    });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.82, 0.45, 16), new THREE.MeshStandardMaterial({ color: '#382048', roughness: 0.35 }));
    base.position.y = -0.95;
    this.trophyGroup.add(base);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.75, 14), goldMat);
    stem.position.y = -0.35;
    this.trophyGroup.add(stem);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.40, 1.15, 20), goldMat);
    cup.position.y = 0.55;
    this.trophyGroup.add(cup);
    [-0.95, 0.95].forEach((hx) => {
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.08, 8, 16), goldMat);
      handle.position.set(hx, 0.60, 0);
      this.trophyGroup.add(handle);
    });
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshBasicMaterial({ color: '#fff8b4' }));
    star.position.y = 1.48;
    this.trophyGroup.add(star);

    this.scene.add(this.trophyGroup);
  }

  createToyVisual(spec) {
    const v = buildToyVisual(spec, this.textures);
    this.scene.add(v.root);
    return v;
  }

  removeToyVisual(v) {
    this.scene.remove(v.root);
  }

  flashChute(clawIdx) {
    if (this.chuteGlows[clawIdx]) {
      this.chuteGlows[clawIdx].flash = 1.0;
    }
  }

  clearEffects() {
    for (let i = 0; i < this.maxSparks; i++) {
      this.sparks[i].active = false;
      this.sPos[i * 3 + 1] = -999;
    }
    this.sparkPoints.geometry.attributes.position.needsUpdate = true;
    for (let i = 0; i < this.maxConfetti; i++) {
      this.confetti[i].active = false;
      this._dummy.position.set(0, -999, 0);
      this._dummy.scale.setScalar(0.001);
      this._dummy.updateMatrix();
      this.confettiMesh.setMatrixAt(i, this._dummy.matrix);
    }
    this.confettiMesh.instanceMatrix.needsUpdate = true;
  }

  _buildParticlesAndConfetti() {
    this.sPos = new Float32Array(this.maxSparks * 3);
    this.sCol = new Float32Array(this.maxSparks * 3);
    for (let i = 0; i < this.maxSparks; i++) {
      this.sPos[i * 3 + 1] = -999;
      this.sparks.push({ active: false, x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, grav: 8, life: 0, maxLife: 0.6, r: 1, g: 1, b: 1 });
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(this.sPos, 3));
    sGeo.setAttribute('color', new THREE.BufferAttribute(this.sCol, 3));
    const sMat = new THREE.PointsMaterial({
      map: this.textures.spark, size: 0.62, vertexColors: true,
      transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending, depthWrite: false,
    });
    this.sparkPoints = new THREE.Points(sGeo, sMat);
    this.sparkPoints.frustumCulled = false;
    this.sparkPoints.renderOrder = 30;
    this.scene.add(this.sparkPoints);

    const cGeo = new THREE.PlaneGeometry(0.24, 0.12);
    const cMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    this.confettiMesh = new THREE.InstancedMesh(cGeo, cMat, this.maxConfetti);
    this.confettiMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.confettiMesh.frustumCulled = false;
    this.confettiMesh.renderOrder = 29;

    const cols = ['#ffe44c', '#ff5492', '#34d8ff', '#44f0a2', '#ffffff', '#ff9438'];
    const c = new THREE.Color();
    for (let i = 0; i < this.maxConfetti; i++) {
      c.set(cols[i % cols.length]);
      this.confettiMesh.setColorAt(i, c);
      this._dummy.position.set(0, -999, 0);
      this._dummy.scale.setScalar(0.001);
      this._dummy.updateMatrix();
      this.confettiMesh.setMatrixAt(i, this._dummy.matrix);
      this.confetti.push({
        active: false, x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0,
        rx: 0, ry: 0, rz: 0, vrx: 0, vry: 0, vrz: 0, life: 0, maxLife: 2.4, wobble: Math.random() * 6.28,
      });
    }
    this.confettiMesh.instanceMatrix.needsUpdate = true;
    if (this.confettiMesh.instanceColor) this.confettiMesh.instanceColor.needsUpdate = true;
    this.scene.add(this.confettiMesh);
  }

  spawnSparkBurst(x, y, z, hex = '#ffe868', count = 22, spd = 5.2) {
    const c = new THREE.Color(hex);
    for (let i = 0; i < count; i++) {
      const sp = this.sparks[this.sparkCursor];
      this.sparkCursor = (this.sparkCursor + 1) % this.maxSparks;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      const s = spd * (0.35 + Math.random() * 0.8);
      sp.active = true;
      sp.x = x; sp.y = y; sp.z = z;
      sp.vx = Math.sin(ph) * Math.cos(th) * s;
      sp.vy = Math.cos(ph) * s + 1.8;
      sp.vz = Math.sin(ph) * Math.sin(th) * s;
      sp.r = i % 3 === 0 ? 1 : c.r;
      sp.g = i % 3 === 0 ? 1 : c.g;
      sp.b = i % 3 === 0 ? 1 : c.b;
      sp.life = 0;
      sp.maxLife = 0.45 + Math.random() * 0.35;
      sp.grav = 7.5;
    }
  }

  spawnConfettiBurst(x, y, z, count = 30, spread = 5.0) {
    for (let i = 0; i < count; i++) {
      const cf = this.confetti[this.confettiCursor];
      this.confettiCursor = (this.confettiCursor + 1) % this.maxConfetti;
      const a = Math.random() * Math.PI * 2;
      const spd = spread * (0.35 + Math.random() * 0.8);
      cf.active = true;
      cf.x = x + (Math.random() - 0.5) * 0.4;
      cf.y = y + (Math.random() - 0.5) * 0.4;
      cf.z = z + (Math.random() - 0.5) * 0.4;
      cf.vx = Math.cos(a) * spd;
      cf.vy = 3.2 + Math.random() * 4.2;
      cf.vz = Math.sin(a) * spd;
      cf.rx = Math.random() * 6.28; cf.ry = Math.random() * 6.28; cf.rz = Math.random() * 6.28;
      cf.vrx = (Math.random() - 0.5) * 14; cf.vry = (Math.random() - 0.5) * 14; cf.vrz = (Math.random() - 0.5) * 10;
      cf.life = 0; cf.maxLife = 2.2 + Math.random() * 1.4;
    }
  }

  // ---- COORDINATES, PROJECTION & CAMERA ----

  updateCameraAspect(aspect) {
    this.camera.aspect = aspect;
    const scale = THREE.MathUtils.clamp(1.20 - (aspect - 0.46) * 0.78, 0.90, 1.24);
    this.baseCamPos.set(0, 7.2 * scale, 13.8 * scale);
    this.baseLookAt.set(0, 2.55, 0.0);
    this.camera.updateProjectionMatrix();
  }

  screenToPitPoint(nx, ny) {
    const ndc = new THREE.Vector2(nx * 2 - 1, -(ny * 2 - 1));
    this.raycaster.setFromCamera(ndc, this.camera);
    const out = new THREE.Vector3();
    this.raycaster.ray.intersectPlane(this.aimPlane, out);
    out.x = THREE.MathUtils.clamp(out.x, -3.5, 3.5);
    out.z = THREE.MathUtils.clamp(out.z, -2.4, 2.2);
    return out;
  }

  projectToScreen(worldPos) {
    const v = worldPos.clone();
    v.project(this.camera);
    return { nx: v.x * 0.5 + 0.5, ny: -v.y * 0.5 + 0.5 };
  }

  triggerShake(amp = 0.22, dur = 0.22) {
    this.shakeAmp = Math.max(this.shakeAmp, amp);
    this.shakeTime = Math.max(this.shakeTime, dur);
  }

  triggerFovPunch(amount = 2.6) {
    this.fovPunch = Math.max(this.fovPunch, amount);
  }

  update(dt, time, opts = {}) {
    const isFever = !!opts.isFever;
    const isFinish = !!opts.isFinish;

    // 1. Chasing Warm Carnival Marquee Bulbs!
    const bulbCols = isFever ? ['#fff478', '#ff4c7c', '#48dcff'] : ['#fff8b8', '#ffcf58'];
    const chase = Math.floor(time * (isFever || isFinish ? 10 : 4.5));
    for (let i = 0; i < this.marqueeBulbs.length; i++) {
      this.marqueeBulbs[i].color.set(bulbCols[(i + chase) % bulbCols.length]);
    }

    // 2. Chute Glow Pulse
    for (let i = 0; i < this.chuteGlows.length; i++) {
      const g = this.chuteGlows[i];
      g.flash = Math.max(0, g.flash - dt * 2.4);
      g.mat.opacity = 0.42 + Math.sin(time * 4 + i * 2) * 0.14 + g.flash * 0.55;
    }

    // 3. Trophy Spin in Finish State
    this.trophyGroup.visible = isFinish;
    if (isFinish) {
      this.trophyGroup.rotation.y += dt * 2.2;
      this.trophyGroup.position.y = 2.55 + Math.sin(time * 4.2) * 0.22;
    }

    // 4. Additive Sparkle Particles
    let sDirty = false;
    for (let i = 0; i < this.maxSparks; i++) {
      const sp = this.sparks[i];
      if (!sp.active) continue;
      sDirty = true;
      sp.life += dt;
      if (sp.life >= sp.maxLife) {
        sp.active = false;
        this.sPos[i * 3 + 1] = -999;
        continue;
      }
      sp.vy -= sp.grav * dt;
      sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.z += sp.vz * dt;
      const fade = Math.max(0, 1 - sp.life / sp.maxLife);
      const i3 = i * 3;
      this.sPos[i3] = sp.x; this.sPos[i3 + 1] = sp.y; this.sPos[i3 + 2] = sp.z;
      this.sCol[i3] = sp.r * fade; this.sCol[i3 + 1] = sp.g * fade; this.sCol[i3 + 2] = sp.b * fade;
    }
    if (sDirty) {
      this.sparkPoints.geometry.attributes.position.needsUpdate = true;
      this.sparkPoints.geometry.attributes.color.needsUpdate = true;
    }

    // 5. 180-piece Tumbling 3D Confetti
    let cDirty = false;
    for (let i = 0; i < this.maxConfetti; i++) {
      const cf = this.confetti[i];
      if (!cf.active) continue;
      cDirty = true;
      cf.life += dt;
      if (cf.life >= cf.maxLife || cf.y < 0.05) {
        cf.active = false;
        this._dummy.position.set(0, -999, 0);
        this._dummy.scale.setScalar(0.001);
        this._dummy.updateMatrix();
        this.confettiMesh.setMatrixAt(i, this._dummy.matrix);
        continue;
      }
      const d = Math.pow(0.955, dt * 60);
      cf.vx *= d; cf.vy = cf.vy * d - 4.0 * dt; cf.vz *= d;
      cf.x += (cf.vx + Math.sin(time * 5 + cf.wobble) * 0.7) * dt;
      cf.y += cf.vy * dt; cf.z += cf.vz * dt;
      cf.rx += cf.vrx * dt; cf.ry += cf.vry * dt; cf.rz += cf.vrz * dt;
      const fade = cf.life > cf.maxLife * 0.7 ? (1 - (cf.life - cf.maxLife * 0.7) / (cf.maxLife * 0.3)) : 1.0;
      this._dummy.position.set(cf.x, cf.y, cf.z);
      this._dummy.rotation.set(cf.rx, cf.ry, cf.rz);
      this._dummy.scale.setScalar(Math.max(0.01, fade));
      this._dummy.updateMatrix();
      this.confettiMesh.setMatrixAt(i, this._dummy.matrix);
    }
    if (cDirty) this.confettiMesh.instanceMatrix.needsUpdate = true;

    // 6. Dynamic Cinematic Camera (Shake + Subtle Orbit at Finish!)
    this.fovPunch = THREE.MathUtils.lerp(this.fovPunch, 0, Math.min(1, dt * 6));
    const targetFov = this.baseFov + this.fovPunch;
    if (Math.abs(this.camera.fov - targetFov) > 0.04) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, Math.min(1, dt * 8));
      this.camera.updateProjectionMatrix();
    }

    let sx = 0; let sy = 0;
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      const amp = this.shakeAmp * (this.shakeTime / 0.24);
      sx = (Math.random() - 0.5) * amp;
      sy = (Math.random() - 0.5) * amp;
    }

    const goalPos = isFinish
      ? new THREE.Vector3(Math.sin(time * 0.75) * 2.2, 5.2, 11.2)
      : new THREE.Vector3(this.baseCamPos.x + Math.sin(time * 0.45) * 0.22 + sx, this.baseCamPos.y + sy, this.baseCamPos.z);
    const goalLook = isFinish ? new THREE.Vector3(0, 2.7, 0.2) : this.baseLookAt;

    this.camera.position.lerp(goalPos, Math.min(1, dt * 6));
    this.camera.lookAt(goalLook);
  }
}
