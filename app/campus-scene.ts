import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { campusModel, story } from "./campus-model";
import {
  accessView,
  footprint,
  entranceX,
  gatePoint,
  gateYaw,
  places,
  rooms,
  type View,
  type Room,
} from "./campus";

const pi = Math.PI;
// Yaw and elevation in radians for each landmark's arrival view.
const landmarkAngles: Record<number, [number, number]> = {
  0: [-0.19, 0.81],
  1: [0, 0.49],
  2: [0.12, 0.235],
  3: [0.31, 0.32],
  4: [0.55, 0.65],
  5: [pi / 2, 1.13],
  6: [gateYaw, 1.15],
  26: [-0.35, 0.89],
  28: [0.35, 0.92],
  7: [1.16, 0.45],
  10: [1.32, 0.65],
  18: [0, 0.65],
  19: [0, 0.65],
};
// Each eye-level preset starts with the lens at the orbit target. Moving
// the target then translates the eye while rotation looks around in place.
type Station = {
  eye: [number, number, number];
  aim: [number, number, number];
  fov: number;
};
function gateEye(u: number, h: number, v: number): Station["eye"] {
  const [x, z] = gatePoint(u, v);
  return [x, h, z];
}
const stations: Partial<Record<number, Station>> = {
  5: { eye: [-36.6, 1.73, 8.2], aim: [-49, 1.9, 7.6], fov: 78 },
  28: { eye: [entranceX, 1.74, 24.8], aim: [entranceX, 1.95, 12], fov: 64 },
  13: { eye: gateEye(16, 1.78, 0.47), aim: gateEye(9.3, 1.81, 1.64), fov: 52 },
  14: { eye: [61, 1.71, 44.9], aim: [75, 1.82, 40.7], fov: 54 },
  19: { eye: [3.15, 1.75, 9.13], aim: [3, 2.52, -8], fov: 63 },
  21: {
    eye: gateEye(20.4, 1.75, 0.3),
    aim: gateEye(14.8, 1.59, 4.48),
    fov: 56,
  },
  22: { eye: [-78.4, 1.83, 39.7], aim: [-69, 1.66, 41.45], fov: 57 },
  23: { eye: [1.54, 1.72, -21], aim: [19, 1.71, -21], fov: 56 },
  24: { eye: [30.7, 1.76, -4.86], aim: [26.6, 2.16, -11.5], fov: 54 },
  27: { eye: [3, 1.73, -14.2], aim: [3, 1.67, -26], fov: 48 },
  29: {
    eye: gateEye(5.6, 1.8, -0.61),
    aim: gateEye(2.48, 1.59, 0.96),
    fov: 63,
  },
  25: { eye: [39, 1.77, 35.7], aim: [51, 4.7, 23], fov: 60 },
};

function disposeTree(root: T.Object3D) {
  const geometries = new Set<T.BufferGeometry>(),
    materials = new Set<T.Material>();
  root.traverse((item) => {
    if (item instanceof T.InstancedMesh) item.dispose();
    if (item instanceof T.Mesh) {
      geometries.add(item.geometry);
      materials.add(item.material);
    }
  });
  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => {
    if ("map" in m && m.map instanceof T.Texture) m.map.dispose();
    m.dispose();
  });
}

function cutaway({ place, floor, room }: View) {
  const overlay = new T.Group();
  // Top-down readable room numbers and partitions on the exposed floor slab.
  for (const r of rooms.filter(
    (a) => a.building === place && a.floor === floor,
  )) {
    const { x, z, w, d } = footprint(r);
    const selected = r.id === room?.id;
    const cv = document.createElement("canvas");
    cv.width = 384;
    cv.height = Math.max(32, Math.min(640, (384 * d) / w));
    const ctx = cv.getContext("2d")!;
    ctx.fillStyle = selected ? "#006961" : !r.code ? "#ccd9df" : "#fff3d7";
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = selected ? "white" : "#152d48";
    ctx.font = "bold " + Math.min(112, cv.height * 0.62) + "px sans-serif";
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    if (!r.code && d > w * 1.6) {
      ctx.translate(192, cv.height / 2);
      ctx.rotate(-pi / 2);
      ctx.font = "bold 126px sans-serif";
      ctx.fillText(r.name, 0, 0, cv.height * 0.92);
    } else
      ctx.fillText(r.code || r.name.split(" ")[0], 192, cv.height * 0.53, 334);
    const texture = new T.CanvasTexture(cv);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 4;
    const h = selected ? 1.5 : 0.65;
    const base = new T.Mesh(
      new T.BoxGeometry(w, h, d),
      new T.MeshLambertMaterial({ color: selected ? 0x06e0bd : 0x546e7b }),
    );
    base.position.set(x, floor * story + 0.52 + h / 2, z);
    const surface = new T.Mesh(
      new T.PlaneGeometry(w - 0.2, d - 0.2),
      new T.MeshBasicMaterial({ map: texture }),
    );
    surface.rotation.x = -pi / 2;
    surface.position.set(x, floor * story + 0.53 + h, z);
    surface.userData.room = r;
    overlay.add(base, surface);
  }
  return overlay;
}
type Action = "in" | "out" | "reset" | "top" | "left" | "right" | "street";
export type SceneController = ReturnType<typeof createCampus>;
export function createCampus(
  canvas: HTMLCanvasElement,
  labels: HTMLElement,
  choose: (n: number, r?: Room) => void,
  fail: () => void,
  onPerspective?: (mode: "map" | "ground" | "above") => void,
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  // Software WebGL can take seconds to rasterize the shadow atlas.
  // Keep contact shadows but skip the extra geometry pass on these devices.
  const gl = renderer.getContext();
  const debug = gl.getExtension("WEBGL_debug_renderer_info");
  const software =
    !!debug &&
    /swiftshader|llvmpipe|software rasterizer/i.test(
      gl.getParameter(debug.UNMASKED_RENDERER_WEBGL),
    );
  renderer.shadowMap.enabled = !software;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, software ? 1 : 1.75),
  );
  const camera = new T.PerspectiveCamera(31, 1, 0.6, 1800);
  const lens = new T.PerspectiveCamera(60, 1, 0.04, 1500);
  let station: Station | undefined;
  const controls = new OrbitControls(camera, canvas);
  const smoothDrag =
    !software && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Pan in screen axes so a vertical drag still works near the horizon.
  controls.screenSpacePanning = true;
  controls.dampingFactor = 0.26;
  let pan = true;
  function updateDamping() {
    // The map should stop at the finger. Only rotation gets inertia.
    controls.enableDamping = smoothDrag && !pan && !tween;
  }
  function setPan(active: boolean) {
    pan = active;
    updateDamping();
    controls.touches.ONE = active ? T.TOUCH.PAN : T.TOUCH.ROTATE;
    controls.mouseButtons.LEFT = active ? T.MOUSE.PAN : T.MOUSE.ROTATE;
    controls.mouseButtons.RIGHT = active ? T.MOUSE.ROTATE : T.MOUSE.PAN;
  }
  controls.maxPolarAngle = pi * 0.483;
  controls.minPolarAngle = 0.004;
  controls.minDistance = 11;
  controls.maxDistance = 940;
  controls.zoomSpeed = 0.96;

  const scene = new T.Scene();
  scene.fog = new T.FogExp2(0xd5eaf0, 0.00051);
  const {
    model,
    buildings,
    hallRoof,
    pedestrianRoute,
    overlay: roads,
  } = campusModel();
  const sky = new T.Mesh(
    new T.SphereGeometry(670, 24, 12),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying float altitude;
      void main(){ altitude=normalize(position).y;
        gl_Position=projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `varying float altitude;
      void main(){ vec3 horizon=vec3(.84,.75,.66);
        vec3 sky=mix(horizon,vec3(.27,.50,.86),smoothstep(-.07,.36,altitude));
        gl_FragColor=vec4(mix(sky,vec3(.035,.105,.27),smoothstep(.29,1.,altitude)),1.);
        #include <colorspace_fragment>
      }`,
    }),
  );
  sky.renderOrder = -1;
  scene.add(sky);
  const sun = new T.DirectionalLight(0xfff5e8, 2.48);
  sun.position.set(-135, 165, 112);
  const light = new T.HemisphereLight(0xe0f3ff, 0xffe1d7, 1.46);
  const shadow = sun.shadow;
  Object.assign(shadow.camera, {
    left: -206,
    right: 206,
    top: 158,
    bottom: -158,
    near: 2,
    far: 515,
  });
  shadow.mapSize.set(2048, 2048);
  shadow.normalBias = 0.14;
  shadow.bias = -0.00023;
  sun.castShadow = true;
  scene.add(model, light, sun);
  const fill = new T.DirectionalLight(0xdfefff, 0.36);
  fill.position.set(1, 1, -2);
  scene.add(fill);
  let street = false,
    width = 0,
    height = 0,
    frame = 0,
    tween = 0,
    overlay: T.Group | undefined;
  let view: View = { place: 0, floor: 0 };
  let moved = false;
  setPan(true);
  const project = (x: number, y: number, z: number) =>
    new T.Vector3(x, y, z).project(camera);
  function pinLabels() {
    const occupied: number[][] = [];
    const walking = view.place === 28;
    for (const el of Array.from(labels.children) as HTMLElement[]) {
      const index = Number(el.dataset.place);
      const selected = index === view.place;
      const pos = places[index];
      const v = project(pos.x, pos.y, pos.z);
      // Stagger the scanner above the path and the two buildings below it.
      const offset = walking ? (index === 29 ? -14 : 35) : width < 600 ? 13 : 0;
      const w = el.offsetWidth / 2 || 40;
      const toolEdge = width - (width < 600 ? 49 : 64);
      let x = ((v.x + 1) * width) / 2;
      const y = ((1 - v.y) * height) / 2 + offset;
      if (walking && width < 600) {
        if (index === 29) x += 7;
        if (index === 13 && width < 340) x -= 13;
        // Keep the marker on the gazebo, clear of the right-hand controls.
        if (index === 21) x -= T.MathUtils.clamp(x + w - toolEdge + 1, 0, 24);
      }
      const visible =
        !street &&
        !station &&
        view.place !== 5 &&
        (walking
          ? [13, 21, 29].includes(index)
          : view.place === accessView
            ? [3, 7, 13, 14, 17].includes(index)
            : !view.place || selected) &&
        !view.room &&
        !view.floor &&
        (selected ||
          view.place === accessView ||
          index <= 7 ||
          camera.position.distanceTo(controls.target) < 266) &&
        index !== accessView &&
        v.z < 1 &&
        v.z > 0 &&
        x > w &&
        x < width - w &&
        !(
          x + w > toolEdge &&
          y > height * 0.5 - 145 &&
          y < height * 0.5 + 170
        ) &&
        y > 45 &&
        y < height &&
        !occupied.some(
          ([x1, y1, w1]) =>
            Math.abs(x - x1) < w + w1 + 5 &&
            Math.abs(y - y1) < (width < 600 ? 38 : 46),
        );
      el.style.visibility = visible ? "visible" : "hidden";
      if (visible) {
        el.style.transform =
          "translate(" +
          Math.round(x) +
          "px," +
          Math.round(y) +
          "px) translate(-50%,-100%)";
        occupied.push([x, y, w]);
      }
    }
  }
  function draw() {
    frame = 0;
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    if (controls.enableDamping && !tween) controls.update();
    // Keep the lens above the ground when dragging up or zooming in.
    const eyeHeight = station ? controls.target.y : camera.position.y;
    if (eyeHeight < 0.7) {
      const lift = 0.7 - eyeHeight;
      controls.target.y += lift;
      camera.position.y += lift;
    }
    pedestrianRoute.visible = !street && [6, 28].includes(view.place);
    sky.visible = !!station;
    sun.intensity = station ? 1.29 : 2.48;
    light.intensity = station ? 1.04 : 1.46;
    if (station) {
      sky.position.copy(controls.target);
      lens.position.copy(controls.target);
      lens.quaternion.copy(camera.quaternion);
      lens.aspect = camera.aspect;
      lens.fov = T.MathUtils.clamp(
        station.fov +
          Math.max(0, 1.4 - camera.aspect) * 42 +
          36 * Math.log(camera.position.distanceTo(controls.target) / 20),
        26,
        108,
      );
      lens.updateProjectionMatrix();
    }
    renderer.render(scene, station ? lens : camera);
    pinLabels();
  }
  function queue() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function stop() {
    cancelAnimationFrame(tween);
    tween = 0;
    updateDamping();
  }
  function move(
    center: T.Vector3,
    dist: number,
    yaw: number,
    elevation: number,
    snap = false,
  ) {
    stop();
    // Discard remaining drag inertia before a camera preset takes over.
    controls.enableDamping = false;
    controls.update();
    const initial = controls.target.clone(),
      from = new T.Spherical().setFromVector3(
        camera.position.clone().sub(initial),
      );
    const delta = Math.atan2(
      Math.sin(yaw - from.theta),
      Math.cos(yaw - from.theta),
    );
    const duration =
      snap || matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 630;
    const start = performance.now();
    function step() {
      const t = duration
        ? Math.min(1, (performance.now() - start) / duration)
        : 1;
      const f = t * t * (3 - 2 * t);
      controls.target.lerpVectors(initial, center, f);
      camera.position
        .setFromSphericalCoords(
          from.radius + (dist - from.radius) * f,
          from.phi + (pi / 2 - elevation - from.phi) * f,
          from.theta + delta * f,
        )
        .add(controls.target);
      controls.update();
      queue();
      if (t < 1) tween = requestAnimationFrame(step);
      else {
        tween = 0;
        updateDamping();
      }
    }
    step();
  }
  function go(action: Action = "reset", snap = false, overview = false) {
    if (!width || !height) return;
    moved = !overview && action !== "reset" && action !== "street";
    const { place, floor } = view;
    const room = view.room?.areaOnly ? undefined : view.room;
    const sph = new T.Spherical().setFromVector3(
      camera.position.clone().sub(controls.target),
    );
    if (action === "street" || action === "reset" || action === "top") {
      station = action === "reset" && !floor ? stations[place] : undefined;
      if (place === 5) {
        hallRoof.visible = !!station;
        renderer.shadowMap.needsUpdate = true;
      }
      onPerspective?.(
        station
          ? "ground"
          : action === "top" && !floor && stations[place]
            ? "above"
            : "map",
      );
      controls.maxPolarAngle = pi * (station ? 0.82 : 0.483);
      controls.minPolarAngle = station ? 0.36 : 0.004;
      controls.minDistance = station ? 6 : 11;
      controls.maxDistance = station ? 60 : 940;
      // Eye-level views use a virtual orbit radius of 20. Smaller steps
      // keep narrow corridors easy to explore.
      controls.panSpeed = station ? 0.2 : 1;
      controls.keyPanSpeed = station ? 6 : 32;
      controls.rotateSpeed =
        (station ? -0.23 : 0.29) *
        Math.min(1.32, height / Math.min(width, height));
      if (station) {
        street = false;
        const eye = new T.Vector3(...station.eye);
        const look = new T.Spherical().setFromVector3(
          eye.clone().sub(new T.Vector3(...station.aim)),
        );
        move(eye, 20, look.theta, pi / 2 - look.phi, true);
        return;
      }
    }
    if (action === "street") {
      street = true;
      camera.fov = width / height < 1 ? 68 : 54;
      camera.updateProjectionMatrix();
      move(
        new T.Vector3(53, 9, -4),
        width / height < 1 ? 78 : 66,
        0.085,
        0.01,
        snap,
      );
      return;
    }
    if (action !== "reset" && action !== "top") {
      const az = action === "left" ? -0.52 : action === "right" ? 0.52 : 0;
      move(
        controls.target.clone(),
        sph.radius * (action === "in" ? 0.68 : action === "out" ? 1.47 : 1),
        sph.theta + az,
        pi / 2 - sph.phi,
        snap,
      );
      return;
    }
    street = false;
    camera.fov = 31;
    camera.updateProjectionMatrix();
    const p = places[place],
      ratio = width / height,
      tall = ratio < 1.18 && !place,
      top = action === "top" && !overview;
    if (place === accessView) {
      const narrow = ratio < 1.08;
      // A longer lens keeps the side lane visible between the two roofs.
      const extent = Math.max((narrow ? 203 : 241) / ratio, narrow ? 281 : 193);
      const distance = Math.min(900, extent * 3.55);
      camera.fov = (2 * Math.atan(extent / (2 * distance)) * 180) / pi;
      camera.updateProjectionMatrix();
      move(
        new T.Vector3(37, 0, 44),
        distance,
        narrow ? pi / 2 : 0,
        top ? 1.564 : 1.525,
        snap,
      );
      return;
    }
    // Keep close-ups inside the court and garden, even in portrait where
    // backing away to fit the width would put trees between camera and subject.
    if (!top && (place === 16 || place === 20)) {
      const house = place === 16;
      const distance = house ? 20 : 42;
      const extent = house
        ? Math.max(12, 25 / ratio)
        : Math.max(39, 26 / ratio);
      camera.fov = (2 * Math.atan(extent / (2 * distance)) * 180) / pi;
      camera.updateProjectionMatrix();
      move(
        new T.Vector3(p.x, house ? 2.82 : 13, p.z),
        distance,
        house ? 0.61 : -1.3,
        house ? 0.235 : 0.074,
        snap,
      );
      return;
    }
    const [angle, tilt] = landmarkAngles[place] ?? [-0.38, 0.65];
    const elev = top ? 1.564 : floor ? 1.39 : tall ? 1.08 : tilt;
    const yaw = floor || (top && !tall) ? 0 : tall ? 1.37 : angle;
    const target = new T.Vector3(
      p.x,
      place ? (floor ? floor * story : p.y * 0.36) : 3,
      p.z,
    );
    let span = p.span;
    if (room) {
      const r = footprint(room);
      target.set(r.x, story * floor, r.z);
      span = Math.max(44, Math.max(r.w, r.d) * 1.65);
    }
    const fitHeight = !place
      ? tall
        ? 433
        : 232
      : room
        ? Math.max(41, span * 0.72)
        : floor
          ? [0, 74, 35, 61][place]
          : place === 16
            ? 15
            : place === 2
              ? 47
              : place === 3
                ? 49
                : span * (place === 1 ? 0.7 : 0.97);
    // Leave the two vertical control strips clear of the classroom wings.
    const usable = width - (width < 740 ? 116 : 146);
    const fitWidth = tall
      ? 250
      : floor && !room
        ? Math.max(
            span,
            ([0, 111, 52, 36][place] * width) / Math.max(140, usable),
          )
        : span;
    const dist =
      (place === 5
        ? Math.max(42, (ratio < 1 ? 76 : 71) / ratio)
        : place === 28
          ? Math.max(23, 32 / ratio)
          : Math.max(fitWidth / ratio, fitHeight)) / 0.554;
    move(target, Math.min(930, dist), yaw, elev, snap);
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h || (w === width && h === height)) return;
    width = w;
    height = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    // Preserve the current framing across fullscreen and viewport changes.
    if (moved) queue();
    else if (!street && !station && [5, 28].includes(view.place)) go("top", true, true);
    else go(street ? "street" : "reset", true);
  }
  function select(next: View, snap = false) {
    if (next.floor !== view.floor || (next.floor && next.place !== view.place))
      renderer.shadowMap.needsUpdate = true;
    const currentPlace = view.place;
    view = next;
    roads.visible = next.place === accessView;
    hallRoof.visible = next.place !== 5;
    if (next.place !== currentPlace) renderer.shadowMap.needsUpdate = true;
    buildings.forEach((list, b) =>
      list.forEach(
        (g, i) =>
          (g.visible = !view.floor || view.place !== b || i < view.floor),
      ),
    );
    buildings.forEach((list, b) => {
      const cap = list.at(-1)?.getObjectByName("roof");
      if (cap) cap.visible = !(view.floor && view.place === b);
    });
    if (overlay) {
      scene.remove(overlay);
      disposeTree(overlay);
      overlay = undefined;
    }
    if (view.floor) {
      overlay = cutaway(view);
      scene.add(overlay);
    }
    const overview = [5, 28].includes(next.place);
    go(overview ? "top" : "reset", snap, overview);
  }
  // A pinch can finish with one finger still over a building. Only the
  // original single pointer may select a room, even after a round-trip drag.
  const fingers = new Set<number>();
  let tap: { id: number; x: number; y: number } | undefined;
  function start(e: PointerEvent) {
    fingers.add(e.pointerId);
    tap =
      fingers.size === 1 && e.button === 0
        ? { id: e.pointerId, x: e.clientX, y: e.clientY }
        : undefined;
  }
  function track(e: PointerEvent) {
    if (
      tap &&
      Math.hypot(e.clientX - tap.x, e.clientY - tap.y) >
        (e.pointerType === "touch" ? 8 : 4)
    )
      tap = undefined;
  }
  function cancel(e: PointerEvent) {
    fingers.delete(e.pointerId);
    tap = undefined;
  }
  function pick(e: PointerEvent) {
    track(e);
    fingers.delete(e.pointerId);
    if (!tap || tap.id !== e.pointerId || fingers.size) return;
    tap = undefined;
    // Labels let drags pass through to OrbitControls. A tap still selects
    // the visible label, and the underlying button retains keyboard access.
    for (const el of Array.from(labels.children) as HTMLButtonElement[]) {
      if (el.style.visibility !== "visible") continue;
      const r = el.getBoundingClientRect();
      if (
        e.clientX >= r.left &&
        e.clientX <= r.right &&
        e.clientY >= r.top &&
        e.clientY <= r.bottom
      ) {
        el.click();
        return;
      }
    }
    const rect = canvas.getBoundingClientRect(),
      ray = new T.Raycaster();
    ray.setFromCamera(
      new T.Vector2(
        (2 * (e.clientX - rect.left)) / width - 1,
        1 - (2 * (e.clientY - rect.top)) / height,
      ),
      station ? lens : camera,
    );
    const hit =
      overlay &&
      ray.intersectObjects(overlay.children)[0]?.object.userData.room;
    if (hit) {
      choose(view.place, hit);
      return;
    }
    if (view.floor) return;
    // Three.js also raycasts invisible objects. Ignore lifted roofs and
    // hidden routes so they cannot intercept taps on the exposed scene.
    const object = ray
      .intersectObject(model, true)
      .find(
        ({ object }) =>
          object.visible &&
          object.parent?.visible &&
          object.parent !== pedestrianRoute,
      )?.object;
    if (!object) return;
    const landmark = object.parent?.userData.place;
    if (landmark) {
      if (view.place !== landmark) choose(landmark);
      return;
    }
    const b = buildings.findIndex((group) =>
      group.some((g) => object.parent === g || object.parent?.parent === g),
    );
    if (b > 0 && b !== view.place) choose(b);
  }
  function interact() {
    moved = true;
    stop();
  }
  function handleArrow(event: KeyboardEvent) {
    if (event.key.startsWith("Arrow")) interact();
  }
  controls.addEventListener("change", queue);
  controls.addEventListener("start", interact);
  canvas.addEventListener("keydown", handleArrow);
  controls.listenToKeyEvents(canvas);
  // Safari may claim a horizontal swipe before the first move. The scene
  // handles taps, pan and zoom via pointer events, so cancel native gestures
  // on the canvas only, leaving the page and map controls scrollable.
  function reserveMapTouch(event: TouchEvent) {
    if (event.cancelable && event.touches.length === 1 &&
        (window.visualViewport?.scale ?? 1) <= 1) event.preventDefault();
  }
  canvas.addEventListener("touchstart", reserveMapTouch, { passive: false });
  canvas.addEventListener("touchmove", reserveMapTouch, { passive: false });
  canvas.addEventListener("pointerdown", start);
  canvas.addEventListener("pointermove", track);
  canvas.addEventListener("pointercancel", cancel);
  canvas.addEventListener("pointerup", pick);
  canvas.addEventListener("webglcontextlost", fail);
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  // Labels have no layout until the loading poster is removed. Recheck
  // collisions when they become measurable or the Thai font finishes loading.
  const labelSizes = new ResizeObserver(pinLabels);
  for (const el of labels.children) labelSizes.observe(el);
  renderer.shadowMap.needsUpdate = true;
  resize();
  return {
    go,
    setPan,
    select,
    dispose() {
      stop();
      cancelAnimationFrame(frame);
      ro.disconnect();
      labelSizes.disconnect();
      controls.dispose();
      canvas.removeEventListener("keydown", handleArrow);
      canvas.removeEventListener("touchstart", reserveMapTouch);
      canvas.removeEventListener("touchmove", reserveMapTouch);
      canvas.removeEventListener("pointerdown", start);
      canvas.removeEventListener("pointermove", track);
      canvas.removeEventListener("pointercancel", cancel);
      canvas.removeEventListener("pointerup", pick);
      canvas.removeEventListener("webglcontextlost", fail);
      disposeTree(scene);
      renderer.dispose();
    },
  };
}
