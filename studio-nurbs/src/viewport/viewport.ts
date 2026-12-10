import * as THREE from "three/webgpu";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { ViewName } from "../input/localCommands";
import type { EntityMesh } from "../kernel/types";

/** Directions de caméra (repère véhicule : X arrière, Y gauche, Z haut). */
const VIEWS: Record<ViewName, [number, number, number]> = {
  profil: [0, -1, 0.05],
  face: [-1, 0, 0.1],
  arriere: [1, 0, 0.1],
  dessus: [0, 0, 1],
  "trois-quarts avant": [-0.8, -0.7, 0.45],
  "trois-quarts arriere": [0.8, -0.7, 0.45],
};

/**
 * Vue 3D plein écran, rendu WebGPU, éclairage studio avec reflets réalistes par
 * défaut : les designers jugent les formes à leurs reflets.
 */
export class Viewport {
  readonly renderer: THREE.WebGPURenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(30, 1, 1, 200_000);
  readonly controls: OrbitControls;
  private readonly content = new THREE.Group();
  private readonly paint = new THREE.MeshPhysicalNodeMaterial({
    color: 0x9aa3ad,
    metalness: 0.1,
    roughness: 0.18,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    side: THREE.DoubleSide,
  });
  private readonly curveMaterial = new THREE.LineBasicNodeMaterial({ color: 0xffb020 });
  private readonly edgeMaterial = new THREE.LineBasicNodeMaterial({ color: 0x20262e });

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGPURenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    THREE.Object3D.DEFAULT_UP.set(0, 0, 1);
    this.camera.up.set(0, 0, 1);
    this.scene.background = new THREE.Color(0xe9ebee);
    this.scene.add(this.content);
    this.controls = new OrbitControls(this.camera, canvas);
    // Le stylet dessine ; la navigation se fait au bouton droit / molette / deux doigts.
    this.controls.mouseButtons = { LEFT: null, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
    this.controls.enableDamping = true;
    this.setView("trois-quarts avant");
  }

  async init(): Promise<void> {
    await this.renderer.init();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
    new ResizeObserver(() => this.resize()).observe(this.canvas);
    this.resize();
    this.renderer.setAnimationLoop(() => {
      this.controls.update();
      this.renderer.render(this.scene, this.camera);
    });
  }

  /** Remplace le contenu affiché par les maillages fournis par le noyau. */
  setMeshes(meshes: readonly EntityMesh[]): void {
    for (const child of [...this.content.children]) {
      this.content.remove(child);
      child.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    }
    for (const m of meshes) {
      if (m.indices.length > 0) {
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(m.positions, 3));
        g.setAttribute("normal", new THREE.BufferAttribute(m.normals, 3));
        g.setIndex(new THREE.BufferAttribute(m.indices, 1));
        const mesh = new THREE.Mesh(g, this.paint);
        mesh.name = m.id;
        this.content.add(mesh);
      }
      for (const line of m.lines) {
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(line, 3));
        this.content.add(new THREE.Line(g, m.kind === "courbe" ? this.curveMaterial : this.edgeMaterial));
      }
    }
  }

  setView(view: ViewName): void {
    const box = new THREE.Box3().setFromObject(this.content);
    const center = box.isEmpty() ? new THREE.Vector3() : box.getCenter(new THREE.Vector3());
    const radius = box.isEmpty() ? 2000 : box.getBoundingSphere(new THREE.Sphere()).radius;
    const dir = new THREE.Vector3(...VIEWS[view]).normalize();
    const dist = radius / Math.sin(THREE.MathUtils.degToRad(this.camera.fov / 2)) * 1.1;
    this.camera.position.copy(center).addScaledVector(dir, dist);
    this.controls.target.copy(center);
    this.camera.lookAt(center);
  }

  /** Capture basse résolution (PNG base64) pour la boucle de vérification visuelle. */
  async capture(width = 512): Promise<string> {
    await this.renderer.renderAsync(this.scene, this.camera);
    const ratio = this.canvas.height / this.canvas.width || 1;
    const out = document.createElement("canvas");
    out.width = width;
    out.height = Math.round(width * ratio);
    out.getContext("2d")!.drawImage(this.canvas, 0, 0, out.width, out.height);
    return out.toDataURL("image/png").split(",")[1]!;
  }

  private resize(): void {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (w === 0 || h === 0) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }
}
