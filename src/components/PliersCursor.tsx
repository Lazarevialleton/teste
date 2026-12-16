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
  const handleLRef = useRef<THREE.Group | null>(null);
  const handleRRef = useRef<THREE.Group | null>(null);
  const [size, setSize] = useState({ width: 140, height: 280 });

  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const width = 140;
    const height = 280;
    setSize({ width, height });

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.OrthographicCamera(width / -2, width / 2, height / 2, height / -2, 0.1, 1000);
    camera.position.z = 150;
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.3;
    rendererRef.current = renderer;

    container.appendChild(renderer.domElement);

    const pliers = createPliersModel();
    pliersRef.current = pliers;
    scene.add(pliers);

    jawLRef.current = pliers.getObjectByName("jawL") as THREE.Group;
    jawRRef.current = pliers.getObjectByName("jawR") as THREE.Group;
    handleLRef.current = pliers.getObjectByName("handleL") as THREE.Group;
    handleRRef.current = pliers.getObjectByName("handleR") as THREE.Group;

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.5);
    keyLight.position.set(80, 150, 120);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 0.1;
    keyLight.shadow.camera.far = 300;
    keyLight.shadow.camera.left = -120;
    keyLight.shadow.camera.right = 120;
    keyLight.shadow.camera.top = 120;
    keyLight.shadow.camera.bottom = -120;
    keyLight.shadow.bias = -0.001;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x88aaff, 0.5);
    fillLight.position.set(-80, 60, 100);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffeecc, 0.4);
    rimLight.position.set(0, -120, 80);
    scene.add(rimLight);

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(300, 300),
      new THREE.ShadowMaterial({ opacity: 0.18 })
    );
    ground.position.y = -160;
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    let currentBiting: number = biting ? 1 : 0;
    const targetBiting = biting ? 1 : 0;

    const animate = () => {
      if (jawLRef.current && jawRRef.current && handleLRef.current && handleRRef.current) {
        currentBiting += (targetBiting - currentBiting) * 0.22;

        const jawAngle = THREE.MathUtils.lerp(0.65, 0.02, currentBiting);
        jawLRef.current.rotation.z = -jawAngle;
        jawRRef.current.rotation.z = jawAngle;

        const handleAngle = THREE.MathUtils.lerp(0.35, 0.05, currentBiting);
        handleLRef.current.rotation.z = -handleAngle;
        handleRRef.current.rotation.z = handleAngle;

        const handleSpread = THREE.MathUtils.lerp(0, 3, currentBiting);
        handleLRef.current.position.x = THREE.MathUtils.lerp(-2, -2 + handleSpread, currentBiting);
        handleRRef.current.position.x = THREE.MathUtils.lerp(2, 2 - handleSpread, currentBiting);
        handleLRef.current.position.y = THREE.MathUtils.lerp(0, -2, currentBiting);
        handleRRef.current.position.y = THREE.MathUtils.lerp(0, -2, currentBiting);
      }

      pliersRef.current?.rotation.set(0, 0, -0.52);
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
        const width = 140;
        const height = 280;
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
        transform: `translate(-${size.width / 2}px, -${size.height * 0.88}px)`,
      }}
      aria-hidden="true"
    />
  );
}

function createPliersModel(): THREE.Group {
  const group = new THREE.Group();
  group.name = "pliers";

  const redHandleMaterial = createRedHandleMaterial();
  const blackGripMaterial = createBlackGripMaterial();
  const steelMaterial = createSteelMaterial();
  const darkSteelMaterial = createDarkSteelMaterial();
  const boltMaterial = createBoltMaterial();
  const cuttingEdgeMaterial = createCuttingEdgeMaterial();

  const handleLength = 155;
  const handleWidth = 10;
  const handleThickness = 6;
  const headWidth = 28;
  const headHeight = 22;
  const jawLength = 38;

  const leftHandle = createBoltCutterHandle(
    true,
    handleLength,
    handleWidth,
    handleThickness,
    redHandleMaterial,
    blackGripMaterial,
    steelMaterial
  );
  leftHandle.name = "handleL";
  leftHandle.position.set(-headWidth / 2 - 1, -handleLength / 2 + 12, 0);
  leftHandle.rotation.z = -0.35;
  group.add(leftHandle);

  const rightHandle = createBoltCutterHandle(
    false,
    handleLength,
    handleWidth,
    handleThickness,
    redHandleMaterial,
    blackGripMaterial,
    steelMaterial
  );
  rightHandle.name = "handleR";
  rightHandle.position.set(headWidth / 2 + 1, -handleLength / 2 + 12, 0);
  rightHandle.rotation.z = 0.35;
  group.add(rightHandle);

  const pivot = createPivot(headWidth, headHeight, steelMaterial, boltMaterial, darkSteelMaterial);
  pivot.position.set(0, 10, 0);
  group.add(pivot);

  const jawL = createBoltCutterJaw(
    true,
    jawLength,
    headWidth,
    headHeight,
    steelMaterial,
    darkSteelMaterial,
    cuttingEdgeMaterial
  );
  jawL.name = "jawL";
  jawL.position.set(-headWidth / 2, 10, 0);
  jawL.rotation.z = -0.65;
  const jawLGroup = new THREE.Group();
  jawLGroup.name = "jawL";
  jawLGroup.add(jawL);
  group.add(jawLGroup);

  const jawR = createBoltCutterJaw(
    false,
    jawLength,
    headWidth,
    headHeight,
    steelMaterial,
    darkSteelMaterial,
    cuttingEdgeMaterial
  );
  jawR.name = "jawR";
  jawR.position.set(headWidth / 2, 10, 0);
  jawR.rotation.z = 0.65;
  const jawRGroup = new THREE.Group();
  jawRGroup.name = "jawR";
  jawRGroup.add(jawR);
  group.add(jawRGroup);

  return group;
}

function createBoltCutterHandle(
  isLeft: boolean,
  length: number,
  width: number,
  thickness: number,
  redMat: THREE.MeshStandardMaterial,
  blackGripMat: THREE.MeshStandardMaterial,
  steelMat: THREE.MeshStandardMaterial
): THREE.Group {
  const handleGroup = new THREE.Group();

  const handleShape = new THREE.Shape();
  const r = thickness / 2;
  const w = width / 2;
  handleShape.moveTo(-w + r, -length / 2);
  handleShape.lineTo(w - r, -length / 2);
  handleShape.quadraticCurveTo(w, -length / 2, w, -length / 2 + r);
  handleShape.lineTo(w, length / 2 - r - 12);
  handleShape.quadraticCurveTo(w, length / 2 - 12, w - r, length / 2 - 12);
  handleShape.lineTo(-w + r, length / 2 - 12);
  handleShape.quadraticCurveTo(-w, length / 2 - 12, -w, length / 2 - r - 12);
  handleShape.lineTo(-w, -length / 2 + r);
  handleShape.quadraticCurveTo(-w, -length / 2, -w + r, -length / 2);

  const extrudeSettings = { depth: thickness, bevelEnabled: true, bevelSegments: 4, bevelSize: 1, bevelThickness: 1 };
  const handleGeom = new THREE.ExtrudeGeometry(handleShape, extrudeSettings);
  handleGeom.translate(0, 0, -thickness / 2);
  const handleMesh = new THREE.Mesh(handleGeom, redMat);
  handleMesh.castShadow = true;
  handleMesh.receiveShadow = true;
  handleGroup.add(handleMesh);

  const gripStart = length / 2 - 35;
  const gripShape = new THREE.Shape();
  const gr = (thickness - 1) / 2;
  const gw = (width - 2) / 2;
  gripShape.moveTo(-gw + gr, gripStart);
  gripShape.lineTo(gw - gr, gripStart);
  gripShape.quadraticCurveTo(gw, gripStart, gw, gripStart + gr);
  gripShape.lineTo(gw, length / 2 - 10);
  gripShape.quadraticCurveTo(gw, length / 2 - 10 + gr, gw - gr, length / 2 - 10 + gr);
  gripShape.lineTo(-gw + gr, length / 2 - 10 + gr);
  gripShape.quadraticCurveTo(-gw, length / 2 - 10 + gr, -gw, length / 2 - 10);
  gripShape.lineTo(-gw, gripStart + gr);
  gripShape.quadraticCurveTo(-gw, gripStart, -gw + gr, gripStart);

  const gripGeom = new THREE.ExtrudeGeometry(gripShape, { depth: thickness - 0.5, bevelEnabled: true, bevelSegments: 3, bevelSize: 0.6, bevelThickness: 0.6 });
  gripGeom.translate(0, 0, -thickness / 2 + 0.25);
  const gripMesh = new THREE.Mesh(gripGeom, blackGripMat);
  gripMesh.castShadow = true;
  handleGroup.add(gripMesh);

  const grooveCount = 8;
  for (let i = 0; i < grooveCount; i++) {
    const t = i / (grooveCount - 1);
    const y = gripStart + t * 25;
    const grooveGeom = new THREE.BoxGeometry(width - 3, 1.2, 0.4);
    const grooveMat = new THREE.MeshStandardMaterial({
      color: 0x0a0a0a,
      metalness: 0.3,
      roughness: 0.7,
    });
    const groove = new THREE.Mesh(grooveGeom, grooveMat);
    groove.position.set(0, y, thickness / 2 + 0.2);
    groove.castShadow = true;
    handleGroup.add(groove);
  }

  const endCapGeom = new THREE.CylinderGeometry(width / 2 - 0.5, width / 2 - 0.5, 4, 16);
  const endCap = new THREE.Mesh(endCapGeom, steelMat);
  endCap.position.set(0, length / 2 - 8, 0);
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

  const baseGeom = new THREE.CylinderGeometry(headWidth / 2 + 4, headWidth / 2 + 4, headHeight, 24);
  const base = new THREE.Mesh(baseGeom, steelMat);
  base.position.y = headHeight / 2;
  base.castShadow = true;
  base.receiveShadow = true;
  pivotGroup.add(base);

  const recessGeom = new THREE.CylinderGeometry(headWidth / 2 - 3, headWidth / 2 - 3, headHeight + 2, 24);
  const recess = new THREE.Mesh(recessGeom, darkSteelMat);
  recess.position.y = headHeight / 2;
  pivotGroup.add(recess);

  const boltGeom = new THREE.CylinderGeometry(8, 8, headHeight + 3, 16);
  const bolt = new THREE.Mesh(boltGeom, boltMat);
  bolt.position.y = headHeight / 2;
  bolt.castShadow = true;
  pivotGroup.add(bolt);

  const boltHeadGeom = new THREE.CylinderGeometry(12, 10, 5, 16);
  const boltHead = new THREE.Mesh(boltHeadGeom, boltMat);
  boltHead.position.y = headHeight + 4;
  boltHead.castShadow = true;
  pivotGroup.add(boltHead);

  const boltNutGeom = new THREE.CylinderGeometry(11, 11, 4, 12);
  const boltNut = new THREE.Mesh(boltNutGeom, darkSteelMat);
  boltNut.position.y = -2;
  pivotGroup.add(boltNut);

  const pinGeom = new THREE.CylinderGeometry(2.5, 2.5, headWidth + 12, 12);
  const pinMat = new THREE.MeshStandardMaterial({ color: 0x4a4a5a, metalness: 0.9, roughness: 0.2 });
  const pin = new THREE.Mesh(pinGeom, pinMat);
  pin.position.set(headWidth / 2 + 1, headHeight / 2, 0);
  pin.rotation.z = Math.PI / 2;
  pin.castShadow = true;
  pivotGroup.add(pin);

  const pin2 = pin.clone();
  pin2.position.x = -headWidth / 2 - 1;
  pivotGroup.add(pin2);

  return pivotGroup;
}

function createBoltCutterJaw(
  isLeft: boolean,
  length: number,
  headWidth: number,
  headHeight: number,
  steelMat: THREE.MeshStandardMaterial,
  darkSteelMat: THREE.MeshStandardMaterial,
  cuttingEdgeMat: THREE.MeshStandardMaterial
): THREE.Group {
  const jawGroup = new THREE.Group();
  const sign = isLeft ? -1 : 1;

  const jawBaseShape = new THREE.Shape();
  const baseW = headWidth / 2;
  const tipW = 5;
  const baseH = headHeight;
  jawBaseShape.moveTo(-baseW, 0);
  jawBaseShape.lineTo(baseW, 0);
  jawBaseShape.lineTo(sign * tipW, length);
  jawBaseShape.lineTo(sign * tipW, length - 6);
  jawBaseShape.lineTo(sign * baseW * 0.55, baseH);
  jawBaseShape.lineTo(-sign * baseW * 0.55, baseH);

  const extrudeSettings = { depth: 9, bevelEnabled: true, bevelSegments: 3, bevelSize: 1.2, bevelThickness: 1.2 };
  const jawGeom = new THREE.ExtrudeGeometry(jawBaseShape, extrudeSettings);
  jawGeom.translate(0, 0, -4.5);
  const jawMesh = new THREE.Mesh(jawGeom, steelMat);
  jawMesh.castShadow = true;
  jawMesh.receiveShadow = true;
  jawGroup.add(jawMesh);

  const cuttingEdgeGeom = new THREE.BoxGeometry(tipW * 2, 2.5, 9);
  const cuttingEdge = new THREE.Mesh(cuttingEdgeGeom, cuttingEdgeMat);
  cuttingEdge.position.set(sign * (tipW + 0.5), length - 3, 0);
  cuttingEdge.castShadow = true;
  jawGroup.add(cuttingEdge);

  const serrationCount = 4;
  for (let i = 0; i < serrationCount; i++) {
    const serGeom = new THREE.BoxGeometry(1.5, 1, 9);
    const serMat = new THREE.MeshStandardMaterial({ color: 0x151515, metalness: 0.95, roughness: 0.1 });
    const ser = new THREE.Mesh(serGeom, serMat);
    const t = i / (serrationCount - 1);
    ser.position.set(sign * (tipW + 0.5 - t * (tipW - 1.5)), length - 3 - t * 16, 0);
    ser.rotation.z = sign * 0.12;
    ser.castShadow = true;
    jawGroup.add(ser);
  }

  const reinforcementGeom = new THREE.BoxGeometry(baseW * 1.1, 5, 7);
  const reinforcement = new THREE.Mesh(reinforcementGeom, darkSteelMat);
  reinforcement.position.set(0, baseH / 2, 0);
  reinforcement.castShadow = true;
  jawGroup.add(reinforcement);

  const highlightGeom = new THREE.BoxGeometry(baseW * 1.3, 0.8, 0.3);
  const highlightMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0, roughness: 0.1, transparent: true, opacity: 0.25 });
  const highlight = new THREE.Mesh(highlightGeom, highlightMat);
  highlight.position.set(sign * 1.5, 3, 4.65);
  jawGroup.add(highlight);

  return jawGroup;
}

function createRedHandleMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: 0xc82020,
    metalness: 0.15,
    roughness: 0.75,
    envMapIntensity: 0.5,
  });
}

function createBlackGripMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: 0x1a1a1a,
    metalness: 0.2,
    roughness: 0.85,
    envMapIntensity: 0.3,
  });
}

function createSteelMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: 0x7a8a9a,
    metalness: 0.88,
    roughness: 0.22,
    envMapIntensity: 1.4,
  });
}

function createDarkSteelMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: 0x22252a,
    metalness: 0.92,
    roughness: 0.12,
    envMapIntensity: 1.6,
  });
}

function createBoltMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: 0xdddddd,
    metalness: 0.96,
    roughness: 0.08,
    envMapIntensity: 2.2,
  });
}

function createCuttingEdgeMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: 0x181818,
    metalness: 0.98,
    roughness: 0.05,
    envMapIntensity: 2.0,
  });
}