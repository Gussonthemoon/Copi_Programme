import * as THREE from "three/webgpu";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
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
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();
  private readonly floor: THREE.Mesh;
  private readonly paint = new THREE.MeshPhysicalNodeMaterial({
    color: 0xb9c0c8,
    metalness: 0.55,
    roughness: 0.3,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    side: THREE.DoubleSide,
  });
  private readonly curveMaterial = new THREE.LineBasicNodeMaterial({ color: 0x7fd6ff });
  private readonly edgeMaterial = new THREE.LineBasicNodeMaterial({ color: 0x55606c });

  constructor(private readonly canvas: HTMLCanvasElement) {
    // `?webgl` force le rendu WebGL2 (machines sans WebGPU, tests automatisés).
    const forceWebGL = new URLSearchParams(location.search).has("webgl");
    this.renderer = new THREE.WebGPURenderer({ canvas, antialias: true, alpha: true, forceWebGL });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.setClearColor(0x000000, 0); // fond dégradé dessiné en CSS
    THREE.Object3D.DEFAULT_UP.set(0, 0, 1);
    this.camera.up.set(0, 0, 1);
    this.floor = contactShadow();
    this.scene.add(this.content, this.floor);
    this.controls = new OrbitControls(this.camera, canvas);
    // Le stylet dessine ; la navigation se fait au bouton droit / molette / deux doigts.
    this.controls.mouseButtons = { LEFT: null, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
    this.controls.enableDamping = true;
    this.setView("trois-quarts avant");
  }

  async init(): Promise<void> {
    await this.renderer.init();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(studioEnvironment(), 0.02).texture;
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
    // Ombre de contact posée sous la maquette (hors du contenu : ni visée, ni cadrage).
    const box = new THREE.Box3().setFromObject(this.content);
    this.floor.visible = !box.isEmpty();
    if (!box.isEmpty()) {
      const size = box.getSize(new THREE.Vector3());
      const c = box.getCenter(new THREE.Vector3());
      this.floor.position.set(c.x, c.y, box.min.z - Math.max(size.z * 0.05, 1));
      this.floor.scale.set(size.x * 1.6 + 1, size.y * 1.6 + 1, 1);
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

  /**
   * Projette un point écran dans la scène : sur la surface visée si le rayon en
   * touche une, sinon sur le plan passant par le centre de vue, face à la caméra.
   */
  project(clientX: number, clientY: number): { p: [number, number, number]; entityId?: string } {
    const r = this.canvas.getBoundingClientRect();
    this.pointer.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const meshes = this.content.children.filter((c): c is THREE.Mesh => (c as THREE.Mesh).isMesh === true);
    const hit = this.raycaster.intersectObjects(meshes, false)[0];
    if (hit) return { p: hit.point.toArray() as [number, number, number], entityId: hit.object.name };
    const normal = this.camera.getWorldDirection(new THREE.Vector3());
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(normal, this.controls.target);
    const out = new THREE.Vector3();
    return { p: (this.raycaster.ray.intersectPlane(plane, out) ?? this.controls.target.clone()).toArray() as [number, number, number] };
  }

  /**
   * Capture JPEG basse résolution pour Claude (vérification visuelle) ou pour
   * une vignette. Avec `view`, la caméra est déplacée le temps de la capture.
   */
  async capture(width: number, view?: ViewName): Promise<{ label: string; base64: string }> {
    const saved = { pos: this.camera.position.clone(), target: this.controls.target.clone() };
    if (view) this.setView(view);
    await this.renderer.renderAsync(this.scene, this.camera);
    const ratio = this.canvas.height / this.canvas.width || 0.75;
    const out = document.createElement("canvas");
    out.width = width;
    out.height = Math.round(width * ratio);
    const ctx = out.getContext("2d")!;
    ctx.fillStyle = "#1b1f25"; // le fond CSS n'est pas dans le canevas WebGPU
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(this.canvas, 0, 0, out.width, out.height);
    if (view) {
      this.camera.position.copy(saved.pos);
      this.controls.target.copy(saved.target);
      this.camera.lookAt(saved.target);
    }
    return { label: view ?? "vue courante", base64: out.toDataURL("image/jpeg", 0.8).split(",")[1]! };
  }

  private resize(): void {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (w === 0 || h === 0) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }
}

/**
 * Studio de présentation : pièce sombre, grande softbox zénithale et deux
 * bandes lumineuses latérales qui dessinent des reflets nets et lisibles.
 */
function studioEnvironment(): THREE.Scene {
  const env = new THREE.Scene();
  const room = new THREE.Mesh(
    new THREE.SphereGeometry(50, 32, 16),
    new THREE.MeshBasicNodeMaterial({ color: 0x14171c, side: THREE.BackSide }),
  );
  env.add(room);
  const light = (w: number, h: number, intensity: number, pos: [number, number, number], target: [number, number, number]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }));
    (m.material as THREE.MeshBasicNodeMaterial).color.setScalar(intensity);
    m.position.set(...pos);
    m.lookAt(...target);
    env.add(m);
  };
  light(30, 14, 5, [0, 0, 22], [0, 0, 0]); // softbox zénithale
  light(40, 1.6, 7, [0, -24, 6], [0, 0, 6]); // bande latérale gauche
  light(40, 1.6, 7, [0, 24, 6], [0, 0, 6]); // bande latérale droite
  light(10, 8, 2.5, [-26, 0, 10], [0, 0, 0]); // face avant, plus douce
  // Sol gris moyen : reflet bas discret, comme sur un plateau de présentation.
  const ground = new THREE.Mesh(new THREE.CircleGeometry(48, 32), new THREE.MeshBasicNodeMaterial({ color: 0x2a2f36 }));
  ground.position.z = -8;
  env.add(ground);
  return env;
}

/** Disque d'ombre douce au sol (dégradé radial, sans calcul d'ombres portées). */
function contactShadow(): THREE.Mesh {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, "rgb(0 0 0 / 0.55)");
  grad.addColorStop(0.45, "rgb(0 0 0 / 0.3)");
  grad.addColorStop(1, "rgb(0 0 0 / 0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicNodeMaterial({ map: tex, transparent: true, depthWrite: false }),
  );
  mesh.renderOrder = -1;
  mesh.visible = false;
  return mesh;
}
