"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

export default function PliersCursor({ x, y, biting }: { x: number; y: number; biting: boolean }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.OrthographicCamera | null>(null);
  const pliersRef = useRef<THREE.Group | null>(null);
  const jawLRef = useRef<THREE.Group | null>(null);
  const jawRRef = useRef<THREE.Group | null>(null);
  const [size, setSize] = useState({ width: 120, height: 180 });

  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const width = 120;
    const height = 180;
    setSize({ width, height });

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.OrthographicCamera(width / -2, width / 2, height / 2, height / -2, 0.1, 1000);
    camera.position.z = 100;
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    rendererRef.current = renderer;

    container.appendChild(renderer.domElement);

    const pliers = createPliersModel();
    pliersRef.current = pliers;
    scene.add(pliers);

    jawLRef.current = pliers.getObjectByName("jawL") as THREE.Group;
    jawRRef.current = pliers.getObjectByName("jawR") as THREE.Group;

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.2);
    keyLight.position.set(50, 100, 80);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 512;
    keyLight.shadow.mapSize.height = 512;
    keyLight.shadow.camera.near = 0.1;
    keyLight.shadow.camera.far = 200;
    keyLight.shadow.camera.left = -80;
    keyLight.shadow.camera.right = 80;
    keyLight.shadow.camera.top = 80;
    keyLight.shadow.camera.bottom = -80;
    keyLight.shadow.bias = -0.001;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x88aaff, 0.4);
    fillLight.position.set(-60, 40, 60);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffeecc, 0.3);
    rimLight.position.set(0, -80, 50);
    scene.add(rimLight);

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(200, 200),
      new THREE.ShadowMaterial({ opacity: 0.15 })
    );
    ground.position.y = -95;
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    let currentBiting: number = biting ? 1 : 0;
    const targetBiting = biting ? 1 : 0;

    const animate = () => {
      if (jawLRef.current && jawRRef.current) {
        currentBiting += (targetBiting - currentBiting) * 0.18;
        const angle = THREE.MathUtils.lerp(0.52, 0, currentBiting);
        jawLRef.current.rotation.z = -angle;
        jawRRef.current.rotation.z = angle;
        jawLRef.current.position.x = THREE.MathUtils.lerp(0, 1.5, currentBiting);
        jawRRef.current.position.x = THREE.MathUtils.lerp(0, -1.5, currentBiting);
        jawLRef.current.position.y = THREE.MathUtils.lerp(0, -1, currentBiting);
        jawRRef.current.position.y = THREE.MathUtils.lerp(0, -1, currentBiting);
      }

      pliersRef.current?.rotation.set(0, 0, -0.49);
      rendererRef.current?.render(scene, camera);
      requestAnimationFrame(animate);
    };
    animate();

    return () => {
      renderer.dispose();
      container.removeChild(renderer.domElement);
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach(m => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
    };
  }, [biting]);

  useEffect(() => {
    const handleResize = () => {
      if (rendererRef.current && cameraRef.current) {
        const width = 120;
        const height = 180;
        rendererRef.current.setSize(width, height);
        cameraRef.current.left = width / -2;
        cameraRef.current.right = width / 2;
        cameraRef.current.top = height / 2;
        cameraRef.current.bottom = height / -2;
        cameraRef.current.updateProjectionMatrix();
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <div
      ref={containerRef}
      className="pliers-cursor-3d"
      style={{
        left: x,
        top: y,
        width: size.width,
        height: size.height,
        transform: `translate(-${size.width / 2}px, -${size.height * 0.75}px)`,
      }}
      aria-hidden="true"
    />
  );
}

function createPliersModel(): THREE.Group {
  const group = new THREE.Group();
  group.name = "pliers";

  const steelMaterial = createSteelMaterial();
  const gripMaterial = createGripMaterial();
  const boltMaterial = createBoltMaterial();
  const darkSteelMaterial = createDarkSteelMaterial();

  const handleLength = 85;
  const handleWidth = 14;
  const handleThickness = 8;
  const headWidth = 36;
  const headHeight = 28;
  const jawLength = 42;

  const leftHandle = createForgedHandle(true, handleLength, handleWidth, handleThickness, steelMaterial, gripMaterial);
  leftHandle.position.set(-headWidth / 2 - 2, -handleLength / 2 + 8, 0);
  leftHandle.rotation.z = -0.26;
  group.add(leftHandle);

  const rightHandle = createForgedHandle(false, handleLength, handleWidth, handleThickness, steelMaterial, gripMaterial);
  rightHandle.position.set(headWidth / 2 + 2, -handleLength / 2 + 8, 0);
  rightHandle.rotation.z = 0.26;
  group.add(rightHandle);

  const pivot = createPivot(headWidth, headHeight, steelMaterial, boltMaterial, darkSteelMaterial);
  pivot.position.set(0, 8, 0);
  group.add(pivot);

  const jawL = createJaw(true, jawLength, headWidth, headHeight, steelMaterial, darkSteelMaterial);
  jawL.name = "jawL";
  jawL.position.set(-headWidth / 2, 8, 0);
  jawL.rotation.z = -0.52;
  const jawLGroup = new THREE.Group();
  jawLGroup.name = "jawL";
  jawLGroup.add(jawL);
  group.add(jawLGroup);

  const jawR = createJaw(false, jawLength, headWidth, headHeight, steelMaterial, darkSteelMaterial);
  jawR.name = "jawR";
  jawR.position.set(headWidth / 2, 8, 0);
  jawR.rotation.z = 0.52;
  const jawRGroup = new THREE.Group();
  jawRGroup.name = "jawR";
  jawRGroup.add(jawR);
  group.add(jawRGroup);

  return group;
}

function createForgedHandle(
  isLeft: boolean,
  length: number,
  width: number,
  thickness: number,
  steelMat: THREE.MeshStandardMaterial,
  gripMat: THREE.MeshStandardMaterial
): THREE.Group {
  const handleGroup = new THREE.Group();

  const handleShape = new THREE.Shape();
  const r = thickness / 2;
  const w = width / 2;
  handleShape.moveTo(-w + r, -length / 2);
  handleShape.lineTo(w - r, -length / 2);
  handleShape.quadraticCurveTo(w, -length / 2, w, -length / 2 + r);
  handleShape.lineTo(w, length / 2 - r - 8);
  handleShape.quadraticCurveTo(w, length / 2 - 8, w - r, length / 2 - 8);
  handleShape.lineTo(-w + r, length / 2 - 8);
  handleShape.quadraticCurveTo(-w, length / 2 - 8, -w, length / 2 - r - 8);
  handleShape.lineTo(-w, -length / 2 + r);
  handleShape.quadraticCurveTo(-w, -length / 2, -w + r, -length / 2);

  const extrudeSettings = { depth: thickness, bevelEnabled: true, bevelSegments: 4, bevelSize: 1.2, bevelThickness: 1.2 };
  const handleGeom = new THREE.ExtrudeGeometry(handleShape, extrudeSettings);
  handleGeom.translate(0, 0, -thickness / 2);
  const handleMesh = new THREE.Mesh(handleGeom, steelMat);
  handleMesh.castShadow = true;
  handleMesh.receiveShadow = true;
  handleGroup.add(handleMesh);

  const gripShape = new THREE.Shape();
  const gr = (thickness - 2) / 2;
  const gw = (width - 4) / 2;
  gripShape.moveTo(-gw + gr, -length / 2 + 6);
  gripShape.lineTo(gw - gr, -length / 2 + 6);
  gripShape.quadraticCurveTo(gw, -length / 2 + 6, gw, -length / 2 + 6 + gr);
  gripShape.lineTo(gw, length / 2 - 14);
  gripShape.quadraticCurveTo(gw, length / 2 - 14 + gr, gw - gr, length / 2 - 14 + gr);
  gripShape.lineTo(-gw + gr, length / 2 - 14 + gr);
  gripShape.quadraticCurveTo(-gw, length / 2 - 14 + gr, -gw, length / 2 - 14);
  gripShape.lineTo(-gw, -length / 2 + 6 + gr);
  gripShape.quadraticCurveTo(-gw, -length / 2 + 6, -gw + gr, -length / 2 + 6);

  const gripGeom = new THREE.ExtrudeGeometry(gripShape, { depth: thickness - 1.5, bevelEnabled: true, bevelSegments: 3, bevelSize: 0.8, bevelThickness: 0.8 });
  gripGeom.translate(0, 0, -thickness / 2 + 0.75);
  const gripMesh = new THREE.Mesh(gripGeom, gripMat);
  gripMesh.castShadow = true;
  handleGroup.add(gripMesh);

  const grooveCount = 7;
  for (let i = 0; i < grooveCount; i++) {
    const y = -length / 2 + 14 + (i / (grooveCount - 1)) * (length - 28);
    const grooveGeom = new THREE.BoxGeometry(width - 6, 1.5, 0.5);
    const grooveMat = new THREE.MeshStandardMaterial({
      color: 0x1a1a2e,
      metalness: 0.8,
      roughness: 0.3,
    });
    const groove = new THREE.Mesh(grooveGeom, grooveMat);
    groove.position.set(0, y, thickness / 2 + 0.3);
    groove.castShadow = true;
    handleGroup.add(groove);
  }

  const endCapGeom = new THREE.CylinderGeometry(width / 2 - 1, width / 2 - 1, 3, 16);
  const endCap = new THREE.Mesh(endCapGeom, steelMat);
  endCap.position.set(0, length / 2 - 9, 0);
  endCap.rotation.x = Math.PI / 2;
  endCap.castShadow = true;
  handleGroup.add(endCap);

  return handleGroup;
}

function createPivot(
  headWidth: number,
  headHeight: number,
  steelMat: THREE.MeshStandardMaterial,
  boltMat: THREE.MeshStandardMaterial,
  darkSteelMat: THREE.MeshStandardMaterial
): THREE.Group {
  const pivotGroup = new THREE.Group();

  const baseGeom = new THREE.CylinderGeometry(headWidth / 2 + 6, headWidth / 2 + 6, headHeight, 24);
  const base = new THREE.Mesh(baseGeom, steelMat);
  base.position.y = headHeight / 2;
  base.castShadow = true;
  base.receiveShadow = true;
  pivotGroup.add(base);

  const recessGeom = new THREE.CylinderGeometry(headWidth / 2 - 2, headWidth / 2 - 2, headHeight + 2, 24);
  const recess = new THREE.Mesh(recessGeom, darkSteelMat);
  recess.position.y = headHeight / 2;
  pivotGroup.add(recess);

  const boltGeom = new THREE.CylinderGeometry(10, 10, headHeight + 4, 16);
  const bolt = new THREE.Mesh(boltGeom, boltMat);
  bolt.position.y = headHeight / 2;
  bolt.castShadow = true;
  pivotGroup.add(bolt);

  const boltHeadGeom = new THREE.CylinderGeometry(14, 12, 6, 16);
  const boltHead = new THREE.Mesh(boltHeadGeom, boltMat);
  boltHead.position.y = headHeight + 5;
  boltHead.castShadow = true;
  pivotGroup.add(boltHead);

  const boltNutGeom = new THREE.CylinderGeometry(13, 13, 5, 12);
  const boltNut = new THREE.Mesh(boltNutGeom, darkSteelMat);
  boltNut.position.y = -3;
  pivotGroup.add(boltNut);

  const pinGeom = new THREE.CylinderGeometry(3, 3, headHeight + 10, 12);
  const pinMat = new THREE.MeshStandardMaterial({ color: 0x555566, metalness: 0.9, roughness: 0.2 });
  const pin = new THREE.Mesh(pinGeom, pinMat);
  pin.position.set(headWidth / 2 + 2, headHeight / 2, 0);
  pin.rotation.z = Math.PI / 2;
  pin.castShadow = true;
  pivotGroup.add(pin);

  const pin2 = pin.clone();
  pin2.position.x = -headWidth / 2 - 2;
  pivotGroup.add(pin2);

  return pivotGroup;
}

function createJaw(
  isLeft: boolean,
  length: number,
  headWidth: number,
  headHeight: number,
  steelMat: THREE.MeshStandardMaterial,
  darkSteelMat: THREE.MeshStandardMaterial
): THREE.Group {
  const jawGroup = new THREE.Group();
  const sign = isLeft ? -1 : 1;

  const jawBaseShape = new THREE.Shape();
  const baseW = headWidth / 2;
  const tipW = 6;
  const baseH = headHeight;
  jawBaseShape.moveTo(-baseW, 0);
  jawBaseShape.lineTo(baseW, 0);
  jawBaseShape.lineTo(sign * tipW, length);
  jawBaseShape.lineTo(sign * tipW, length - 8);
  jawBaseShape.lineTo(sign * baseW * 0.6, baseH);
  jawBaseShape.lineTo(-sign * baseW * 0.6, baseH);

  const extrudeSettings = { depth: 10, bevelEnabled: true, bevelSegments: 3, bevelSize: 1.5, bevelThickness: 1.5 };
  const jawGeom = new THREE.ExtrudeGeometry(jawBaseShape, extrudeSettings);
  jawGeom.translate(0, 0, -5);
  const jawMesh = new THREE.Mesh(jawGeom, steelMat);
  jawMesh.castShadow = true;
  jawMesh.receiveShadow = true;
  jawGroup.add(jawMesh);

  const cuttingEdgeGeom = new THREE.BoxGeometry(tipW * 2, 3, 10);
  const cuttingEdge = new THREE.Mesh(cuttingEdgeGeom, darkSteelMat);
  cuttingEdge.position.set(sign * (tipW + 1), length - 4, 0);
  cuttingEdge.castShadow = true;
  jawGroup.add(cuttingEdge);

  const serrationCount = 5;
  for (let i = 0; i < serrationCount; i++) {
    const serGeom = new THREE.BoxGeometry(2, 1, 10);
    const serMat = new THREE.MeshStandardMaterial({ color: 0x1a1a2e, metalness: 0.9, roughness: 0.1 });
    const ser = new THREE.Mesh(serGeom, serMat);
    const t = i / (serrationCount - 1);
    ser.position.set(sign * (tipW + 1 - t * (tipW - 2)), length - 4 - t * 18, 0);
    ser.rotation.z = sign * 0.15;
    ser.castShadow = true;
    jawGroup.add(ser);
  }

  const reinforcementGeom = new THREE.BoxGeometry(baseW * 1.2, 6, 8);
  const reinforcement = new THREE.Mesh(reinforcementGeom, darkSteelMat);
  reinforcement.position.set(0, baseH / 2, 0);
  reinforcement.castShadow = true;
  jawGroup.add(reinforcement);

  const highlightGeom = new THREE.BoxGeometry(baseW * 1.5, 1, 0.5);
  const highlightMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0, roughness: 0.1, transparent: true, opacity: 0.3 });
  const highlight = new THREE.Mesh(highlightGeom, highlightMat);
  highlight.position.set(sign * 2, 4, 5.3);
  jawGroup.add(highlight);

  return jawGroup;
}

function createSteelMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: 0x8899aa,
    metalness: 0.85,
    roughness: 0.25,
    envMapIntensity: 1.2,
  });
}

function createDarkSteelMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: 0x2a2f3a,
    metalness: 0.9,
    roughness: 0.15,
    envMapIntensity: 1.5,
  });
}

function createGripMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: 0x8b1a1a,
    metalness: 0.1,
    roughness: 0.85,
    envMapIntensity: 0.3,
  });
}

function createBoltMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: 0xcccccc,
    metalness: 0.95,
    roughness: 0.1,
    envMapIntensity: 2.0,
  });
}