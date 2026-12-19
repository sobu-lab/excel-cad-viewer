import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { OcctResult } from 'occt-import-js';

export interface ViewerStats {
  meshCount: number;
  triangleCount: number;
  size: { x: number; y: number; z: number };
}

interface Props {
  result: OcctResult | null;
  onStats: (stats: ViewerStats) => void;
}

export default function CadViewer({ result, onStats }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const onStatsRef = useRef(onStats);
  onStatsRef.current = onStats;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf2f2f2);
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100000);
    camera.position.set(100, 80, 100);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const dir = new THREE.DirectionalLight(0xffffff, 1.6);
    dir.position.set(1, 2, 1.5);
    scene.add(dir);
    const dir2 = new THREE.DirectionalLight(0xffffff, 0.6);
    dir2.position.set(-1, -0.5, -1);
    scene.add(dir2);

    const group = new THREE.Group();
    scene.add(group);

    let triangleCount = 0;
    if (result) {
      for (const mesh of result.meshes) {
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute(
          'position',
          new THREE.Float32BufferAttribute(mesh.attributes.position.array, 3),
        );
        if (mesh.attributes.normal?.array?.length) {
          geometry.setAttribute(
            'normal',
            new THREE.Float32BufferAttribute(mesh.attributes.normal.array, 3),
          );
        } else {
          geometry.computeVertexNormals();
        }
        if (mesh.index?.array?.length) {
          geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(mesh.index.array), 1));
          triangleCount += mesh.index.array.length / 3;
        } else {
          triangleCount += mesh.attributes.position.array.length / 9;
        }
        const color = mesh.color
          ? new THREE.Color(mesh.color[0], mesh.color[1], mesh.color[2])
          : new THREE.Color(0x8fb8d8);
        const material = new THREE.MeshStandardMaterial({
          color,
          metalness: 0.1,
          roughness: 0.6,
          side: THREE.DoubleSide,
        });
        group.add(new THREE.Mesh(geometry, material));
      }

      // Center + auto-fit camera to bounding box.
      const box = new THREE.Box3().setFromObject(group);
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      group.position.sub(center);
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      const dist = maxDim * 1.8;
      camera.position.set(dist, dist * 0.7, dist);
      camera.near = maxDim / 100;
      camera.far = maxDim * 100;
      camera.updateProjectionMatrix();
      controls.target.set(0, 0, 0);
      controls.update();

      onStatsRef.current({
        meshCount: result.meshes.length,
        triangleCount: Math.round(triangleCount),
        size: { x: size.x, y: size.y, z: size.z },
      });
    }

    const resize = () => {
      const w = container.clientWidth || 300;
      const h = container.clientHeight || 300;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);

    let raf = 0;
    const animate = () => {
      raf = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      controls.dispose();
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          (obj.material as THREE.Material).dispose();
        }
      });
      renderer.dispose();
      container.removeChild(renderer.domElement);
    };
  }, [result]);

  return <div ref={containerRef} className="viewer" />;
}
