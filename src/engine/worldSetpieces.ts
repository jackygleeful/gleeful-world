import * as THREE from 'three';
import { HomeGardenTheme } from '../types/game';
import { PROPERTIES } from '../data/worldData';
import { groundHeightAt } from './terrain';

export interface InteractiveBench {
  id: string;
  label: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
  occupiedByNpcId: string | null;
}

export interface InteractiveGate {
  id: string;
  label: string;
  x: number;
  z: number;
  pivot: THREE.Group;
  isOpen: boolean;
  currentAngle: number;
}

export interface BasketballState {
  courtX: number;
  courtZ: number;
  hoopX: number;
  hoopY: number;
  hoopZ: number;
  ballMesh: THREE.Mesh;
  active: boolean;
  t: number;
  duration: number;
  startX: number;
  startY: number;
  startZ: number;
  scored: boolean;
}

export interface WorldSetpiecesResult {
  group: THREE.Group;
  benches: InteractiveBench[];
  gates: InteractiveGate[];
  playgroundSwingPivot: THREE.Group;
  playgroundCarousel: THREE.Group;
  playgroundX: number;
  playgroundZ: number;
  basketball: BasketballState;
  homeGardenGroups: Map<string, THREE.Group>;
  colliders: Array<{ x: number; z: number; hw: number; hd: number }>;
  nightGlowMaterials: THREE.MeshStandardMaterial[];
}

export function buildWorldSetpieces(): WorldSetpiecesResult {
  const group = new THREE.Group();
  const benches: InteractiveBench[] = [];
  const gates: InteractiveGate[] = [];
  const colliders: Array<{ x: number; z: number; hw: number; hd: number }> = [];
  const nightGlowMaterials: THREE.MeshStandardMaterial[] = [];
  const homeGardenGroups = new Map<string, THREE.Group>();

  const stoneMat = new THREE.MeshStandardMaterial({ color: '#d6d3d1', roughness: 0.78 });
  const warmTimberMat = new THREE.MeshStandardMaterial({ color: '#9a5b32', roughness: 0.75 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.72, roughness: 0.34 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#eab308', metalness: 0.85, roughness: 0.22 });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: '#fef3c7',
    emissive: '#fbbf24',
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });
  nightGlowMaterials.push(lanternMat);

  // 1. GLEEFUL PARK & PLAYGROUND (-18, -16) — interactive swing + spinning carousel + slide
  const pgX = -18;
  const pgZ = -16;
  const pgY = groundHeightAt(pgX, pgZ);
  const pgGroup = new THREE.Group();
  pgGroup.position.set(pgX, pgY, pgZ);

  const pgPad = new THREE.Mesh(
    new THREE.CylinderGeometry(7.2, 7.4, 0.14, 24),
    new THREE.MeshStandardMaterial({ color: '#d4c39f', roughness: 0.92 })
  );
  pgPad.position.y = 0.05;
  pgPad.receiveShadow = true;
  pgGroup.add(pgPad);

  // Swing Set A-frame
  const swingFrame = new THREE.Group();
  swingFrame.position.set(-2.6, 0, -1.6);
  const frameRed = new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.42, metalness: 0.25 });
  const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.6, 8), frameRed);
  topBar.rotation.z = Math.PI / 2;
  topBar.position.y = 2.75;
  topBar.castShadow = true;
  swingFrame.add(topBar);
  for (const sx of [-1.65, 1.65]) {
    for (const sz of [-0.75, 0.75]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.95, 8), frameRed);
      leg.position.set(sx, 1.4, sz * 0.5);
      leg.rotation.x = sz > 0 ? -0.25 : 0.25;
      leg.castShadow = true;
      swingFrame.add(leg);
    }
  }
  const playgroundSwingPivot = new THREE.Group();
  playgroundSwingPivot.position.set(0, 2.75, 0);
  for (const cx of [-0.45, 0.45]) {
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.95, 6), darkMetalMat);
    chain.position.set(cx, -0.98, 0);
    playgroundSwingPivot.add(chain);
  }
  const swingSeat = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.09, 0.42),
    new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.5 })
  );
  swingSeat.position.set(0, -1.96, 0);
  swingSeat.castShadow = true;
  playgroundSwingPivot.add(swingSeat);
  swingFrame.add(playgroundSwingPivot);
  pgGroup.add(swingFrame);

  // Spinning Colorful Carousel
  const playgroundCarousel = new THREE.Group();
  playgroundCarousel.position.set(2.8, 0.2, 1.2);
  const carouselDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(2.1, 2.15, 0.18, 18),
    new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.35 })
  );
  carouselDeck.castShadow = true;
  carouselDeck.receiveShadow = true;
  playgroundCarousel.add(carouselDeck);
  const centerPole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 1.25, 10), brassMat);
  centerPole.position.y = 0.65;
  playgroundCarousel.add(centerPole);
  const topWheel = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.055, 8, 16), frameRed);
  topWheel.rotation.x = Math.PI / 2;
  topWheel.position.y = 1.2;
  playgroundCarousel.add(topWheel);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const rail = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.04, 6, 12, Math.PI), darkMetalMat);
    rail.position.set(Math.cos(a) * 1.45, 0.42, Math.sin(a) * 1.45);
    rail.rotation.y = -a + Math.PI / 2;
    playgroundCarousel.add(rail);
  }
  pgGroup.add(playgroundCarousel);

  // Park Slide
  const slideGroup = new THREE.Group();
  slideGroup.position.set(1.8, 0, -3.1);
  slideGroup.rotation.y = -0.5;
  const slideTower = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.0, 1.1), warmTimberMat);
  slideTower.position.y = 1.0;
  slideTower.castShadow = true;
  const slideChute = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 0.12, 2.9),
    new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.25, metalness: 0.2 })
  );
  slideChute.position.set(0, 1.05, 1.65);
  slideChute.rotation.x = 0.62;
  slideChute.castShadow = true;
  slideGroup.add(slideTower, slideChute);
  pgGroup.add(slideGroup);

  group.add(pgGroup);

  // 2. DOWNTOWN BASKETBALL COURT (18, -18) — playable basketball shooting!
  const courtX = 18;
  const courtZ = -18;
  const courtY = groundHeightAt(courtX, courtZ);
  const courtGroup = new THREE.Group();
  courtGroup.position.set(courtX, courtY, courtZ);

  const courtSlab = new THREE.Mesh(
    new THREE.BoxGeometry(11.5, 0.1, 9.2),
    new THREE.MeshStandardMaterial({ color: '#2b5876', roughness: 0.78 })
  );
  courtSlab.position.y = 0.04;
  courtSlab.receiveShadow = true;
  courtGroup.add(courtSlab);

  const keyPaint = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.115, 3.8),
    new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.75 })
  );
  keyPaint.position.set(0, 0.045, -2.5);
  keyPaint.receiveShadow = true;
  courtGroup.add(keyPaint);

  // Hoop Pole + Glass Backboard + Orange Rim
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 3.9, 10), darkMetalMat);
  pole.position.set(0, 1.95, -4.15);
  pole.castShadow = true;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.95), darkMetalMat);
  arm.position.set(0, 3.45, -3.72);
  const backboard = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 1.15, 0.08),
    new THREE.MeshPhysicalMaterial({ color: '#e2e8f0', transparent: true, opacity: 0.68, roughness: 0.12 })
  );
  backboard.position.set(0, 3.55, -3.26);
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.032, 8, 16),
    new THREE.MeshStandardMaterial({ color: '#f97316', metalness: 0.55, roughness: 0.3 })
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.set(0, 3.16, -2.9);
  const net = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.19, 0.44, 10, 1, true),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', wireframe: true })
  );
  net.position.set(0, 2.94, -2.9);
  courtGroup.add(pole, arm, backboard, rim, net);
  group.add(courtGroup);

  const ballMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 14, 12),
    new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.65 })
  );
  ballMesh.castShadow = true;
  ballMesh.position.set(courtX, courtY + 0.3, courtZ + 1.4);
  group.add(ballMesh);

  const basketball: BasketballState = {
    courtX,
    courtZ,
    hoopX: courtX,
    hoopY: courtY + 3.18,
    hoopZ: courtZ - 2.9,
    ballMesh,
    active: false,
    t: 0,
    duration: 1.05,
    startX: courtX,
    startY: courtY + 1.5,
    startZ: courtZ + 1.4,
    scored: false,
  };

  // 3. SCENIC ARCH BRIDGES (Meadowbrook Valley Bridge & Starlight Enchanted Bridge)
  const addBridge = (x: number, z: number, rotY: number, accentHex: string) => {
    const by = groundHeightAt(x, z);
    const br = new THREE.Group();
    br.position.set(x, by, z);
    br.rotation.y = rotY;

    const deck = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.35, 18), warmTimberMat);
    deck.position.y = 0.22;
    deck.receiveShadow = true;
    deck.castShadow = true;
    br.add(deck);

    const railMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.48, metalness: 0.35 });
    for (const side of [-5.4, 5.4]) {
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 17.6), railMat);
      topRail.position.set(side, 1.35, 0);
      topRail.castShadow = true;
      br.add(topRail);

      const arch = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.22, 8, 20, Math.PI), railMat);
      arch.rotation.y = Math.PI / 2;
      arch.position.set(side, 0.35, 0);
      arch.castShadow = true;
      br.add(arch);

      for (const pz of [-8.2, 0, 8.2]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.2, 0.42), stoneMat);
        post.position.set(side, 1.1, pz);
        post.castShadow = true;
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), lanternMat);
        globe.position.set(side, 2.38, pz);
        br.add(post, globe);
      }
    }
    group.add(br);
  };

  addBridge(-76, 0, Math.PI / 2, '#15803d'); // Meadowbrook Arch Bridge
  addBridge(84, 0, Math.PI / 2, '#7c3aed'); // Starlight Footbridge

  // 4. SNOWPINE ALPINE TUNNEL (0, -94) — vaulted illuminated mountain pass tunnel
  const tunX = 0;
  const tunZ = -94;
  const tunY = groundHeightAt(tunX, tunZ);
  const tunnel = new THREE.Group();
  tunnel.position.set(tunX, tunY, tunZ);

  const rockMat = new THREE.MeshStandardMaterial({ color: '#57534e', roughness: 0.92 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.72 });
  const tunLen = 22;

  for (const side of [-6.6, 6.6]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(2.6, 7.2, tunLen), rockMat);
    wall.position.set(side, 3.5, 0);
    wall.castShadow = true;
    wall.receiveShadow = true;
    tunnel.add(wall);
    colliders.push({ x: tunX + side, z: tunZ, hw: 1.5, hd: tunLen / 2 });
  }
  // Vaulted roof & snowy cap
  const vault = new THREE.Mesh(new THREE.BoxGeometry(16.2, 2.4, tunLen + 1.2), rockMat);
  vault.position.set(0, 7.8, 0);
  vault.castShadow = true;
  tunnel.add(vault);
  const snowCap = new THREE.Mesh(
    new THREE.BoxGeometry(15.2, 0.7, tunLen),
    new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.65 })
  );
  snowCap.position.set(0, 9.25, 0);
  tunnel.add(snowCap);

  // Portal trim & warm ceiling lights inside tunnel
  for (const pz of [-tunLen / 2, tunLen / 2]) {
    const portal = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.9, 1.1), concreteMat);
    portal.position.set(0, 6.85, pz);
    tunnel.add(portal);
  }
  for (let lz = -8; lz <= 8; lz += 4) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.16, 0.45), lanternMat);
    strip.position.set(0, 6.52, lz);
    tunnel.add(strip);
  }
  group.add(tunnel);

  // 5. THREE PANORAMIC SCENIC VIEWPOINT DECKS WITH BRASS TELESCOPES
  const viewpoints: Array<{ id: string; label: string; x: number; z: number; rotY: number }> = [
    { id: 'vp_valley', label: 'Sunpetal Hill Overlook', x: -144, z: -24, rotY: Math.PI * 0.4 },
    { id: 'vp_lighthouse', label: 'Azure Bay Lighthouse Overlook', x: -48, z: 120, rotY: Math.PI },
    { id: 'vp_summit', label: 'Eagle Peak Scenic Viewpoint', x: -20, z: -136, rotY: -Math.PI * 0.65 },
  ];
  for (const vp of viewpoints) {
    const vy = groundHeightAt(vp.x, vp.z);
    const deckGroup = new THREE.Group();
    deckGroup.position.set(vp.x, vy, vp.z);
    deckGroup.rotation.y = vp.rotY;

    const platform = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.36, 4.6), warmTimberMat);
    platform.position.y = 0.18;
    platform.receiveShadow = true;
    platform.castShadow = true;
    deckGroup.add(platform);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.12, 0.14), darkMetalMat);
    rail.position.set(0, 1.18, 2.15);
    deckGroup.add(rail);
    for (const rx of [-2.8, 0, 2.8]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.05, 8), darkMetalMat);
      p.position.set(rx, 0.68, 2.15);
      deckGroup.add(p);
    }

    // Scenic brass telescope
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 1.32, 8), darkMetalMat);
    stand.position.set(1.4, 0.82, 1.55);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.68, 10), brassMat);
    tube.rotation.x = Math.PI / 2 - 0.12;
    tube.position.set(1.4, 1.52, 1.68);
    deckGroup.add(stand, tube);
    group.add(deckGroup);
  }

  // 6. PALM COVE BEACH CABANAS (26, 126)
  const cabanaX = 26;
  const cabanaZ = 126;
  const cabY = groundHeightAt(cabanaX, cabanaZ);
  const cabanaGroup = new THREE.Group();
  cabanaGroup.position.set(cabanaX, cabY, cabanaZ);
  for (let i = 0; i < 2; i++) {
    const cx = i * 6.5 - 3.2;
    const cab = new THREE.Group();
    cab.position.set(cx, 0, 0);
    for (const px of [-1.8, 1.8]) {
      for (const pz of [-1.4, 1.4]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.6, 8), warmTimberMat);
        post.position.set(px, 1.3, pz);
        cab.add(post);
      }
    }
    const canopy = new THREE.Mesh(
      new THREE.ConeGeometry(2.65, 0.9, 4),
      new THREE.MeshStandardMaterial({ color: i === 0 ? '#0ea5e9' : '#f97316', roughness: 0.6 })
    );
    canopy.rotation.y = Math.PI / 4;
    canopy.position.y = 2.95;
    canopy.castShadow = true;
    const lounger = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.28, 2.0),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.7 })
    );
    lounger.position.set(0, 0.24, 0);
    cab.add(canopy, lounger);
    cabanaGroup.add(cab);

    benches.push({
      id: `bench_cabana_${i}`,
      label: 'Relax on Beach Lounger',
      x: cabanaX + cx,
      y: cabY + 0.1,
      z: cabanaZ,
      rotY: 0,
      occupiedByNpcId: null,
    });
  }
  group.add(cabanaGroup);

  // 7. HIDDEN CRYSTAL CANOPY GAZEBO (146, 14) & MOONSTONE ARCHWAY (118, -112)
  const gazY = groundHeightAt(146, 14);
  const gazebo = new THREE.Group();
  gazebo.position.set(146, gazY, 14);
  const gazFloor = new THREE.Mesh(
    new THREE.CylinderGeometry(4.2, 4.5, 0.35, 8),
    new THREE.MeshStandardMaterial({ color: '#ede9fe', roughness: 0.45 })
  );
  gazFloor.position.y = 0.18;
  gazebo.add(gazFloor);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.6, 8), stoneMat);
    col.position.set(Math.cos(a) * 3.5, 2.0, Math.sin(a) * 3.5);
    col.castShadow = true;
    gazebo.add(col);
  }
  const gazDome = new THREE.Mesh(
    new THREE.ConeGeometry(4.4, 2.2, 8),
    new THREE.MeshStandardMaterial({ color: '#7c3aed', roughness: 0.35, metalness: 0.25 })
  );
  gazDome.position.y = 4.9;
  gazDome.castShadow = true;
  const crystalOrb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.55, 0),
    new THREE.MeshStandardMaterial({ color: '#e879f9', emissive: '#c084fc', emissiveIntensity: 1.25 })
  );
  crystalOrb.position.y = 2.6;
  gazebo.add(gazDome, crystalOrb);
  group.add(gazebo);

  // Moonstone Twilight Archway
  const archY = groundHeightAt(118, -112);
  const archway = new THREE.Group();
  archway.position.set(118, archY, -112);
  archway.rotation.y = Math.PI * 0.25;
  const runeMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.85 });
  for (const sx of [-3.1, 3.1]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(1.1, 5.2, 1.1), runeMat);
    p.position.set(sx, 2.6, 0);
    p.castShadow = true;
    archway.add(p);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(7.8, 1.0, 1.3), runeMat);
  lintel.position.set(0, 5.4, 0);
  const moonstone = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.45, 0),
    new THREE.MeshStandardMaterial({ color: '#818cf8', emissive: '#6366f1', emissiveIntensity: 1.4 })
  );
  moonstone.position.set(0, 5.4, 0.72);
  archway.add(lintel, moonstone);
  group.add(archway);

  // 8. REGISTER INTERACTIVE PARK & HARBOR BENCHES
  const benchDefs: Array<{ id: string; label: string; x: number; z: number; rotY: number }> = [
    { id: 'bench_plaza_1', label: 'Sit on Plaza Bench', x: -10, z: 6, rotY: Math.PI / 2 },
    { id: 'bench_plaza_2', label: 'Sit on Plaza Bench', x: 10, z: -6, rotY: -Math.PI / 2 },
    { id: 'bench_plaza_3', label: 'Sit by Gleeful Fountain', x: 6, z: 12, rotY: Math.PI },
    { id: 'bench_plaza_4', label: 'Sit on North Park Bench', x: -6, z: -12, rotY: 0 },
    { id: 'bench_coast_1', label: 'Sit on Harbor Promenade', x: 14, z: 114, rotY: Math.PI },
    { id: 'bench_coast_2', label: 'Sit on Coastal Bench', x: -14, z: 114, rotY: Math.PI },
  ];
  for (const b of benchDefs) {
    benches.push({
      ...b,
      y: groundHeightAt(b.x, b.z),
      occupiedByNpcId: null,
    });
  }

  // 9. INTERACTIVE SWINGING GATES AT PARK & ESTATE ENTRANCES
  const gateDefs: Array<{ id: string; label: string; x: number; z: number; rotY: number }> = [
    { id: 'gate_park', label: 'Gleeful Park Gate', x: -14, z: -10.5, rotY: 0 },
    { id: 'gate_estate', label: 'Grand Estate Garden Gate', x: 38.5, z: -43.5, rotY: -0.4 },
    { id: 'gate_cottage', label: 'Meadowbrook Garden Gate', x: -96.5, z: -24.5, rotY: Math.PI * 0.25 },
  ];
  for (const gd of gateDefs) {
    const gy = groundHeightAt(gd.x, gd.z);
    const gateFrame = new THREE.Group();
    gateFrame.position.set(gd.x, gy, gd.z);
    gateFrame.rotation.y = gd.rotY;

    const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.55, 0.28), stoneMat);
    leftPost.position.set(-1.3, 0.78, 0);
    const rightPost = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.55, 0.28), stoneMat);
    rightPost.position.set(1.3, 0.78, 0);
    gateFrame.add(leftPost, rightPost);

    const pivot = new THREE.Group();
    pivot.position.set(-1.15, 0, 0);
    const doorBarTop = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.1, 0.08), darkMetalMat);
    doorBarTop.position.set(1.12, 1.18, 0);
    const doorBarBot = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.1, 0.08), darkMetalMat);
    doorBarBot.position.set(1.12, 0.28, 0);
    pivot.add(doorBarTop, doorBarBot);
    for (let s = 0; s < 6; s++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.05, 0.06), warmTimberMat);
      slat.position.set(0.2 + s * 0.37, 0.72, 0);
      pivot.add(slat);
    }
    gateFrame.add(pivot);
    group.add(gateFrame);

    gates.push({
      id: gd.id,
      label: gd.label,
      x: gd.x,
      z: gd.z,
      pivot,
      isOpen: false,
      currentAngle: 0,
    });
  }

  // 10. CREATE DYNAMIC OUTDOOR GARDEN CONTAINERS FOR EACH OF THE 5 HOMES
  for (const prop of PROPERTIES) {
    const gContainer = new THREE.Group();
    gContainer.position.set(prop.x, groundHeightAt(prop.x, prop.z), prop.z);
    gContainer.rotation.y = prop.rotY;
    group.add(gContainer);
    homeGardenGroups.set(prop.id, gContainer);
  }

  return {
    group,
    benches,
    gates,
    playgroundSwingPivot,
    playgroundCarousel,
    playgroundX: pgX,
    playgroundZ: pgZ,
    basketball,
    homeGardenGroups,
    colliders,
    nightGlowMaterials,
  };
}

export function rebuildHomeGardenVisuals(container: THREE.Group, theme: HomeGardenTheme) {
  while (container.children.length > 0) {
    container.remove(container.children[0]);
  }
  if (theme === 'none') return;

  const planterMat = new THREE.MeshStandardMaterial({ color: '#d6d3d1', roughness: 0.78 });
  const soilMat = new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.95 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.7 });

  const spots: Array<[number, number]> = [
    [-4.8, 6.2],
    [4.8, 6.2],
    [-6.2, 2.5],
    [6.2, 2.5],
  ];

  if (theme === 'flowers') {
    const petalColors = ['#f43f5e', '#facc15', '#a855f7', '#38bdf8'];
    spots.forEach(([sx, sz], idx) => {
      const box = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.45, 0.95), planterMat);
      box.position.set(sx, 0.22, sz);
      const soil = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.78), soilMat);
      soil.position.set(sx, 0.45, sz);
      container.add(box, soil);
      for (let f = -1; f <= 1; f++) {
        const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), leafMat);
        bush.position.set(sx + f * 0.55, 0.65, sz);
        const bloom = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 8, 6),
          new THREE.MeshStandardMaterial({ color: petalColors[(idx + f + 4) % petalColors.length], roughness: 0.5 })
        );
        bloom.position.set(sx + f * 0.55, 0.88, sz);
        container.add(bush, bloom);
      }
    });
  } else if (theme === 'zen_palms') {
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.85 });
    for (const [sx, sz] of spots) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.42, 0.65, 10), planterMat);
      pot.position.set(sx, 0.32, sz);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.5, 8), trunkMat);
      stem.position.set(sx, 1.15, sz);
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.72, 1), leafMat);
      crown.scale.set(1.2, 0.65, 1.2);
      crown.position.set(sx, 2.05, sz);
      container.add(pot, stem, crown);
    }
  } else if (theme === 'lantern_patio') {
    const poleMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.65, roughness: 0.35 });
    const glowMat = new THREE.MeshStandardMaterial({
      color: '#fef08a',
      emissive: '#f59e0b',
      emissiveIntensity: 1.35,
    });
    for (const [sx, sz] of spots) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.9, 8), poleMat);
      pole.position.set(sx, 0.95, sz);
      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), glowMat);
      lantern.position.set(sx, 1.98, sz);
      container.add(pole, lantern);
    }
  }
}
