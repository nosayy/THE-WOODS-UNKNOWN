import * as THREE from "three";

const gameRoot = document.querySelector("#game");
const statusLabel = document.querySelector("#scene-status");
const intro = document.querySelector("#intro");
const enterButton = document.querySelector("#enter-button");
const errorMessage = document.querySelector("#error-message");

if (!gameRoot || !statusLabel || !intro || !enterButton) {
  throw new Error("THE WOODS: UNKNOWN — chýba povinný HTML element.");
}

let renderer;

try {
  renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
} catch (error) {
  console.error("WebGL renderer sa nepodarilo vytvoriť:", error);
  errorMessage.hidden = false;
  statusLabel.textContent = "3D GRAFIKA NIE JE DOSTUPNÁ";
  throw error;
}

renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
gameRoot.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080e0b);
scene.fog = new THREE.FogExp2(0x111b15, 0.027);

const camera = new THREE.PerspectiveCamera(
  72,
  window.innerWidth / window.innerHeight,
  0.1,
  180,
);
camera.position.set(0, 1.68, 11);
camera.lookAt(0, 1.5, -18);

const clock = new THREE.Clock();

const materials = {
  ground: new THREE.MeshStandardMaterial({ color: 0x182019, roughness: 1 }),
  path: new THREE.MeshStandardMaterial({ color: 0x292a20, roughness: 1 }),
  trunk: new THREE.MeshStandardMaterial({ color: 0x30251c, roughness: 1 }),
  foliage: [
    new THREE.MeshStandardMaterial({ color: 0x14251b, roughness: 1 }),
    new THREE.MeshStandardMaterial({ color: 0x1a2c20, roughness: 1 }),
    new THREE.MeshStandardMaterial({ color: 0x203326, roughness: 1 }),
  ],
  rock: new THREE.MeshStandardMaterial({ color: 0x30372f, roughness: 1 }),
};

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(180, 180),
  materials.ground,
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.04;
ground.receiveShadow = true;
scene.add(ground);

const path = new THREE.Mesh(
  new THREE.PlaneGeometry(4.2, 100),
  materials.path,
);
path.rotation.x = -Math.PI / 2;
path.position.set(0, 0.005, -27);
scene.add(path);

// Moonlight and a restrained ambient fill keep silhouettes readable.
const ambientLight = new THREE.HemisphereLight(0x9aabc0, 0x172017, 0.48);
scene.add(ambientLight);

const moonLight = new THREE.DirectionalLight(0xb9c9d6, 1.15);
moonLight.position.set(-24, 34, -18);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(1024, 1024);
moonLight.shadow.camera.left = -38;
moonLight.shadow.camera.right = 38;
moonLight.shadow.camera.top = 38;
moonLight.shadow.camera.bottom = -38;
moonLight.shadow.camera.near = 1;
moonLight.shadow.camera.far = 100;
scene.add(moonLight);

const moon = new THREE.Mesh(
  new THREE.SphereGeometry(3.2, 24, 16),
  new THREE.MeshBasicMaterial({ color: 0xcbd6d0 }),
);
moon.position.set(-27, 31, -62);
scene.add(moon);

const moonGlow = new THREE.PointLight(0x9aafbd, 18, 75, 2);
moonGlow.position.copy(moon.position);
scene.add(moonGlow);

// A deterministic random generator keeps the forest layout stable on reload.
let seed = 91357;
function random() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}

const trunkGeometry = new THREE.CylinderGeometry(0.16, 0.27, 2.6, 7);
const foliageGeometries = [
  new THREE.ConeGeometry(1.55, 3.1, 7),
  new THREE.ConeGeometry(1.25, 2.7, 7),
  new THREE.ConeGeometry(0.95, 2.25, 7),
];
const rockGeometry = new THREE.DodecahedronGeometry(0.65, 0);

function createPine(x, z, scale, colorIndex) {
  const tree = new THREE.Group();
  tree.position.set(x, 0, z);
  tree.scale.setScalar(scale);
  tree.rotation.y = random() * Math.PI * 2;

  const trunk = new THREE.Mesh(trunkGeometry, materials.trunk);
  trunk.position.y = 1.3;
  trunk.castShadow = true;
  tree.add(trunk);

  foliageGeometries.forEach((geometry, index) => {
    const crown = new THREE.Mesh(
      geometry,
      materials.foliage[(colorIndex + index) % materials.foliage.length],
    );
    crown.position.y = 2.1 + index * 1.12;
    crown.castShadow = true;
    tree.add(crown);
  });

  scene.add(tree);
}

for (let index = 0; index < 94; index += 1) {
  const side = index % 2 === 0 ? -1 : 1;
  const x = side * (5.2 + random() * 25);
  const z = 17 - random() * 76;
  const scale = 0.78 + random() * 0.8;
  createPine(x, z, scale, Math.floor(random() * materials.foliage.length));
}

for (let index = 0; index < 28; index += 1) {
  const side = index % 2 === 0 ? -1 : 1;
  const rock = new THREE.Mesh(rockGeometry, materials.rock);
  rock.position.set(
    side * (3.2 + random() * 12),
    0.35,
    12 - random() * 65,
  );
  rock.scale.set(0.7 + random(), 0.45 + random() * 0.4, 0.7 + random());
  rock.rotation.set(random(), random() * Math.PI, random() * 0.2);
  rock.castShadow = true;
  rock.receiveShadow = true;
  scene.add(rock);
}

// A small abandoned cabin gives the player a distant point of interest.
const cabin = new THREE.Group();
const wallMaterial = new THREE.MeshStandardMaterial({
  color: 0x40382c,
  roughness: 1,
});
const roofMaterial = new THREE.MeshStandardMaterial({
  color: 0x171b17,
  roughness: 1,
});
const doorMaterial = new THREE.MeshStandardMaterial({
  color: 0x17130f,
  roughness: 1,
});
const windowMaterial = new THREE.MeshStandardMaterial({
  color: 0x9b7041,
  emissive: 0x70451d,
  emissiveIntensity: 0.7,
});

const cabinBody = new THREE.Mesh(
  new THREE.BoxGeometry(5.2, 3.2, 4.8),
  wallMaterial,
);
cabinBody.position.y = 1.6;
cabinBody.castShadow = true;
cabinBody.receiveShadow = true;
cabin.add(cabinBody);

const roofLeft = new THREE.Mesh(
  new THREE.BoxGeometry(3.35, 0.24, 5.3),
  roofMaterial,
);
roofLeft.position.set(-1.22, 3.45, 0);
roofLeft.rotation.z = -0.48;
roofLeft.castShadow = true;
cabin.add(roofLeft);

const roofRight = new THREE.Mesh(
  new THREE.BoxGeometry(3.35, 0.24, 5.3),
  roofMaterial,
);
roofRight.position.set(1.22, 3.45, 0);
roofRight.rotation.z = 0.48;
roofRight.castShadow = true;
cabin.add(roofRight);

const cabinDoor = new THREE.Mesh(
  new THREE.BoxGeometry(1.05, 2.15, 0.12),
  doorMaterial,
);
cabinDoor.position.set(0, 1.08, 2.43);
cabin.add(cabinDoor);

for (const x of [-1.65, 1.65]) {
  const window = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 0.65, 0.1),
    windowMaterial,
  );
  window.position.set(x, 1.95, 2.46);
  cabin.add(window);
}

cabin.position.set(0, 0, -37);
scene.add(cabin);

const cabinLight = new THREE.PointLight(0xd58d4e, 5, 13, 2);
cabinLight.position.set(0, 2.1, -34.2);
scene.add(cabinLight);

// Sparse stars are rendered as points so they stay inexpensive.
const starPositions = [];
for (let index = 0; index < 260; index += 1) {
  starPositions.push(
    (random() - 0.5) * 150,
    18 + random() * 48,
    (random() - 0.5) * 150,
  );
}
const starGeometry = new THREE.BufferGeometry();
starGeometry.setAttribute(
  "position",
  new THREE.Float32BufferAttribute(starPositions, 3),
);
const stars = new THREE.Points(
  starGeometry,
  new THREE.PointsMaterial({
    color: 0xb9c6bd,
    size: 0.16,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.72,
  }),
);
scene.add(stars);

let sceneStarted = false;

enterButton.addEventListener("click", () => {
  sceneStarted = true;
  intro.classList.add("is-hidden");
  statusLabel.textContent = "PROTOTYP / SCÉNA PRIPRAVENÁ";
});

function onResize() {
  const width = window.innerWidth;
  const height = window.innerHeight;

  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.setSize(width, height);
}

window.addEventListener("resize", onResize);

renderer.setAnimationLoop(() => {
  const elapsed = clock.getElapsedTime();

  // Subtle environmental motion makes the static first block feel alive.
  stars.rotation.y = Math.sin(elapsed * 0.025) * 0.012;
  cabinLight.intensity = 4.7 + Math.sin(elapsed * 1.7) * 0.25;

  renderer.render(scene, camera);
});

statusLabel.textContent = "BLOK 1 / LESNÁ SCÉNA NAČÍTANÁ";
