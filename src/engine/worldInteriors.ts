import * as THREE from 'three';
import { HomeCustomization } from '../types/game';

export const HOME_INTERIOR_ORIGIN = { x: 0, y: 120, z: 0 };
export const HOME_INTERIOR_BOUNDS = { halfW: 6.4, halfD: 5.4 };

export interface WalkableHomeInterior {
  group: THREE.Group;
  wallMat: THREE.MeshStandardMaterial;
  floorMat: THREE.MeshStandardMaterial;
  ceilingLight: THREE.PointLight;
  accentLight: THREE.PointLight;
  furnitureGroup: THREE.Group;
  doorPos: THREE.Vector3;
  bedPos: THREE.Vector3;
  computerPos: THREE.Vector3;
  sofaPos: THREE.Vector3;
  applyStyle: (custom: HomeCustomization, decorations: string[]) => void;
}

export function buildWalkableHomeInterior(): WalkableHomeInterior {
  const group = new THREE.Group();
  group.position.set(HOME_INTERIOR_ORIGIN.x, HOME_INTERIOR_ORIGIN.y, HOME_INTERIOR_ORIGIN.z);
  group.visible = false;

  const W = 14;
  const D = 12;
  const H = 4.6;

  const wallMat = new THREE.MeshStandardMaterial({ color: '#f5f0e6', roughness: 0.78 });
  const floorMat = new THREE.MeshStandardMaterial({ color: '#b08968', roughness: 0.58, metalness: 0.05 });
  const ceilingMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.85 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.5 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#93c5fd',
    transparent: true,
    opacity: 0.34,
    roughness: 0.08,
    metalness: 0.1,
  });

  // Floor & Ceiling
  const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.24, D), floorMat);
  floor.position.y = -0.12;
  floor.receiveShadow = true;
  group.add(floor);

  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(W, 0.2, D), ceilingMat);
  ceiling.position.y = H + 0.1;
  group.add(ceiling);

  // Rug in living room center
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 0.04, 3.2),
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.94 })
  );
  rug.position.set(-1.2, 0.02, 0.4);
  rug.receiveShadow = true;
  group.add(rug);

  // Back wall (North, z = -D/2) with wide sunlit balcony panoramic window
  const leftBack = new THREE.Mesh(new THREE.BoxGeometry(3.8, H, 0.26), wallMat);
  leftBack.position.set(-5.1, H / 2, -D / 2);
  const rightBack = new THREE.Mesh(new THREE.BoxGeometry(3.8, H, 0.26), wallMat);
  rightBack.position.set(5.1, H / 2, -D / 2);
  const topBack = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.95, 0.26), wallMat);
  topBack.position.set(0, H - 0.47, -D / 2);
  const botBack = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.72, 0.26), wallMat);
  botBack.position.set(0, 0.36, -D / 2);
  const windowGlass = new THREE.Mesh(new THREE.BoxGeometry(6.4, H - 1.65, 0.08), glassMat);
  windowGlass.position.set(0, 2.18, -D / 2);
  group.add(leftBack, rightBack, topBack, botBack, windowGlass);

  // Balcony deck just outside window
  const balcony = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.22, 2.2), trimMat);
  balcony.position.set(0, -0.06, -D / 2 - 1.1);
  const balconyRail = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.95, 0.1), glassMat);
  balconyRail.position.set(0, 0.52, -D / 2 - 2.1);
  group.add(balcony, balconyRail);

  // Left & Right Walls
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.26, H, D), wallMat);
  leftWall.position.set(-W / 2, H / 2, 0);
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.26, H, D), wallMat);
  rightWall.position.set(W / 2, H / 2, 0);
  group.add(leftWall, rightWall);

  // Front Wall (South, z = +D/2) with Warm Timber Exit Door
  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.26), wallMat);
  frontWall.position.set(0, H / 2, D / 2);
  group.add(frontWall);

  const doorPanel = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 2.65, 0.12),
    new THREE.MeshStandardMaterial({ color: '#7c2d12', roughness: 0.62 })
  );
  doorPanel.position.set(0, 1.33, D / 2 - 0.15);
  const doorHandle = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 8, 8),
    new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.85, roughness: 0.2 })
  );
  doorHandle.position.set(0.55, 1.25, D / 2 - 0.24);
  const welcomeMat = new THREE.Mesh(
    new THREE.BoxGeometry(1.65, 0.04, 0.85),
    new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.95 })
  );
  welcomeMat.position.set(0, 0.02, D / 2 - 0.78);
  group.add(doorPanel, doorHandle, welcomeMat);

  // Room Divider Partial Wall for Bedroom / Bathroom Privacy
  const divider = new THREE.Mesh(new THREE.BoxGeometry(0.22, H * 0.72, 4.4), wallMat);
  divider.position.set(2.4, H * 0.36, -3.5);
  group.add(divider);

  // Ceiling Pendant Fixture + Lights
  const fixture = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.68, 0.26, 14),
    new THREE.MeshStandardMaterial({ color: '#fef9c3', emissive: '#fde68a', emissiveIntensity: 0.9 })
  );
  fixture.position.set(0, H - 0.32, 0);
  group.add(fixture);

  const ceilingLight = new THREE.PointLight('#fffbeb', 1.9, 24, 1.4);
  ceilingLight.position.set(0, H - 0.6, 0);
  const accentLight = new THREE.PointLight('#fed7aa', 0.9, 16, 1.6);
  accentLight.position.set(-4.2, 2.4, -3.0);
  group.add(ceilingLight, accentLight);

  // Dynamic Furniture Container
  const furnitureGroup = new THREE.Group();
  group.add(furnitureGroup);

  const buildFurniturePiece = (id: string): THREE.Group => {
    const g = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: '#8b5a2b', roughness: 0.68 });
    const fabric = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.86 });
    const white = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.45 });
    const accent = new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.35 });
    const dark = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5, metalness: 0.35 });

    if (id === 'decor_sofa') {
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.46, 1.05), fabric);
      base.position.y = 0.26;
      const back = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.65, 0.24), fabric);
      back.position.set(0, 0.72, -0.4);
      const table = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.36, 0.75), wood);
      table.position.set(0, 0.18, 1.25);
      g.add(base, back, table);
      g.position.set(-1.4, 0, -0.35);
    } else if (id === 'decor_bed') {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.4, 2.6), wood);
      frame.position.y = 0.2;
      const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.34, 2.42), white);
      mattress.position.y = 0.54;
      const blanket = new THREE.Mesh(
        new THREE.BoxGeometry(2.08, 0.36, 1.55),
        new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.85 })
      );
      blanket.position.set(0, 0.55, 0.45);
      const headboard = new THREE.Mesh(new THREE.BoxGeometry(2.25, 1.2, 0.16), wood);
      headboard.position.set(0, 0.6, -1.25);
      g.add(frame, mattress, blanket, headboard);
      g.position.set(4.8, 0, -3.6);
    } else if (id === 'decor_kitchen') {
      const counter = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.96, 1.0), white);
      counter.position.y = 0.48;
      const top = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.08, 1.08), dark);
      top.position.y = 1.0;
      const espresso = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.42, 0.38), accent);
      espresso.position.set(-0.9, 1.25, 0);
      g.add(counter, top, espresso);
      g.position.set(-4.6, 0, 4.1);
    } else if (id === 'decor_bath') {
      const tub = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.65, 1.05), white);
      tub.position.y = 0.32;
      const water = new THREE.Mesh(
        new THREE.BoxGeometry(1.68, 0.08, 0.82),
        new THREE.MeshPhysicalMaterial({ color: '#38bdf8', roughness: 0.1, transparent: true, opacity: 0.8 })
      );
      water.position.y = 0.62;
      g.add(tub, water);
      g.position.set(5.1, 0, 3.9);
    } else if (id === 'decor_computer') {
      const desk = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.09, 0.92), wood);
      desk.position.y = 0.78;
      for (const lx of [-0.82, 0.82]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.78, 0.82), dark);
        leg.position.set(lx, 0.39, 0);
        g.add(leg);
      }
      const monitor = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.62, 0.06),
        new THREE.MeshStandardMaterial({ color: '#0f172a', emissive: '#38bdf8', emissiveIntensity: 0.55 })
      );
      monitor.position.set(0, 1.24, -0.2);
      const chair = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.48, 0.54), fabric);
      chair.position.set(0, 0.24, 0.72);
      g.add(desk, monitor, chair);
      g.position.set(-5.3, 0, -2.5);
      g.rotation.y = Math.PI / 2;
    } else if (id === 'decor_dining') {
      const table = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 1.25), wood);
      table.position.y = 0.78;
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 0.76, 10), wood);
      ped.position.y = 0.38;
      g.add(table, ped);
      g.position.set(1.4, 0, 2.7);
    } else if (id === 'decor_plant') {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.26, 0.5, 10), white);
      pot.position.y = 0.25;
      const leaves = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.58, 1),
        new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.7 })
      );
      leaves.position.y = 1.05;
      g.add(pot, leaves);
      g.position.set(-5.6, 0, -4.7);
    } else if (id === 'decor_lamp') {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.1, 10), dark);
      base.position.y = 0.05;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.95, 8), dark);
      stem.position.y = 1.02;
      const shade = new THREE.Mesh(
        new THREE.ConeGeometry(0.35, 0.42, 12),
        new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#f59e0b', emissiveIntensity: 0.9 })
      );
      shade.position.y = 2.02;
      g.add(base, stem, shade);
      g.position.set(-3.3, 0, -0.5);
    } else if (id === 'decor_studio') {
      const deck = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.95, 0.7), dark);
      deck.position.y = 0.48;
      const vinyl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.25, 0.05, 14),
        new THREE.MeshStandardMaterial({ color: '#a855f7', emissive: '#9333ea', emissiveIntensity: 0.65 })
      );
      vinyl.position.set(-0.32, 0.99, 0);
      g.add(deck, vinyl);
      g.position.set(-5.5, 0, 0.8);
      g.rotation.y = Math.PI / 2;
    } else if (id === 'decor_arcade') {
      const cab = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 1.75, 0.8),
        new THREE.MeshStandardMaterial({ color: '#7c3aed', roughness: 0.4 })
      );
      cab.position.y = 0.88;
      const screen = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.5, 0.06),
        new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0ea5e9', emissiveIntensity: 0.9 })
      );
      screen.position.set(0, 1.25, 0.41);
      g.add(cab, screen);
      g.position.set(5.6, 0, 0.6);
      g.rotation.y = -Math.PI / 2;
    } else if (id === 'decor_bookshelf') {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.2, 0.45), wood);
      shelf.position.y = 1.1;
      g.add(shelf);
      g.position.set(1.1, 0, -5.4);
    } else if (id === 'decor_balcony') {
      const chair = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.42, 1.35), accent);
      chair.position.set(-1.3, 0.24, -7.1);
      const chair2 = chair.clone();
      chair2.position.x = 1.3;
      g.add(chair, chair2);
    }
    return g;
  };

  const applyStyle = (custom: HomeCustomization, decorations: string[]) => {
    wallMat.color.set(custom.wallColor || '#f5f0e6');
    floorMat.color.set(custom.floorColor || '#b08968');

    if (custom.lightingMood === 'warm') {
      ceilingLight.color.set('#fde68a');
      ceilingLight.intensity = 2.0;
      accentLight.color.set('#fb923c');
      accentLight.intensity = 1.25;
    } else if (custom.lightingMood === 'sunset') {
      ceilingLight.color.set('#fdba74');
      ceilingLight.intensity = 1.7;
      accentLight.color.set('#f472b6');
      accentLight.intensity = 1.35;
    } else if (custom.lightingMood === 'studio') {
      ceilingLight.color.set('#e0f2fe');
      ceilingLight.intensity = 2.15;
      accentLight.color.set('#c084fc');
      accentLight.intensity = 1.2;
    } else {
      ceilingLight.color.set('#fffbeb');
      ceilingLight.intensity = 2.05;
      accentLight.color.set('#bae6fd');
      accentLight.intensity = 0.85;
    }

    while (furnitureGroup.children.length > 0) {
      furnitureGroup.remove(furnitureGroup.children[0]);
    }
    // Always provide a baseline cozy bed, sofa & creator desk even before decorating, plus all player-placed furniture!
    const uniqueDecor = new Set<string>(['decor_sofa', 'decor_bed', 'decor_computer', ...decorations]);
    for (const id of uniqueDecor) {
      furnitureGroup.add(buildFurniturePiece(id));
    }
  };

  return {
    group,
    wallMat,
    floorMat,
    ceilingLight,
    accentLight,
    furnitureGroup,
    doorPos: new THREE.Vector3(HOME_INTERIOR_ORIGIN.x, HOME_INTERIOR_ORIGIN.y, HOME_INTERIOR_ORIGIN.z + D / 2 - 1.1),
    bedPos: new THREE.Vector3(HOME_INTERIOR_ORIGIN.x + 4.2, HOME_INTERIOR_ORIGIN.y, HOME_INTERIOR_ORIGIN.z - 2.6),
    computerPos: new THREE.Vector3(HOME_INTERIOR_ORIGIN.x - 4.3, HOME_INTERIOR_ORIGIN.y, HOME_INTERIOR_ORIGIN.z - 2.5),
    sofaPos: new THREE.Vector3(HOME_INTERIOR_ORIGIN.x - 1.4, HOME_INTERIOR_ORIGIN.y, HOME_INTERIOR_ORIGIN.z + 0.2),
    applyStyle,
  };
}
