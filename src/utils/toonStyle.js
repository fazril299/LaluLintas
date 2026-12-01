import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';

let cachedGradientMap = null;

export function getToonGradientMap() {
  if (cachedGradientMap) return cachedGradientMap;
  // 3-step cel-shading ramp: bayangan tegas, midtone, highlight terang
  const data = new Uint8Array([
    158, 158, 158, 255,
    220, 220, 220, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  cachedGradientMap = tex;
  return tex;
}

const INK_LINE_MAT = new THREE.LineBasicMaterial({
  color: '#1d2432',
  transparent: true,
  opacity: 0.88,
});

const toonMatCache = new WeakMap();

export function toCartoonMaterial(mat) {
  if (!mat || mat.isMeshToonMaterial || mat.isMeshBasicMaterial || mat.isPointsMaterial || mat.isLineBasicMaterial) {
    return mat;
  }
  if (toonMatCache.has(mat)) return toonMatCache.get(mat);

  // Jangan ubah kaca gelap mengilap, lampu bercahaya kuat, atau material transparan khusus
  if (mat.transparent && mat.opacity < 0.85) return mat;

  const toon = new THREE.MeshToonMaterial({
    color: mat.color ? mat.color.clone() : new THREE.Color('#ffffff'),
    gradientMap: getToonGradientMap(),
    vertexColors: Boolean(mat.vertexColors),
    map: mat.map || null,
    emissive: mat.emissive ? mat.emissive.clone() : new THREE.Color('#000000'),
    emissiveIntensity: mat.emissiveIntensity ?? 1,
    side: mat.side ?? THREE.FrontSide,
  });

  toonMatCache.set(mat, toon);
  return toon;
}

export function applyCartoonInkToObject(root) {
  if (!root) return;
  const gradientMap = getToonGradientMap();

  root.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry) return;
    if (obj.userData?.skipCartoonInk) return;

    // Skip garis/ring tipis, terrain luas, dan pita jalan aspal vertex-colored
    const geoType = obj.geometry.type;
    if (geoType === 'RingGeometry' || geoType === 'PlaneGeometry') {
      if (obj.material?.vertexColors && obj.material?.map) {
        // Terrain: pakai Toon shading lembut tanpa edges
        obj.material = new THREE.MeshToonMaterial({
          vertexColors: true,
          map: obj.material.map,
          gradientMap,
        });
      }
      return;
    }

    // Pita jalan aspal (BufferGeometry dengan vertexColors) tetap crisp tanpa edge noise
    if (geoType === 'BufferGeometry' && obj.material?.vertexColors) {
      obj.material = new THREE.MeshToonMaterial({
        vertexColors: true,
        gradientMap,
      });
      return;
    }

    // Konversi material menjadi MeshToonMaterial agar warna rata-rata kartunis
    if (!Array.isArray(obj.material)) {
      obj.material = toCartoonMaterial(obj.material);
    }

    // Tambahkan outline tinta hitam (EdgesGeometry) untuk objek box/silinder/kerucut/bangunan/mobil
    if (!obj.userData?.hasInkOutline && obj.geometry.attributes?.position?.count < 600) {
      const edges = new THREE.EdgesGeometry(obj.geometry, 26);
      if (edges.attributes.position.count > 0) {
        const line = new THREE.LineSegments(edges, INK_LINE_MAT);
        line.userData.skipCartoonInk = true;
        line.raycast = () => {}; // Jangan halangi klik pada mobil/bangunan
        obj.add(line);
      }
      obj.userData.hasInkOutline = true;
    }
  });
}

// Komponen R3F yang otomatis memberi gaya kartunis cel-shaded + garis tinta ke seluruh scene
export function CartoonSceneStyler({ depsKey }) {
  const { scene } = useThree();

  useEffect(() => {
    applyCartoonInkToObject(scene);
  }, [scene, depsKey]);

  return null;
}
