import * as THREE from 'three';
import { CREATIVE_WORLD_LANDMARK } from '../data/worldData';
import { CreativeExhibitTab } from '../types/game';
import { buildCampusUmbrellaSet, buildParkBench } from './models';
import { createPlazaTileTexture, groundHeightAt } from './terrain';

export interface CreativeExhibitPoint {
  id: string;
  tab: CreativeExhibitTab;
  label: string;
  sublabel: string;
  x: number;
  z: number;
}

export interface CreativeWorldResult {
  group: THREE.Group;
  colliders: Array<{ x: number; z: number; hw: number; hd: number }>;
  exhibits: CreativeExhibitPoint[];
  animatedSpinners: THREE.Object3D[];
  glowMaterials: THREE.MeshStandardMaterial[];
}

function createSignCanvasTexture(
  title: string,
  subtitle: string,
  accentHex: string,
  bgHex = '#1e1036'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 192);
  grad.addColorStop(0, bgHex);
  grad.addColorStop(1, '#2e1065');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 192);

  // Subtle decorative border
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 492, 172);

  // Inner soft sheen
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(16, 16, 480, 64);

  // Title text
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px Outfit, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 78);

  // Subtitle text
  ctx.fillStyle = accentHex;
  ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(subtitle, 256, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildJackyCreativeWorld(maxAnisotropy: number): CreativeWorldResult {
  const group = new THREE.Group();
  const colliders: Array<{ x: number; z: number; hw: number; hd: number }> = [];
  const animatedSpinners: THREE.Object3D[] = [];
  const glowMaterials: THREE.MeshStandardMaterial[] = [];

  const cx = CREATIVE_WORLD_LANDMARK.x; // 74
  const cz = CREATIVE_WORLD_LANDMARK.z; // 64
  const baseY = groundHeightAt(cx, cz);

  // Shared materials (distinctive modern royal purple, lavender, white stone, gold, glass)
  const whiteArchMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.42, metalness: 0.08 });
  const royalPurpleMat = new THREE.MeshStandardMaterial({
    color: '#7c3aed',
    roughness: 0.34,
    metalness: 0.22,
  });
  const deepPurpleMat = new THREE.MeshStandardMaterial({
    color: '#3b0764',
    roughness: 0.45,
    metalness: 0.18,
  });
  const goldAccentMat = new THREE.MeshStandardMaterial({
    color: '#facc15',
    roughness: 0.24,
    metalness: 0.72,
  });
  const neonPurpleMat = new THREE.MeshStandardMaterial({
    color: '#d8b4fe',
    emissive: '#a855f7',
    emissiveIntensity: 0.9,
    roughness: 0.18,
  });
  glowMaterials.push(neonPurpleMat);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#c4b5fd',
    roughness: 0.08,
    metalness: 0.15,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.78,
  });
  const hedgeMat = new THREE.MeshStandardMaterial({ color: '#22a06b', roughness: 0.85 });
  const bloomMat = new THREE.MeshStandardMaterial({
    color: '#c084fc',
    emissive: '#7e22ce',
    emissiveIntensity: 0.22,
    roughness: 0.5,
  });

  // 1. GRAND WELCOMING PLAZA DECK + RADIANT PURPLE WALKWAY
  const plazaTex = createPlazaTileTexture(maxAnisotropy);
  plazaTex.repeat.set(9, 9);
  const plazaMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(23.5, 24.2, 0.2, 32),
    new THREE.MeshStandardMaterial({
      map: plazaTex,
      color: '#f3effb',
      roughness: 0.72,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  plazaMesh.position.set(cx, baseY + 0.06, cz);
  plazaMesh.receiveShadow = true;
  group.add(plazaMesh);

  // Decorative royal-purple plaza border ring
  const ringMesh = new THREE.Mesh(
    new THREE.RingGeometry(22.4, 23.4, 48),
    new THREE.MeshStandardMaterial({ color: '#7c3aed', roughness: 0.45, side: THREE.DoubleSide })
  );
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.set(cx, baseY + 0.17, cz);
  group.add(ringMesh);

  // Purple carpet walkway leading from entrance arch to Experience Centre
  const walkway = new THREE.Mesh(
    new THREE.BoxGeometry(26, 0.06, 4.6),
    new THREE.MeshStandardMaterial({ color: '#6d28d9', roughness: 0.6 })
  );
  walkway.position.set(cx - 5, baseY + 0.16, cz);
  walkway.receiveShadow = true;
  group.add(walkway);

  // Paved Road Spur & Parking Lot connecting East Ring Road (x=48) to Creative World Entrance (x=55)
  const asphaltMat = new THREE.MeshStandardMaterial({
    color: '#334155',
    roughness: 0.84,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const roadSpur = new THREE.Mesh(new THREE.PlaneGeometry(18, 12), asphaltMat);
  roadSpur.rotation.x = -Math.PI / 2;
  roadSpur.position.set(49, baseY + 0.05, 58);
  roadSpur.receiveShadow = true;
  group.add(roadSpur);

  const parkingLot = new THREE.Mesh(new THREE.PlaneGeometry(12, 22), asphaltMat);
  parkingLot.rotation.x = -Math.PI / 2;
  parkingLot.position.set(48, baseY + 0.055, 64);
  parkingLot.receiveShadow = true;
  group.add(parkingLot);

  // Crisp white parking bay lines (4 roomy spaces for cars/bikes/buses)
  const stripeMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
  for (let i = 0; i < 5; i++) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 0.18), stripeMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(47.5, baseY + 0.07, 55 + i * 4.5);
    group.add(line);
  }

  // 2. GRAND ENTRANCE WELCOME ARCH SIGN (x = 55.5, z = 64, facing West toward incoming road)
  const archGroup = new THREE.Group();
  archGroup.position.set(cx - 18.5, baseY + 0.16, cz);
  archGroup.rotation.y = Math.PI / 2;

  for (const px of [-4.2, 4.2]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.85, 6.2, 0.85), whiteArchMat);
    pillar.position.set(px, 3.1, 0);
    pillar.castShadow = true;
    archGroup.add(pillar);

    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 5.6, 0.92), neonPurpleMat);
    strip.position.set(px, 3.1, 0);
    archGroup.add(strip);
  }

  const archBeam = new THREE.Mesh(new THREE.BoxGeometry(10.6, 2.2, 0.9), deepPurpleMat);
  archBeam.position.set(0, 6.4, 0);
  archBeam.castShadow = true;
  archGroup.add(archBeam);

  const welcomeSignTex = createSignCanvasTexture(
    'JACKY GLEEFUL WORLD',
    'Artist · Music Producer · Content Creator',
    '#e9d5ff'
  );
  const welcomeSignMat = new THREE.MeshStandardMaterial({
    map: welcomeSignTex,
    emissive: '#581c87',
    emissiveIntensity: 0.35,
    roughness: 0.3,
  });
  const signFront = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 1.9), welcomeSignMat);
  signFront.position.set(0, 6.4, -0.47);
  signFront.rotation.y = Math.PI;
  archGroup.add(signFront);
  const signBack = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 1.9), welcomeSignMat);
  signBack.position.set(0, 6.4, 0.47);
  archGroup.add(signBack);

  // Floating rotating golden star above entrance arch
  const archStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), goldAccentMat);
  archStar.position.set(0, 8.2, 0);
  archGroup.add(archStar);
  animatedSpinners.push(archStar);

  group.add(archGroup);
  colliders.push({ x: cx - 18.5, z: cz - 4.2, hw: 0.8, hd: 0.8 });
  colliders.push({ x: cx - 18.5, z: cz + 4.2, hw: 0.8, hd: 0.8 });

  // 3. MODERN PURPLE-THEMED JACKY GLEEFUL EXPERIENCE CENTRE (East side of plaza: x = 83, z = 64)
  const centre = new THREE.Group();
  centre.position.set(cx + 9, baseY + 0.16, cz);

  // Stepped travertine & purple terrace plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.6, 21), whiteArchMat);
  plinth.position.y = 0.3;
  plinth.receiveShadow = true;
  centre.add(plinth);

  // Main modern architectural pavilion
  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(9.6, 8.2, 18.8), whiteArchMat);
  mainBody.position.y = 4.7;
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;
  centre.add(mainBody);

  // Panoramic curved-look glass atrium facing the plaza (-X)
  const glassAtrium = new THREE.Mesh(new THREE.BoxGeometry(0.4, 6.8, 15.6), glassMat);
  glassAtrium.position.set(-4.72, 4.4, 0);
  centre.add(glassAtrium);

  // Royal purple accent pilasters & glowing LED ribs
  for (const pz of [-8.8, -4.4, 4.4, 8.8]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(10.1, 8.3, 0.55), royalPurpleMat);
    fin.position.set(0, 4.7, pz);
    fin.castShadow = true;
    centre.add(fin);

    const led = new THREE.Mesh(new THREE.BoxGeometry(0.18, 7.6, 0.2), neonPurpleMat);
    led.position.set(-5.05, 4.7, pz);
    centre.add(led);
  }

  // Dramatic cantilevered swooping canopy roof
  const roofCanopy = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.55, 22.4), deepPurpleMat);
  roofCanopy.position.set(-0.9, 9.1, 0);
  roofCanopy.rotation.z = -0.055;
  roofCanopy.castShadow = true;
  centre.add(roofCanopy);

  const roofGlowTrim = new THREE.Mesh(new THREE.BoxGeometry(14.0, 0.16, 22.6), neonPurpleMat);
  roofGlowTrim.position.set(-0.9, 8.85, 0);
  roofGlowTrim.rotation.z = -0.055;
  centre.add(roofGlowTrim);

  // Center Rooftop Crystal Crown Sculpture
  const crown = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.55, 0),
    new THREE.MeshPhysicalMaterial({
      color: '#a855f7',
      emissive: '#7c3aed',
      emissiveIntensity: 0.65,
      roughness: 0.12,
      metalness: 0.35,
      clearcoat: 1.0,
    })
  );
  crown.position.set(-0.5, 11.4, 0);
  centre.add(crown);
  animatedSpinners.push(crown);

  // Bold Facade Sign on Experience Centre
  const centreSignTex = createSignCanvasTexture(
    'EXPERIENCE CENTRE',
    'Gleeful Records · Gleeful Studios · Official Hub',
    '#fde047'
  );
  const centreSign = new THREE.Mesh(
    new THREE.PlaneGeometry(10.8, 2.1),
    new THREE.MeshStandardMaterial({ map: centreSignTex, emissive: '#4c1d95', emissiveIntensity: 0.35 })
  );
  centreSign.position.set(-5.2, 7.8, 0);
  centreSign.rotation.y = -Math.PI / 2;
  centre.add(centreSign);

  group.add(centre);
  colliders.push({ x: cx + 9, z: cz, hw: 5.5, hd: 10.2 });

  // 4. INTERACTIVE EXHIBIT PAVILIONS & DISPLAYS AROUND THE PLAZA

  // Helper to build a sleek illuminated interactive kiosk / exhibit stand
  const buildExhibitStand = (
    x: number,
    z: number,
    rotY: number,
    title: string,
    subtitle: string,
    accentHex: string,
    topProp: 'vinyl' | 'clapper' | 'globe' | 'portrait'
  ) => {
    const stand = new THREE.Group();
    stand.position.set(x, baseY + 0.16, z);
    stand.rotation.y = rotY;

    const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.55, 0.5, 16), whiteArchMat);
    ped.position.y = 0.25;
    ped.castShadow = true;
    stand.add(ped);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.08, 8, 24), neonPurpleMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.52;
    stand.add(ring);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.2, 0.28), deepPurpleMat);
    frame.position.set(0, 1.7, 0);
    frame.castShadow = true;
    stand.add(frame);

    const tex = createSignCanvasTexture(title, subtitle, accentHex);
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(2.38, 1.85),
      new THREE.MeshStandardMaterial({ map: tex, emissive: '#3b0764', emissiveIntensity: 0.45, roughness: 0.22 })
    );
    screen.position.set(0, 1.7, 0.16);
    stand.add(screen);

    if (topProp === 'vinyl') {
      // Spinning Gleeful Records Vinyl Disc
      const discGrp = new THREE.Group();
      discGrp.position.set(0, 3.65, 0);
      const vinyl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 0.95, 0.1, 24),
        new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.22, metalness: 0.45 })
      );
      vinyl.rotation.x = Math.PI / 2;
      discGrp.add(vinyl);
      const label = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.12, 16), royalPurpleMat);
      label.rotation.x = Math.PI / 2;
      discGrp.add(label);
      const goldRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.03, 8, 24), goldAccentMat);
      discGrp.add(goldRing);
      stand.add(discGrp);
      animatedSpinners.push(discGrp);
    } else if (topProp === 'clapper') {
      // Gleeful Studios Cinema Star & Clapper Sculpture
      const studioGrp = new THREE.Group();
      studioGrp.position.set(0, 3.55, 0);
      const slate = new THREE.Mesh(
        new THREE.BoxGeometry(1.35, 0.95, 0.16),
        new THREE.MeshStandardMaterial({ color: '#1e1b4b', roughness: 0.35 })
      );
      studioGrp.add(slate);
      const clapTop = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.24, 0.18), goldAccentMat);
      clapTop.position.set(0, 0.58, 0);
      clapTop.rotation.z = 0.16;
      studioGrp.add(clapTop);
      stand.add(studioGrp);
      animatedSpinners.push(studioGrp);
    } else if (topProp === 'globe') {
      // Official Website Spinning Crystal Globe
      const globe = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.68, 1),
        new THREE.MeshStandardMaterial({
          color: '#38bdf8',
          emissive: '#7c3aed',
          emissiveIntensity: 0.45,
          wireframe: true,
        })
      );
      globe.position.set(0, 3.55, 0);
      stand.add(globe);
      animatedSpinners.push(globe);
    } else {
      // Discover Jacky Gleeful Golden Star Prism
      const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), goldAccentMat);
      prism.position.set(0, 3.55, 0);
      stand.add(prism);
      animatedSpinners.push(prism);
    }

    group.add(stand);
    colliders.push({ x, z, hw: 1.2, hd: 1.2 });
  };

  // A. Discover Jacky Gleeful Display (front-center of Experience Centre)
  buildExhibitStand(
    cx + 2.2,
    cz,
    -Math.PI / 2,
    'DISCOVER JACKY GLEEFUL',
    'Artist · Producer · Creator',
    '#facc15',
    'portrait'
  );

  // B. Gleeful Records Pavilion (south wing of plaza)
  buildExhibitStand(
    cx + 1.5,
    cz + 9.5,
    -Math.PI * 0.72,
    'GLEEFUL RECORDS',
    'Original Sounds. Unique Melodies.',
    '#e9d5ff',
    'vinyl'
  );

  // C. Gleeful Studios Pavilion (north wing of plaza)
  buildExhibitStand(
    cx + 1.5,
    cz - 9.5,
    -Math.PI * 0.28,
    'GLEEFUL STUDIOS',
    'Stories. Entertainment. Imagination.',
    '#7dd3fc',
    'clapper'
  );

  // D. Official Website Interactive Terminal (central plaza kiosk)
  buildExhibitStand(
    cx - 8.5,
    cz + 7.2,
    -Math.PI * 0.85,
    'OFFICIAL WEBSITE',
    'sites.google.com/view/jackygleeful',
    '#38bdf8',
    'globe'
  );

  // 5. DEDICATED PHOTO & DISCOVERY LANDMARK SPOT (cx - 6.5, cz - 8.5)
  const photoSpot = new THREE.Group();
  const psx = CREATIVE_WORLD_LANDMARK.photoSpotX;
  const psz = CREATIVE_WORLD_LANDMARK.photoSpotZ;
  photoSpot.position.set(psx, baseY + 0.16, psz);
  photoSpot.rotation.y = Math.PI * 0.18;

  const photoDeck = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.0, 0.22, 24), royalPurpleMat);
  photoDeck.position.y = 0.11;
  photoDeck.receiveShadow = true;
  photoSpot.add(photoDeck);

  // Glowing purple-gold landmark photo arch frame
  const archTorus = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.18, 12, 32, Math.PI), neonPurpleMat);
  archTorus.position.set(0, 1.35, -0.8);
  photoSpot.add(archTorus);

  for (const sx of [-2.35, 2.35]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.45, 10), whiteArchMat);
    leg.position.set(sx, 0.72, -0.8);
    photoSpot.add(leg);
  }

  const photoSignTex = createSignCanvasTexture('PHOTO SPOT', 'Snap Your Gleeful World Memory!', '#fde047');
  const photoSign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 0.85),
    new THREE.MeshStandardMaterial({ map: photoSignTex, emissive: '#581c87', emissiveIntensity: 0.4 })
  );
  photoSign.position.set(0, 3.95, -0.8);
  photoSpot.add(photoSign);

  group.add(photoSpot);

  // 6. LANDSCAPING: PURPLE FLOWER GARDENS, PATIO UMBRELLAS, PARK BENCHES & LAMP POSTS
  const gardenCoords: Array<[number, number]> = [
    [cx - 14, cz - 11],
    [cx - 14, cz + 11],
    [cx + 6, cz - 17],
    [cx + 6, cz + 17],
    [cx - 4, cz - 18],
    [cx - 4, cz + 18],
  ];
  for (const [gx, gz] of gardenCoords) {
    const planter = new THREE.Group();
    planter.position.set(gx, baseY + 0.16, gz);
    const box = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.2, 0.55, 12), whiteArchMat);
    box.position.y = 0.27;
    planter.add(box);

    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(1.5, 1), hedgeMat);
    bush.scale.set(1.1, 0.65, 1.1);
    bush.position.y = 0.85;
    planter.add(bush);

    // Purple flower clusters
    for (let b = 0; b < 5; b++) {
      const a = (b / 5) * Math.PI * 2;
      const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), bloomMat);
      bloom.position.set(Math.cos(a) * 0.9, 1.15 + (b % 2) * 0.16, Math.sin(a) * 0.9);
      planter.add(bloom);
    }

    // Glowing garden bollard light
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), neonPurpleMat);
    orb.position.set(0, 1.65, 0);
    planter.add(orb);
    group.add(planter);
  }

  // Colorful sunlit patio umbrellas & benches for visitors
  const umb1 = buildCampusUmbrellaSet('#a855f7');
  umb1.position.set(cx - 10, baseY + 0.16, cz - 13);
  group.add(umb1);

  const umb2 = buildCampusUmbrellaSet('#38bdf8');
  umb2.position.set(cx - 10, baseY + 0.16, cz + 13);
  group.add(umb2);

  const bench1 = buildParkBench();
  bench1.position.set(cx - 12, baseY + 0.16, cz - 4.5);
  bench1.rotation.y = 0;
  group.add(bench1);

  const bench2 = buildParkBench();
  bench2.position.set(cx - 12, baseY + 0.16, cz + 4.5);
  bench2.rotation.y = Math.PI;
  group.add(bench2);

  // 7. DIRECTIONAL CITY ROAD SIGNPOSTS POINTING TO JACKY GLEEFUL CREATIVE WORLD
  const addDirectionSign = (x: number, z: number, rotY: number) => {
    const sg = new THREE.Group();
    sg.position.set(x, groundHeightAt(x, z), z);
    sg.rotation.y = rotY;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.6, 8), deepPurpleMat);
    post.position.y = 1.8;
    sg.add(post);
    const boardTex = createSignCanvasTexture('JACKY GLEEFUL WORLD ->', 'Music · Studios · Photo Spot', '#fde047');
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 1.15, 0.16),
      new THREE.MeshStandardMaterial({ map: boardTex, emissive: '#4c1d95', emissiveIntensity: 0.3 })
    );
    board.position.set(0, 3.2, 0);
    sg.add(board);
    group.add(sg);
  };
  addDirectionSign(42, 43, -Math.PI / 4);
  addDirectionSign(12, 43, 0);

  const exhibits: CreativeExhibitPoint[] = [
    {
      id: 'exhibit_jacky',
      tab: 'jacky',
      label: 'Discover Jacky Gleeful',
      sublabel: 'Artist | Music Producer | Content Creator',
      x: cx + 2.2,
      z: cz,
    },
    {
      id: 'exhibit_records',
      tab: 'records',
      label: 'Explore Gleeful Records',
      sublabel: 'Original Sounds · Music Discovery',
      x: cx + 1.5,
      z: cz + 9.5,
    },
    {
      id: 'exhibit_studios',
      tab: 'studios',
      label: 'Experience Gleeful Studios',
      sublabel: 'Stories · Movies · Cartoons · Vlogs',
      x: cx + 1.5,
      z: cz - 9.5,
    },
    {
      id: 'exhibit_website',
      tab: 'website',
      label: 'Visit Jacky Gleeful Official Website',
      sublabel: 'sites.google.com/view/jackygleeful',
      x: cx - 8.5,
      z: cz + 7.2,
    },
  ];

  return { group, colliders, exhibits, animatedSpinners, glowMaterials };
}

// ==================== PELICAN CAMPUS QUEST ATMOSPHERIC SKY DOME & DRIFTING CLOUDS ====================

export interface SkySystem {
  skyMesh: THREE.Mesh;
  cloudMaterial: THREE.MeshStandardMaterial;
  uniforms: {
    topColor: { value: THREE.Color };
    midColor: { value: THREE.Color };
    bottomColor: { value: THREE.Color };
    sunDir: { value: THREE.Vector3 };
    sunColor: { value: THREE.Color };
    nightFactor: { value: number };
    goldenFactor: { value: number };
    uTime: { value: number };
  };
  clouds: Array<{ mesh: THREE.Group; speed: number; baseY: number }>;
}

export function buildAtmosphericSkyAndClouds(scene: THREE.Scene): SkySystem {
  const uniforms = {
    topColor: { value: new THREE.Color('#2b85e4') },
    midColor: { value: new THREE.Color('#7bc9f5') },
    bottomColor: { value: new THREE.Color('#dff3ff') },
    sunDir: { value: new THREE.Vector3(0.45, 0.72, 0.52).normalize() },
    sunColor: { value: new THREE.Color('#fff4d6') },
    nightFactor: { value: 0.0 },
    goldenFactor: { value: 0.0 },
    uTime: { value: 0.0 },
  };

  const skyGeo = new THREE.SphereGeometry(420, 32, 22);
  const skyMat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 vLocalDir;
      void main() {
        vLocalDir = normalize(position);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 bottomColor;
      uniform vec3 sunDir;
      uniform vec3 sunColor;
      uniform float nightFactor;
      uniform float goldenFactor;
      uniform float uTime;
      varying vec3 vLocalDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      void main() {
        vec3 dir = normalize(vLocalDir);
        float h = dir.y;
        float lowT = smoothstep(-0.08, 0.24, h);
        float highT = smoothstep(0.16, 0.76, h);
        vec3 col = mix(bottomColor, midColor, lowT);
        col = mix(col, topColor, highT);

        // Solar disc, soft atmospheric Mie halo, and subtle golden-hour sunbeam scatter
        vec3 sDir = normalize(sunDir);
        float sunCos = max(dot(dir, sDir), 0.0);
        float sunVisibility = smoothstep(-0.12, 0.14, sDir.y);
        float sunDisc = smoothstep(0.9978, 0.9993, sunCos) * sunVisibility;
        float sunHalo = pow(sunCos, 14.0) * (0.34 + goldenFactor * 0.42) * sunVisibility;
        float horizonGlow = pow(sunCos, 4.0) * (1.0 - smoothstep(-0.02, 0.42, h)) * (0.22 + goldenFactor * 0.48) * sunVisibility;
        float rayAng = atan(dir.y - sDir.y, dir.x - sDir.x);
        float sunRays = (0.5 + 0.5 * sin(rayAng * 10.0 + uTime * 0.12)) * pow(sunCos, 9.0) * (0.08 + goldenFactor * 0.16) * sunVisibility;
        col += sunColor * (sunDisc * 1.45 + sunHalo + horizonGlow + sunRays);

        // Soft moon & subtle twinkling starfield at night
        if (nightFactor > 0.02 && h > 0.02) {
          vec3 moonDir = normalize(vec3(-sDir.x, max(0.32, -sDir.y * 0.85 + 0.25), -sDir.z));
          float moonCos = max(dot(dir, moonDir), 0.0);
          float moonDisc = smoothstep(0.9986, 0.9994, moonCos) * nightFactor;
          float moonHalo = pow(moonCos, 38.0) * 0.28 * nightFactor;
          col += vec3(0.84, 0.91, 1.0) * (moonDisc * 1.1 + moonHalo);

          vec2 starUv = floor(vec2(atan(dir.z, dir.x) * 48.0, asin(clamp(h, -1.0, 1.0)) * 48.0));
          float starSeed = hash21(starUv);
          if (starSeed > 0.986) {
            float twinkle = 0.58 + 0.42 * sin(uTime * (2.0 + fract(starSeed * 91.0) * 3.0) + starSeed * 40.0);
            float starAlpha = smoothstep(0.06, 0.35, h) * nightFactor * twinkle;
            col += vec3(0.92, 0.95, 1.0) * starAlpha * 0.85;
          }
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  skyMesh.frustumCulled = false;
  scene.add(skyMesh);

  // 28 sculptural sunlit layered clouds drifting smoothly across the sky (shared geometry for efficiency)
  const cloudMaterial = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.9,
    metalness: 0.0,
    emissive: '#dbeafe',
    emissiveIntensity: 0.22,
    transparent: true,
    opacity: 0.94,
  });
  const sharedPuffGeo = new THREE.IcosahedronGeometry(1, 1);
  const clouds: SkySystem['clouds'] = [];
  for (let i = 0; i < 28; i++) {
    const cg = new THREE.Group();
    const puffs = 3 + (i % 4);
    for (let p = 0; p < puffs; p++) {
      const r = 3.0 + ((i + p * 7) % 4) * 1.15;
      const puff = new THREE.Mesh(sharedPuffGeo, cloudMaterial);
      puff.scale.set(r * 1.4, r * 0.52, r * 1.08);
      puff.position.set((p - puffs / 2) * 3.6, (p % 2) * 0.85, (((p * 11) % 3) - 1) * 1.5);
      cg.add(puff);
    }
    const cx = ((i * 53) % 420) - 210;
    const cz = ((i * 89) % 420) - 210;
    const baseY = 56 + (i % 6) * 7.2;
    cg.position.set(cx, baseY, cz);
    scene.add(cg);
    clouds.push({ mesh: cg, speed: 1.1 + (i % 5) * 0.48, baseY });
  }

  return { skyMesh, cloudMaterial, uniforms, clouds };
}
