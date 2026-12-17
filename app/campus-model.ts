import * as T from "three";
import { blocks, aiHouse, links } from "./campus";

// Metres are approximate. The X axis follows the long side of the campus.
// Batch repeated architectural details by floor so cutaways cost no rebuild.
type XYZ = [number, number, number];
const pi = Math.PI;
export const story = 3.75;
const plaster = 0xffefd5,
  trim = 0xad3931,
  tile = 0xc6523b,
  white = 0xfffaf0,
  glass = 0x416075,
  deep = 0x25394a,
  brass = 0xf7bb42;
function kit() {
  const shapes = {
    block: new T.BoxGeometry(),
    cylinder: new T.CylinderGeometry(0.5, 0.5, 1, 10),
    leaf: new T.IcosahedronGeometry(0.5, 0),
    ball: new T.IcosahedronGeometry(0.5, 1),
    plane: new T.PlaneGeometry(),
    cone: new T.CylinderGeometry(0.08, 0.5, 1, 6),
  };
  // Break up the canopy silhouette and shade the lower foliage.
  const crown = shapes.ball,
    vertices = crown.getAttribute("position");
  const colors = [];
  for (let i = 0; i < vertices.count; i++) {
    const v = new T.Vector3().fromBufferAttribute(vertices, i);
    const light = 0.75 + v.y * 0.53 + Math.sin(v.x * 6 + v.z * 4) * 0.11;
    colors.push(light, light, light);
    v.multiplyScalar(1 + Math.sin(v.x * 41 + v.y * 53 + v.z * 23) * 0.13);
    vertices.setXYZ(i, v.x, v.y, v.z);
  }
  crown.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  crown.computeVertexNormals();
  const foliage = new T.MeshLambertMaterial({ vertexColors: true });
  const diffuse = new T.MeshLambertMaterial();
  // Fine aggregate on the concrete and tile surfaces. Use world coordinates
  // so the grain stays attached to the model as the camera rotates.
  diffuse.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 campusPos;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        "#include <project_vertex>\n campusPos=(instanceMatrix*vec4(position,1.)).xyz;",
      );
    shader.fragmentShader =
      "varying vec3 campusPos;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
 #include <color_fragment>
 vec3 grain=fract(floor(campusPos*12.0)*vec3(.1031,.1030,.0973));
 grain+=dot(grain,grain.yzx+33.33);
 float variation=fract((grain.x+grain.y)*grain.z);
 diffuseColor.rgb*=.94+.10*variation;
 `,
      );
  };
  const matrix = new T.Object3D(),
    up = new T.Vector3(0, 1, 0);
  let group = new T.Group();
  type Kind = keyof typeof shapes;
  const parts = new Map<Kind, Array<[T.Matrix4, number]>>();
  function put(kind: Kind, c: number) {
    matrix.updateMatrix();
    if (!parts.has(kind)) parts.set(kind, []);
    parts.get(kind)!.push([matrix.matrix.clone(), c]);
  }
  function form(
    k: Kind,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    matrix.position.set(x, y, z);
    matrix.rotation.set(rx, ry, rz, "YXZ");
    matrix.scale.set(w, h, d);
    put(k, c);
  }
  function box(
    ...args: Parameters<typeof form> extends [Kind, ...infer R] ? R : never
  ) {
    form("block", ...args);
  }
  function rod(a: XYZ, b: XYZ, width: number, c: number) {
    const diff = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    matrix.position.set(...a).addScaledVector(diff, 0.5);
    matrix.scale.set(width, diff.length(), width);
    matrix.quaternion.setFromUnitVectors(up, diff.normalize());
    put("cylinder", c);
  }
  function finish() {
    for (const [kind, items] of parts) {
      const batch = new T.InstancedMesh(
        shapes[kind],
        kind === "ball" ? foliage : diffuse,
        items.length,
      );
      items.forEach(([m, c], i) => {
        batch.setMatrixAt(i, m);
        batch.setColorAt(i, new T.Color(c));
      });
      batch.castShadow = batch.receiveShadow = true;
      group.add(batch);
    }
    parts.clear();
    const built = group;
    group = new T.Group();
    return built;
  }
  function drawing(
    w: number,
    h: number,
    paint: (ctx: CanvasRenderingContext2D) => void,
  ) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    paint(canvas.getContext("2d")!);
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 4;
    return new T.MeshLambertMaterial({ map: texture });
  }
  function panel(
    mat: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    rx = 0,
    ry = 0,
  ) {
    const plane = new T.Mesh(shapes.plane, mat);
    plane.position.set(x, y, z);
    plane.scale.set(w, h, 1);
    plane.rotation.set(rx, ry, 0, "YXZ");
    plane.receiveShadow = true;
    group.add(plane);
  }
  function sign(
    text: string,
    bg: string,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
  ) {
    const mat = drawing(768, 128, (c) => {
      c.fillStyle = bg;
      c.fillRect(0, 0, 768, 128);
      c.fillStyle = color;
      c.font = "bold 82px sans-serif";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(text, 384, 69, 735);
    });
    panel(mat, x, y, z, w, h);
  }
  // Two pitched planes with overlapping eaves, ridge caps and standing seams.
  function roof(
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    rise: number,
    c = tile,
    side = false,
  ) {
    const angle = Math.atan2(2 * rise, d),
      len = Math.hypot(d / 2, rise);
    for (const k of [-1, 1]) {
      const offset = (k * d) / 4;
      const plane = (
        u: number,
        v: number,
        t: number,
        h: number,
        color: number,
      ) =>
        box(
          x + (side ? offset : u),
          y + rise / 2 + v,
          z + (side ? -u : offset),
          t,
          h,
          len + 0.15,
          color,
          k * angle,
          side ? pi / 2 : 0,
        );
      plane(0, 0, w, 0.28, c);
      for (let i = -w / 2 + 0.45; i < w / 2; i += 0.88)
        plane(i, 0.16, 0.065, 0.065, c === tile ? 0xec8961 : 0xf0e4cc);
      const edge = (k * d) / 2;
      box(
        x + (side ? edge : 0),
        y - 0.18,
        z + (side ? 0 : edge),
        side ? 0.22 : w,
        0.39,
        side ? w : 0.22,
        c === tile ? 0x963a32 : 0x738391,
      );
    }
    box(
      x,
      y + rise + 0.1,
      z,
      side ? 0.45 : w + 0.15,
      0.36,
      side ? w + 0.15 : 0.45,
      c === tile ? 0xe27853 : white,
    );
  }
  return { box, form, rod, panel, finish, sign, roof, drawing };
}
type Kit = ReturnType<typeof kit>;
function architecture(k: Kit, b: number, f: number) {
  const { box, rod, sign, roof } = k,
    y = (f - 1) * story,
    last = f === (b === 3 ? 2 : 7);
  const caps: (() => void)[] = [];
  // u runs along the balcony. Recessed glazing and vertical fins on both elevations.
  function wing(
    x: number,
    z: number,
    w: number,
    d: number,
    bays: number,
    side = false,
  ) {
    function piece(
      u: number,
      v: number,
      t: number,
      a: number,
      h: number,
      l: number,
      c: number,
    ) {
      box(
        x + (side ? t : u),
        y + v,
        z + (side ? u : t),
        side ? l : a,
        h,
        side ? a : l,
        c,
      );
    }
    piece(0, 0.12, 0, w, 0.26, d, plaster);
    piece(0, 0.26, 0, w + 0.1, 0.38, d + 0.2, b === 3 ? 0xb6b6ae : trim);
    piece(
      0,
      1.98,
      0,
      w - 0.6,
      3.38,
      d - 4.4,
      b === 1 && f === 1 ? 0x675545 : 0xd6c5ad,
    );
    const step = w / bays;
    for (const s of [-1, 1]) {
      const t = (d / 2) * s,
        walk =
          (s === 1 && !side) || (side && x < 50 ? s === 1 : side && s === -1);
      const face = t - (walk ? 2.14 : 0.35) * s;
      if (!walk) piece(0, 1.98, face - s * 1.05, w - 0.5, 3.44, 2, plaster);
      for (let i = 0; i <= bays; i++) {
        const u = i * step - w / 2;
        piece(u, 2, t - 0.31 * s, 0.52, 3.65, 0.56, plaster);
        if (i === bays) continue;
        const center = u + step / 2;
        piece(
          center,
          2.17,
          face,
          step - 0.9,
          1.74,
          0.2,
          (i + f) % 3 === 0 ? deep : glass,
        );
        piece(center, 2.88, face + 0.105 * s, step - 0.9, 0.23, 0.07, deep);
        piece(center, 2.38, face + 0.15 * s, step - 0.9, 0.069, 0.08, plaster);
        piece(center, 3.21, face + 0.14 * s, step - 0.68, 0.2, 0.45, 0xb6a998);
        for (let j = -2; j < 3; j++)
          piece(
            center + (j * (step - 0.9)) / 5,
            2.17,
            face + 0.14 * s,
            0.09,
            1.82,
            0.09,
            white,
          );
        if (walk) {
          piece(center, 0.85, t, step - 0.38, 0.77, 0.21, white);
          piece(center, 1.16, t + 0.12 * s, step - 0.4, 0.092, 0.09, 0xe2cfb5);
          piece(center, 1.43, t, step, 0.1, 0.14, deep);
          for (let j = -2; j < 3; j++)
            piece(center + (j * step) / 5, 1.32, t, 0.065, 0.28, 0.065, deep);
          if ((i + f) % 3 !== 1) {
            piece(center, 0.54, t + s * 0.19, 1.54, 0.2, 0.41, 0x93624a);
            piece(center, 0.71, t + s * 0.25, 1.36, 0.26, 0.35, 0x598544);
          }
        }
      }
    }
    for (const s of [-1, 1]) {
      piece((w / 2) * s, 2, 0, 0.35, 3.69, d - 0.2, plaster);
      piece(
        (w / 2 + 0.21) * s,
        2,
        0,
        0.13,
        3.65,
        d * 0.54,
        b === 3 ? 0xddd4c6 : 0xc66a55,
      );
      piece((w / 2 + 0.29) * s, 2, 0, 0.1, 3.65, d * 0.31, plaster);
      piece((w / 2 + 0.35) * s, 2, 0, 0.08, 3.65, d * 0.19, 0xc66a55);
    }
    if (last)
      caps.push(() => {
        piece(0, story, 0, w, 0.45, d, trim);
        roof(
          x,
          y + story + 0.41,
          z,
          w + 1.7,
          d + 1.9,
          b === 3 ? 1.25 : b === 2 ? 3.8 : 2.7,
          b === 3 ? 0xfafafa : tile,
          side,
        );
        for (const s of [-1, 1]) {
          const end = (w / 2) * s;
          for (let j = 0; j < 10; j++)
            piece(
              end,
              story + 0.45 + j * (b === 3 ? 0.118 : 0.23),
              0,
              0.55,
              0.26,
              d * (1 - j / 10),
              j < 2 ? trim : plaster,
            );
        }
      });
  }
  if (b === 1) {
    wing(58, -26, 104, 16, 16);
    for (const x of [13, 103]) {
      wing(x, -1, 34, 14, 6, true);
      if (last)
        caps.push(() => {
          for (const side of [-1, 1])
            rod(
              [x + side * 4.4, y + story - 0.2, 16.51],
              [x, y + story + 1.9, 16.51],
              0.54,
              plaster,
            );
        });
      for (const side of [-1, 1]) {
        const xx = x + side * 5.5;
        box(xx, y + 2, 16.23, 2.13, 1.56, 0.24, glass);
        for (let j = -1; j < 2; j++)
          box(xx + j * 0.5, y + 2, 16.39, 0.065, 1.6, 0.08, white);
      }
      box(x, y + 0.25, 16.31, 14.2, 0.43, 0.45, trim);
    }
    box(58, y + 1.9, -17.6, 7, 3.82, 4, f <= 2 ? trim : white);
    box(58, y + 1.9, -15.48, 1.47, 3.83, 0.25, deep);
    if (last)
      caps.push(() => {
        box(58, y + 5, -17.6, 7, 4.6, 4, white);
        for (let j = 0; j < 13; j++)
          box(58, y + 7.27 + j * 0.15, -17.6, 7 - j * 0.53, 0.18, 4, white);
        sign("น.ต.อ.น.", "#fff8e7", "#234a7b", 58, y + 4.7, -15.52, 4.8, 0.91);
        k.form("cone", 58, y + 6.45, -15.4, 1.26, 2.42, 0.62, brass);
      });
    // The slabs follow the marked connections on the Building 1 plans.
    for (const link of links) {
      if (!link.floors.includes(f)) continue;
      const x = (link.x1 + link.x2) / 2,
        w = link.x2 - link.x1,
        z = link.z;
      box(x, y + 0.22, z, w, 0.45, 3.8, plaster);
      for (const side of [-1, 1]) {
        const edge = z + side * 1.8;
        box(x, y + 0.28, edge, w, 0.36, 0.22, trim);
        box(x, y + 0.84, edge, w, 0.72, 0.18, white);
        box(x, y + 1.42, edge, w, 0.1, 0.12, deep);
        const n = Math.ceil(w / 4);
        for (let j = 0; j <= n; j++) {
          const u = link.x1 + (j * w) / n;
          box(u, y + 1.95, edge, 0.24, 3.8, 0.24, plaster);
          if (f === 3 && link.building === 2)
            box(u, y - story / 2, edge, 0.26, story, 0.26, plaster);
        }
      }
      box(
        x,
        y + story,
        z,
        w,
        0.24,
        4.05,
        link.floors.at(-1) === f ? tile : plaster,
      );
    }
  } else if (b === 2) {
    const { x, z, width, depth } = blocks.two;
    wing(x, z, depth, width, 7, true);
    const front = z + depth / 2;
    for (const side of [-1, 1]) {
      const center = x + side * width * 0.38;
      box(center, y + 2, front + 0.21, 4.5, 1.67, 0.17, glass);
      for (let i = -3; i <= 3; i++)
        box(center + i * 0.72, y + 2, front + 0.33, 0.072, 1.74, 0.1, white);
      box(center, y + 1.14, front + 0.32, 4.7, 0.15, 0.48, white);
    }
    box(x, y + 0.25, front + 0.36, width + 0.18, 0.44, 0.46, trim);
  } else
    wing(
      blocks.three.x,
      blocks.three.z,
      blocks.three.width,
      blocks.three.depth,
      8,
    );
  const block = k.finish();
  if (last) {
    caps.forEach((build) => build());
    const cap = k.finish();
    cap.name = "roof";
    block.add(cap);
  }
  return block;
}
function sport(k: Kit) {
  const { box, rod, drawing, panel, roof } = k;
  // At the north end the touchlines run across the school, not parallel
  // to the row of classroom buildings. The stands sit along the north edge.
  const pitch = drawing(1536, 1024, (c) => {
    let seed = 47;
    const random = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    c.fillStyle = "#8caa62";
    c.fillRect(0, 0, 1536, 1024);
    for (let i = 0; i < 2500; i++) {
      c.fillStyle = i % 3 ? "#c3b5770f" : "#5b83390e";
      c.beginPath();
      c.ellipse(
        random() * 1536,
        random() * 1024,
        random() * 131,
        random() * 40,
        random(),
        0,
        2 * pi,
      );
      c.fill();
    }
    c.lineWidth = 119;
    c.strokeStyle = "#b59165a6";
    c.beginPath();
    c.roundRect(72, 72, 1392, 880, 435);
    c.stroke();
    for (let i = 0; i < 90000; i++) {
      c.fillStyle = i % 2 ? "#dae9992e" : "#41341c2f";
      c.fillRect(random() * 1536, random() * 1024, 3, 2);
    }
    c.strokeStyle = "#fff9dcca";
    c.lineWidth = 2;
    for (let i = 0; i <= 5; i++) {
      c.beginPath();
      c.roundRect(
        14 + i * 22,
        14 + i * 22,
        1508 - i * 44,
        996 - i * 44,
        498 - i * 22,
      );
      c.stroke();
    }
    c.strokeStyle = "#fffde9";
    c.lineWidth = 4;
    c.strokeRect(215, 191, 1106, 642);
    c.beginPath();
    c.moveTo(768, 191);
    c.lineTo(768, 833);
    c.stroke();
    c.beginPath();
    c.arc(768, 512, 101, 0, 2 * pi);
    c.stroke();
    for (const s of [1, -1]) {
      const x = 768 - 553 * s;
      c.strokeRect(x, 298, s * 164, 428);
      c.strokeRect(x, 406, 58 * s, 212);
      c.beginPath();
      c.arc(
        x + 111 * s,
        512,
        88,
        (s === 1 ? 0 : pi) - 0.91,
        (s === 1 ? 0 : pi) + 0.91,
      );
      c.stroke();
    }
  });
  panel(pitch, -108, 0.13, 5, 79, 61, -pi / 2, pi / 2);
  for (const side of [-1, 1]) {
    const z = 5 + side * 28.44;
    for (const t of [-1, 1]) {
      const x = -108 + t * 3.66;
      rod([x, 0.13, z], [x, 2.56, z], 0.16, white);
      rod([x, 2.56, z], [x, 0.13, z + side * 1.68], 0.12, white);
    }
    rod([-111.66, 2.56, z], [-104.34, 2.56, z], 0.16, white);
    for (let i = 0; i < 17; i++) {
      const x = -111.66 + i * 0.4575;
      rod([x, 2.56, z], [x, 0.13, z + side * 1.68], 0.034, white);
    }
  }
  for (const z of [-15, 23]) {
    for (let i = 0; i < 7; i++) {
      const x = -140.6 - i * 1.1;
      box(x, 0.36 + i * 0.33, z, 1.1, 0.72 + i * 0.66, 29, 0xb9b7a9);
      for (let j = 0; j < 3; j++)
        box(
          x,
          0.8 + i * 0.66,
          z - 9.5 + j * 9.5,
          0.68,
          0.17,
          8.7,
          [0x407eab, 0xc4956c, 0x397a99][j],
        );
    }
    for (let j = -2; j <= 2; j++) {
      box(-147, 4.1, z + 6.9 * j, 0.35, 8.2, 0.35, deep);
      rod([-147, 6, z + 6.9 * j], [-140, 8.31, z + 6.9 * j], 0.19, deep);
    }
    roof(-144, 8.22, z, 30, 10, 0.7, 0xc7c9c6, true);
  }
  // Central stair between the two covered seating sections
  for (let i = 0; i < 6; i++)
    box(
      -141 - i * 0.62,
      0.2 + i * 0.18,
      4,
      0.62,
      0.4 + i * 0.36,
      4.1,
      0xd4c9b2,
    );
  k.form("cone", -145, 4.46, 4, 6.1, 2.3, 6.1, tile);
  for (const z of [2.3, 5.7]) box(-145, 1.85, z, 0.2, 3.7, 0.2, white);
  const court = drawing(1024, 612, (c) => {
    c.fillStyle = "#448e90";
    c.fillRect(0, 0, 1024, 612);
    c.fillStyle = "#426fa9";
    c.fillRect(64, 48, 896, 516);
    c.lineWidth = 5;
    c.strokeStyle = "white";
    c.strokeRect(64, 48, 896, 516);
    c.beginPath();
    c.moveTo(512, 48);
    c.lineTo(512, 564);
    c.stroke();
    c.beginPath();
    c.arc(512, 306, 67, 0, 2 * pi);
    c.stroke();
    for (const x of [64, 960]) {
      const s = x === 64 ? 1 : -1;
      c.strokeRect(x, 225, 179 * s, 162);
      c.beginPath();
      c.arc(x, 306, 222, 0, 2 * pi);
      c.stroke();
      c.beginPath();
      c.arc(x + 179 * s, 306, 55, 0, 2 * pi);
      c.stroke();
    }
  });
  panel(court, 58, 0.16, -0.5, 54, 30, -pi / 2);
  for (const s of [-1, 1]) {
    const x = 58 + 24.7 * s;
    box(x, 1.9, -0.5, 0.23, 3.7, 0.23, deep);
    box(x - s, 3.3, -0.5, 2, 0.19, 0.19, deep);
    box(x - 2 * s, 3.45, -0.5, 0.19, 1.49, 2.57, white);
    box(x - 2.46 * s, 3, -0.5, 0.9, 0.13, 0.84, trim);
  }
  for (const z of [-22, 4]) panel(court, -56, 0.16, z, 28, 25.7, -pi / 2);
  for (const s of [-1, 1]) {
    for (let j = 0; j <= 10; j++) {
      const z = -35 + j * 5.2,
        x = -56 + 14 * s;
      box(x, 5.8, z, 0.58, 11.6, 0.58, plaster);
      rod([x, 8.8, z], [x - 4 * s, 12.2, z], 0.38, trim);
      rod([x, 11, z], [-56, 15.75, z], 0.5, plaster);
    }
    box(-56 + s * 14, 10.8, -9, 0.7, 1.32, 53, trim);
  }
  roof(-56, 11.7, -9, 54, 30, 4.5, 0xcf7359, true);
  // Adjoining roofs: continuous covered frontage beside the pitch.
  for (const x of [-96, -128]) {
    box(x, 2.65, 53, 32, 5.3, 10, plaster);
    box(x, 2.25, 48, 31.8, 3, 0.22, glass);
    for (let j = -15; j <= 15; j += 3)
      box(x + j, 2.6, 47.8, 0.32, 5.2, 0.45, white);
    roof(x, 5.55, 53, 32, 12, 1.45, 0xb7b9b7);
  }
  box(-145, 2.6, 53, 4, 5.2, 14, plaster);
  roof(-145, 5.5, 53, 15, 5, 1.5, tile, true);
}
function entrance(k: Kit) {
  const { box, rod, form, roof, sign } = k;
  const blue = 0x153966;
  // Gate pillars, globes, curved railings and the security kiosk
  for (const x of [38, 48, 50, 67]) {
    box(x, 1.73, 38, 0.93, 3.46, 0.93, plaster);
    for (const y of [0.3, 3, 3.38]) box(x, y, 38, 1.2, 0.19, 1.2, white);
    form("cone", x, 3.92, 38, 1.23, 1.2, 1.23, white);
    form("ball", x, 4.62, 38, 0.47, 0.47, 0.47, brass);
  }
  // Sliding gate is parked on the guardhouse side during site access.
  for (let j = 0; j < 29; j++) {
    const x = 31 + j * 0.25,
      h = 2.87 + 0.56 * Math.cos((j * pi) / 28);
    box(x, h / 2, 36.6, 0.061, h, 0.075, blue);
    form("ball", x, h + 0.15, 36.6, 0.13, 0.23, 0.13, brass);
    if (j > 0)
      rod(
        [x - 0.25, 2.87 + 0.56 * Math.cos(((j - 1) * pi) / 28), 36.6],
        [x, h, 36.6],
        0.14,
        blue,
      );
  }
  box(34.5, 0.5, 36.6, 7, 0.24, 0.1, blue);
  for (const side of [-1, 1]) {
    const x = 58.5 + side * 6;
    for (let j = 0; j < 4; j++) {
      const pos = x + side * 0.45 * j;
      box(pos, 2.4, 36, 0.09, 4.8, 0.09, white);
      for (let i = 0; i < 6; i++)
        box(
          pos - 0.72,
          4.61 - i * 0.21,
          36 + Math.sin(i) * 0.12,
          1.4,
          0.23,
          0.15,
          side > 0 ? 0xffcf35 : [trim, white, blue, blue, white, trim][i],
        );
    }
  }
  box(34, 1.51, 38, 6, 3, 4.2, 0xffe2a8);
  box(34, 1.87, 38, 6.08, 1.14, 4.28, glass);
  for (let i = 0; i <= 4; i++)
    box(31 + i * 1.5, 1.9, 40.17, 0.1, 1.4, 0.09, plaster);
  box(34, 3.22, 38, 7, 0.6, 5.3, trim);
  box(34, 3.6, 38, 7, 0.17, 5.4, white);
  sign("จุดคัดกรอง", "#fdf9e6", "#873e27", 34, 1, 40.13, 3.6, 0.67);
  form("cone", 31, 3.1, 41, 4.9, 1.16, 4.9, trim);
  rod([31, 0, 41], [31, 3.2, 41], 0.098, deep);
  box(58.5, 0.48, 35, 16, 0.88, 2.2, 0xa9886f);
  // Plinth and gold-edged Thai pavilion at the entrance
  box(58.5, 0.39, 36.5, 13, 0.8, 6, 0xbeb3aa);
  box(58.5, 2, 37.7, 11, 3, 1.4, white);
  sign(
    "โรงเรียนนวมินทราชินูทิศ เตรียมอุดมศึกษาน้อมเกล้า",
    "#402e2c",
    "#ffd682",
    58.5,
    2.14,
    38.42,
    10.63,
    2.19,
  );
  for (const x of [55.6, 61.4])
    for (const z of [34.4, 37.4]) box(x, 3.6, z, 0.42, 7.1, 0.42, brass);
  for (const y of [5.05, 6.25]) {
    roof(58.5, y, 36, 5.6, 7.2, 3.9, 0xbb3830, true);
    for (const s of [-1, 1]) {
      rod([58.5, y + 4.26, 38.96], [58.5 + 3.8 * s, y, 38.96], 0.28, brass);
      rod(
        [58.5 + 3.8 * s, y, 38.96],
        [58.5 + 4.36 * s, y + 1.33, 38.96],
        0.23,
        brass,
      );
    }
  }
  form("cone", 58.5, 11.1, 36, 1.1, 2.5, 1.1, brass);
  const gate = k.finish();
  gate.position.set(-5, 0, -13);
  // Flag on the central axis of the assembly court
  box(58, 0.59, -14, 14, 1.17, 3.4, 0xe69c96);
  rod([58, 0, -12.3], [58, 24, -12.3], 0.21, 0xc5cbd2);
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 9; j++)
      box(
        58.35 + j * 0.64,
        23.7 - i * 0.55 - j * 0.06,
        -12.3 + 0.34 * Math.sin(j * 0.7),
        0.67,
        0.6,
        0.11,
        [trim, white, blue, blue, white, trim][i],
        0,
        -0.35 * Math.cos(j * 0.7),
      );
  const flag = k.finish();
  // Store faces the approach to the gate.
  box(24, 2.68, 59, 19, 5.36, 12, plaster);
  box(24, 2.32, 59, 19.15, 3.85, 12.19, glass);
  for (let j = 0; j <= 9; j++)
    box(14.5 + j * 2.11, 2.3, 65.15, 0.11, 4.1, 0.1, white);
  roof(24, 5.73, 59, 20, 14, 3, 0x65534d);
  for (let i = 0; i < 4; i++)
    box(
      24,
      4.29 + i * 0.41,
      59,
      20.3,
      0.41,
      14.4,
      [0x068552, white, 0xe34725, 0xff931c][i],
    );
  sign("7-ELEVEN", "#ffffff", "#08734a", 24, 5.1, 66.26, 5.67, 2.26);
  box(24, 0.24, 66.8, 21, 0.4, 3, 0xd1ccc3);
  for (let i = 0; i < 7; i++) {
    box(
      15.5 + i * 1.94,
      1.29,
      65.28,
      1.68,
      1.55,
      0.09,
      i % 2 ? 0xe6f0ba : 0xf69a45,
    );
    box(15.5 + i * 1.94, 1.39, 65.34, 1.24, 0.27, 0.06, white);
  }
  for (let i = 0; i < 5; i++)
    box(33.6, 1.68, 54.6 + i * 2, 0.12, 2.8, 0.12, white);
  for (const x of [29, 30.8, 32.6])
    box(x, 1.79, 65.33, 0.09, 2.93, 0.16, white);
  box(24, 4.04, 66.24, 20, 0.18, 3.9, white);
  for (const x of [14.6, 33.6]) box(x, 2.06, 67.86, 0.26, 4.1, 0.26, white);
  const shop = k.finish();
  shop.rotation.y = pi / 2;
  shop.position.set(43 - 59, 0, 55 + 24);
  return [gate, flag, shop];
}
// Control points in local metres, visually fitted to the marked-up aerial
// views. Road connections cross-checked against OpenStreetMap near NTUN.
// These paths describe a layout, not legal directions of travel.
type Path = [number, number][];
const drives: Path[] = [
  [
    [-7, 137],
    [15, 113],
    [36, 91],
    [54, 79],
    [67, 76],
    [84, 75],
    [118, 74],
    [156, 75],
    [183, 76],
  ],
  [
    [65, 76],
    [63, 62],
    [58, 43],
    [51, 36],
    [42, 32],
    [38, 25],
    [32, 19],
    [22, 21.7],
    [-6, 22],
    [-41, 22],
    [-65, 23],
    [-73, 26],
    [-73, 34],
    [-67, 38],
    [-51, 37],
    [-23, 32],
    [-6, 22],
  ],
  [
    [61, 54],
    [76, 50],
    [99, 47],
    [108, 49],
    [113, 55],
    [113, 66],
    [108, 74],
  ],
  [
    [-37, 22],
    [-37, 5],
    [-37, -20],
    [-37, -42],
  ],
  [
    [-52, 37],
    [-52, 23],
  ],
];
function smooth(points: Path) {
  const curve = new T.CatmullRomCurve3(
    points.map(([x, z]) => new T.Vector3(x, 0, z)),
  );
  return curve.getSpacedPoints(Math.ceil(curve.getLength() * 1.6));
}
function landscape(k: Kit) {
  const { box, panel, drawing } = k;
  // The base, road edges, sidewalks and water share a single UV space.
  const width = 336,
    depth = 178,
    scale = 9,
    cx = 10,
    cz = 40;
  box(cx, -2.12, cz, width, 4.2, depth, 0x93a899);
  const lines = drives.map(smooth);
  const base = drawing(width * scale, depth * scale, (c) => {
    c.scale(scale, scale);
    c.translate(158, 49);
    const fill = (
      x: number,
      y: number,
      w: number,
      h: number,
      color: string,
    ) => {
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
    };
    const path = (line: T.Vector3[]) => {
      c.beginPath();
      line.forEach((p) => c.lineTo(p.x, p.z));
    };
    function edge(
      line: T.Vector3[],
      w: number,
      col: string,
      dash: number[] = [],
    ) {
      path(line);
      c.strokeStyle = col;
      c.lineWidth = w;
      c.setLineDash(dash);
      c.stroke();
      c.setLineDash([]);
    }
    const walk = (a: Path, w = 2.5) => {
      const line = smooth(a);
      edge(line, w + 0.35, "#aca98f");
      edge(line, w, "#ebe2c9");
    };
    fill(-158, -49, width, depth, "#91b66b");
    let seed = 217;
    const random = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < 3500; i++) {
      c.fillStyle = i % 2 ? "#59874317" : "#d8e17b18";
      c.beginPath();
      c.arc(
        -158 + random() * width,
        -49 + random() * depth,
        random() * 8,
        0,
        2 * pi,
      );
      c.fill();
    }
    fill(-74, -39, 185, 60, "#d8d4c8");
    fill(110, -36, 58, 22, "#d1ccb8");
    fill(-71, 21, 110, 8, "#cccabd");
    fill(-35, 26, 51, 7, "#cfcebf");
    fill(18, 12, 45, 15, "#c8c9ba");
    fill(50, 42, 61, 32, "#c6c5b9");
    fill(28, 40, 26, 31, "#d4cebd");
    fill(-33, -16, 36, 32, "#98b970");
    fill(122, -35, 32, 52, "#cacab9");
    walk(
      [
        [-30, 14],
        [-30, -11],
        [-22, -15],
        [-6, -15],
        [4, -17],
      ],
      2.3,
    );
    walk(
      [
        [-15, 9],
        [-15, 14],
        [1, 14],
        [3, 10],
        [3, -16],
      ],
      2.4,
    );
    // East boundary lane and the road behind the north stands.
    fill(-158, -48, 336, 7, "#a1a9a8");
    fill(-155, -43, 5, 105, "#a7acaa");
    walk(
      [
        [-157, 78],
        [-105, 68],
        [-46, 53],
        [1, 42],
        [20, 40],
      ],
      5.4,
    );
    walk(
      [
        [-146, 94],
        [-120, 91],
        [-77, 80],
        [-11, 64],
      ],
      4.6,
    );
    walk(
      [
        [-37, 22],
        [-32, 14],
        [-15, 14],
      ],
      3,
    );
    walk(
      [
        [85, 13],
        [89, 20],
        [111, 20],
        [118, 12],
        [118, -17],
      ],
      3.4,
    );
    walk(
      [
        [118, 9],
        [139, 9],
        [157, 9],
        [157, -15],
      ],
      2.7,
    );
    walk([
      [66, 42],
      [80, 35],
      [95, 36],
      [105, 40],
      [119, 40],
      [129, 30],
      [129, 17],
      [118, 13],
    ]);
    walk([
      [61, 32],
      [78, 23],
      [89, 21],
      [97, 24],
      [102, 35],
    ]);
    walk([
      [-77, 42],
      [-78, 46],
      [-125, 46],
      [-143, 45],
    ]);
    // Loop around the drop-off island. Carry the road through the gate.
    for (const [i, l] of lines.entries())
      edge(l, [15, 11, 11, 7, 6][i], "#d5cfc2");
    for (const [i, l] of lines.entries())
      edge(l, [12.6, 9.1, 9, 6.2, 5][i], "#fbf2db");
    for (const [i, l] of lines.entries())
      edge(l, [12, 8.5, 8.4, 5.7, 4.5][i], i === 0 ? "#838e92" : "#9fa6a6");
    for (const [i, l] of lines.entries())
      if (i < 2) edge(l, 0.19, i ? "#f9f5e1" : "#f7dfa3", [2.6, 2.4]);
    c.beginPath();
    c.roundRect(70, 59, 33, 3.5, 1.75);
    c.fillStyle = "#eae6d6";
    c.fill();
    c.beginPath();
    c.roundRect(70.3, 59.3, 32.4, 2.9, 1.45);
    c.fillStyle = "#70984c";
    c.fill();
    for (const z of [54, 63])
      for (let i = 0; i < 11; i++) fill(71 + i * 3, z, 0.15, 5, "#ffffe9");
    for (let i = 0; i < 10; i++) fill(125 + i * 2.7, 11, 0.17, 5, "#ffffeb");
    for (let j = 0; j < 8; j++) {
      c.save();
      c.translate(55, 40);
      c.rotate(-0.76);
      fill(-3.8 + j, -1.5, 0.53, 3, "#f8f7ed");
      c.restore();
      fill(67, 48 + j * 0.84, 2.96, 0.43, "#f8f7ed");
      fill(114, 69.6 + 1.17 * j, 3, 0.52, "#f8f7ed");
    }
    // Water and a shaded bank. The small pond is separate from the lake.
    function water(outline: Path, color: string) {
      const line = new T.CatmullRomCurve3(
        outline.map(([x, z]) => new T.Vector3(x, 0, z)),
        true,
      ).getPoints(196);
      path(line);
      c.closePath();
      c.lineWidth = 2.6;
      c.strokeStyle = "#ccc5a3";
      c.stroke();
      const g = c.createLinearGradient(62, 20, 110, 120);
      g.addColorStop(0, "#60bdb4");
      g.addColorStop(0.6, color);
      g.addColorStop(1, "#457f89");
      c.fillStyle = g;
      c.fill();
      c.save();
      c.clip();
      edge(line, 4.7, "#1e5d5863");
      for (let i = 0; i < 4900; i++)
        fill(
          12 + random() * 182,
          random() * 142,
          0.6 + random() * 3,
          0.07,
          "#dcfff882",
        );
      c.restore();
    }
    water(
      [
        [12, 140],
        [37, 124],
        [63, 103],
        [94, 101],
        [133, 110],
        [184, 119],
        [185, 148],
        [45, 155],
      ],
      "#357f80",
    );
    water(
      [
        [70, 32],
        [80, 26],
        [93, 26],
        [99, 30],
        [96, 33],
        [84, 32],
        [75, 34],
      ],
      "#4c9792",
    );
    water(
      [
        [113, 45],
        [122, 43],
        [131, 31],
        [134, 21],
        [137, 20],
        [138, 28],
        [130, 42],
        [145, 49],
        [178, 46],
        [195, 43],
        [193, 51],
        [151, 56],
        [133, 53],
        [120, 49],
      ],
      "#3b8983",
    );
    const canal = smooth([
      [174, -58],
      [173, -16],
      [173, 43],
      [172, 49],
      [141, 52],
    ]);
    edge(canal, 7, "#8b9278");
    edge(canal, 5.4, "#507d80");
    // Sparse texture instead of a flat grey expanse at street level.
    for (let j = 0; j < 260000; j++)
      fill(
        -158 + random() * 336,
        -49 + random() * 178,
        0.16,
        0.16,
        j % 2 ? "#fff9ce35" : "#3542372b",
      );
  });
  panel(base, cx, 0.015, cz, width, depth, -pi / 2);
  const route = drawing(width * 6, depth * 6, (c) => {
    c.scale(6, 6);
    c.translate(158, 49);
    c.lineCap = "round";
    c.lineJoin = "round";
    for (const [stroke, size] of [
      ["white", 2.9],
      ["#0475ed", 1.75],
    ] as const) {
      for (const l of lines) {
        c.beginPath();
        l.forEach((p) => c.lineTo(p.x, p.z));
        c.lineWidth = size;
        c.strokeStyle = stroke;
        c.stroke();
      }
    }
    for (const [x, z] of [
      [65, 76],
      [38, 25],
      [-6, 22],
      [-37, 22],
      [61, 54],
      [108, 74],
    ]) {
      c.fillStyle = "#0069df";
      c.strokeStyle = "white";
      c.lineWidth = 0.78;
      c.beginPath();
      c.arc(x, z, 2.05, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
  });
  const overlay = new T.Mesh(
    new T.PlaneGeometry(width, depth),
    new T.MeshBasicMaterial({
      map: route.map,
      transparent: true,
      depthWrite: false,
    }),
  );
  route.dispose();
  overlay.raycast = () => {};
  overlay.rotation.x = -pi / 2;
  overlay.position.set(cx, 0.185, cz);
  overlay.visible = false;
  return overlay;
}
function timberHouse(k: Kit) {
  const { box, sign, roof } = k;
  // Timber AI house in the lawn opposite the centre of Building 3.
  box(140, 0.24, 7, 19, 0.46, 11, 0xdad5c4);
  box(140, 2.12, 6.6, 16, 3.77, 7.6, 0x905532);
  for (const z of [2.76, 10.44]) {
    for (let i = 0; i < 19; i++)
      box(140, 0.62 + i * 0.18, z, 16, 0.062, 0.05, 0xbc8054);
    for (let i = -3; i <= 3; i++) {
      const x = 140 + i * 2.18;
      box(x, 2.4, z, 1.58, 1.88, 0.14, 0x344f58);
      box(x, 2.4, z, 0.074, 1.89, 0.21, 0xe2c69c);
      box(x, 1.41, z, 1.78, 0.14, 0.33, 0x603726);
    }
  }
  for (const x of [132.3, 135, 138, 142, 145, 147.7])
    box(x, 2.2, 11.6, 0.24, 4, 0.24, 0x663e2c);
  box(140, 0.45, 11.5, 16, 0.24, 2.7, 0xba8454);
  box(140, 1.8, 10.56, 2.14, 3.1, 0.2, 0x693e2b);
  sign("บ้านไม้ AI", "#644227", "#fff3ce", 140, 3.37, 11.86, 4.23, 0.94);
  for (let j = 0; j < 3; j++)
    box(140, 0.32 - j * 0.1, 13 + j * 0.38, 3.7, 0.6 - j * 0.2, 0.42, 0xb5a18b);
  roof(140, 4.32, 7, 18.8, 11.8, 1.62, 0x726865);
  for (let i = -3; i <= 3; i++)
    for (const side of [-1, 1]) {
      const x = 140 + 1.86 * i;
      box(x, 5.3, 7 + side * 2.86, 1.83, 0.11, 3.42, 0xc7cfd8, 0.27 * side);
      box(x, 5.37, 7 + side * 2.86, 1.71, 0.095, 3.29, 0x253c56, 0.27 * side);
    }
  const house = k.finish();
  house.position.set(aiHouse.x - 140, 0, aiHouse.z - 7);
  return house;
}
function garden(k: Kit) {
  const { box, sign, roof, rod } = k;
  // Road-facing shelter along the garden, with seats and stop marker.
  box(83, 0.21, 39.55, 24, 0.39, 4.9, 0xccc5b7);
  for (let j = -3; j <= 3; j++) {
    const x = 83 + j * 3.65;
    for (const z of [37.8, 41.3]) box(x, 2.15, z, 0.14, 4.2, 0.14, 0x2f4b58);
    if (j < 3) {
      box(x + 1.825, 2.42, 37.8, 3.48, 2.83, 0.11, 0x79a6b1);
      box(x + 1.825, 1, 38.64, 3.24, 0.21, 0.76, 0xbb7c50);
      for (const dx of [0.8, 2.9])
        box(x + dx, 0.65, 38.65, 0.14, 0.6, 0.66, deep);
    }
  }
  roof(83, 4.19, 39.55, 24, 5.5, 0.6, 0x526c77);
  box(83, 4.12, 42.34, 24, 0.58, 0.18, 0x1b4666);
  sign("ป้ายรถเมล์", "#163b59", "#ffffff", 83, 4.09, 42.46, 4.7, 0.73);
  rod([69, 0, 42], [69, 3.5, 42], 0.16, deep);
  box(69, 3, 42, 1.4, 1.2, 0.22, 0x145c9e);
  sign("BUS", "#145c9e", "#ffffff", 69, 3, 42.12, 1.38, 0.7);
  // Path follows the water towards the garden and Building 3.
  for (let j = 0; j < 19; j++)
    box(134.6, 0.4, 27 + j * 0.35, 10, 0.38, 0.328, 0xb28251);
  for (const z of [27, 33.4]) {
    rod([129.6, 1.43, z], [139.6, 1.43, z], 0.114, 0x674a36);
    for (let x = 130; x < 140; x += 2)
      box(x, 0.91, z, 0.14, 1.19, 0.14, 0x674a36);
  }
  for (const x of [101, 118, 150]) {
    box(x, 0.51, 22, 4, 0.26, 1.14, 0xb48759);
    box(x, 1.01, 21.53, 4, 1, 0.2, 0x986339);
    for (const d of [-1, 1])
      box(x + d * 1.51, 0.31, 22, 0.24, 0.62, 0.74, deep);
  }
}

function grounds(k: Kit) {
  const { box, panel, drawing, form, rod } = k;
  let seed = 125;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  // Perimeter follows the tapered western edge rather than the public road.
  function fence(x: number, z: number, ex: number, ez: number, wall = false) {
    const n = Math.ceil(Math.hypot(ex - x, ez - z) / 2);
    const angle = -Math.atan2(ez - z, ex - x),
      w = Math.hypot(ex - x, ez - z) / n;
    for (let j = 0; j < n; j++) {
      const u = x + ((ex - x) * (j + 0.5)) / n,
        v = z + ((ez - z) * (j + 0.5)) / n;
      box(
        u,
        0.18,
        v,
        w,
        0.36,
        0.44,
        wall ? plaster : j % 2 ? trim : white,
        0,
        angle,
      );
      if (wall) box(u, 0.93, v, w, 1.62, 0.21, plaster, 0, angle);
      box(u, 1.08, v, 0.17, 2.1, 0.18, wall ? 0xc49f80 : deep);
    }
    if (!wall)
      for (const y of [0.72, 1.72]) rod([x, y, z], [ex, y, ez], 0.13, deep);
  }
  fence(-149, -39, -41, -39, true);
  fence(-33, -39, 168, -39, true);
  fence(-149, -39, -149, 60, true);
  fence(-149, 60, -80, 60, true);
  fence(-80, 60, -79, 48, true);
  fence(-79, 48, 26, 28, true);
  fence(26, 28, 28, 25);
  fence(62, 25, 68, 35);
  fence(68, 35, 70, 37);
  fence(97, 37, 108, 41);
  fence(108, 41, 121, 41);
  // Fence between Building 3 and the timber house. Leave both paths open.
  fence(-33, -11, -31.5, -11);
  fence(-28.5, -11, 1.5, -11);
  fence(-33, -11, -33, 12);
  for (const x of [-31.5, -28.5, 1.5]) box(x, 1, -11, 0.42, 2, 0.42, plaster);
  // Canopy beside the lane, ending at the guardhouse.
  for (let i = 0; i <= 21; i++) {
    const x = -79 + i * 5,
      z = 45 - (x + 79) * 0.18;
    box(x, 2.16, z, 0.23, 4.32, 0.23, white);
    box(x, 4.38, z, 5.15, 0.23, 3.7, 0x799eac, 0, 0.178);
    box(x, 4.24, z - 1.71, 5.15, 0.32, 0.2, white, 0, 0.178);
  }
  // Soft ambient occlusion along the bases of the larger blocks.
  for (const [x, z, w, d] of [
    [58, -26, 104, 16],
    [13, -1, 14, 34],
    [103, -1, 14, 34],
    [blocks.two.x, blocks.two.z, blocks.two.width, blocks.two.depth],
    [blocks.three.x, blocks.three.z, blocks.three.width, blocks.three.depth],
    [43, 55, 12, 19],
    [aiHouse.x, aiHouse.z, 17, 10],
    [83, 39.55, 22, 4],
  ]) {
    const shadow = drawing(256, 256, (c) => {
      for (let i = 0; i < 14; i++) {
        c.fillStyle = "rgba(29,32,34,0.043)";
        const a = i * 2;
        c.fillRect(a, a, 256 - a * 2, 256 - a * 2);
      }
    });
    shadow.transparent = true;
    shadow.depthWrite = false;
    panel(shadow, x, 0.126, z, w + 5, d + 5, -pi / 2);
  }
  // Covered walkways
  for (const [x, z, w] of [
    [-14, 14, 38],
    [106, 19, 26],
    [139, 9, 35],
  ]) {
    for (let i = 0; i < w; i += 5)
      for (const s of [-1, 1])
        box(x + i - w / 2, 1.85, z + 1.58 * s, 0.15, 3.7, 0.15, white);
    for (const s of [-1, 1])
      box(x, 3.88, z + 0.92 * s, w + 1, 0.18, 1.98, 0x5aabbe, s * 0.26);
  }
  // Radial contact shade under the canopy keeps the planted areas grounded.
  const shade = drawing(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(23,53,40,.57)");
    g.addColorStop(1, "rgba(23,53,40,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });
  shade.transparent = true;
  shade.depthWrite = false;
  const shadows: T.Matrix4[] = [];
  function tree(x: number, z: number, h: number, palm = false) {
    shadows.push(
      new T.Matrix4()
        .makeRotationX(-pi / 2)
        .scale(new T.Vector3(h * 1.4, h, 1))
        .setPosition(x, 0.121, z),
    );
    rod([x, 0, z], [x, h * 0.78, z], h * 0.047, 0x805e44);
    const hue = [0x4d843c, 0x367545, 0x66983f, 0x558046, 0x267052][
      Math.floor(rand() * 5)
    ];
    if (palm) {
      for (let j = 0; j < 11; j++) {
        const a = j * 2.4;
        for (let i = 0; i < 4; i++) {
          const r = (i + 0.5) * h * 0.088;
          form(
            "leaf",
            x + Math.sin(a) * r,
            h * (0.8 + 0.055 * i - 0.018 * i * i + j * 0.008),
            z + Math.cos(a) * r,
            h * 0.117,
            h * 0.055,
            h * 0.224,
            j % 2 ? 0x70983e : 0x398046,
            i * 0.34 - 0.59,
            a,
          );
        }
      }
    } else {
      for (let j = 0; j < 12; j++) {
        const a = j * 2.4,
          dist = (j > 8 ? 0.11 : 0.24) * h,
          r = h * (0.24 + rand() * 0.23);
        form(
          "ball",
          x + Math.sin(a) * dist,
          h * (j > 8 ? 0.82 : 0.51 + rand() * 0.28),
          z + Math.cos(a) * dist,
          r,
          r * (0.8 + rand() * 0.51),
          r,
          j > 8 ? new T.Color(hue).multiplyScalar(1.32).getHex() : hue,
          rand(),
          a,
        );
      }
    }
  }
  for (let i = -143; i < 166; i += 7.35)
    if (Math.abs(i + 37) > 6) tree(i, -38 + rand(), 4 + rand() * 3);
  for (let i = -138; i < 25; i += 6.2)
    tree(i, i < -79 ? 62.6 : 51 - (i + 79) * 0.18, 4 + rand() * 5);
  for (let j = 0; j < 11; j++) tree(71 + j * 3, 60.75, 2.2 + rand() * 0.8);
  for (const x of [26, 89])
    for (let j = 0; j < 4; j++) tree(x, -11 + j * 7, 6 + rand() * 3, true);
  for (const [x, z] of [
    [25, 29],
    [22, 34],
    [68, 25],
    [66, 29],
    [96, 21],
    [119, 34],
    [126, 37],
    [146, 24],
    [-28, -5],
    [-2, -6],
    [162, 4],
    [159, 30],
    [98, 35],
    [103, 38],
    [135, 65],
    [153, 63],
    [167, 60],
    [25, 66],
    [31, 71],
    [12, 43],
    [10, 57],
    [6, 70],
    [8, 48],
    [38, 70],
    [-77, 36],
    [-76, -33],
    [-39, 46],
    [-68, 56],
    [-13, 53],
    [-28, 58],
    [-110, 71],
    [-135, 69],
    [-74, 61],
  ])
    tree(x, z, 7 + rand() * 6);
  for (let j = 0; j < 8; j++) tree(68 + j * 4.36, 24, 4.8 + rand() * 2.1, true);
  for (let j = 0; j < 14; j++)
    tree(142 + rand() * 24, 32 + rand() * 10, 3.5 + rand() * 5.5);
  for (let j = 0; j < 12; j++)
    tree(70 + j * 7.83, 96 + rand() * 3, 7 + rand() * 6);
  for (let j = 0; j < 13; j++)
    tree(-46 + j * 4.5, 98 + rand() * 7, 5 + rand() * 7);
  for (let j = 0; j < 5; j++)
    tree(104 + j * 4.8, 31 + rand() * 3, 4 + rand() * 2);
  // The village beyond the wall is context only. Keep its silhouette low
  // and its colours quiet so the classroom buildings remain identifiable.
  const palette = [0xa37f6c, 0xab6b5e, 0x80909b, 0x907f76, 0x708d97];
  for (const [a, z, n, step] of [
    [-140, 86, 8, -3],
    [-141, 105, 10, -2.5],
    [-43, 76, 4, -2.5],
    [-138, 123, 7, -1.9],
    [31, 114, 2, -9],
    [125, 89, 4, 0],
  ]) {
    for (let j = 0; j < n; j++) {
      const x = a + j * 14,
        y = z + step * j,
        h = 4.1 + rand() * 2;
      box(x, h / 2, y, 9, h, 8, 0xe3d9c3);
      for (const s of [-1, 1]) {
        box(x + s * 2.35, h - 1.56, y + 4.05, 2.44, 1.48, 0.14, glass);
        box(x + s * 2.35, h - 1.56, y - 4.05, 2.44, 1.48, 0.14, glass);
      }
      k.roof(
        x,
        h + 0.22,
        y,
        10.4,
        9,
        2,
        palette[Math.floor(rand() * palette.length)],
      );
      tree(x + 6.85, y - 3.75, 4 + rand() * 2);
    }
  }
  // Low blue sports roof seen behind the shop.
  box(23, 2.21, 54, 16, 4.42, 12, 0xe0ddd4);
  k.roof(23, 4.5, 54, 17, 13, 1.3, 0x3976a7);
  for (let j = 0; j < 5; j++)
    box(23, 5.31, 49 + j * 2.57, 17, 0.13, 0.17, white);
  for (const x of [34, 44, 63]) {
    box(x, 1.8, 26, 0.22, 3.6, 0.22, deep);
    box(x, 0.53, 26, 0.68, 1.06, 0.68, plaster);
    form("ball", x, 3.96, 26, 0.79, 0.79, 0.79, white);
  }
  box(53.5, 0.31, 26.55, 19, 0.5, 1.2, 0x9a6049);
  for (let i = 0; i < 28; i++) {
    const x = 44.1 + i * 0.7;
    form(
      "ball",
      x,
      0.82,
      26.6,
      1.14,
      1.1,
      1.12,
      i % 3 === 1 ? 0x8aa83f : 0x63953b,
    );
    for (let j = 0; j < 4; j++)
      form(
        "leaf",
        x + rand() * 0.47,
        1.2 + rand() * 0.21,
        26.7 + rand() * 0.23,
        0.26,
        0.23,
        0.26,
        i % 2 === 1 ? 0xff94bc : 0xe9746d,
      );
  }
  const batch = new T.InstancedMesh(
    new T.PlaneGeometry(),
    shade,
    shadows.length,
  );
  shadows.forEach((m, i) => batch.setMatrixAt(i, m));
  for (const [start, z, n, dx] of [
    [126.3, 13.7, 9, 2.7],
    [72.5, 56.4, 10, 3],
    [72.5, 65.5, 10, 3],
  ])
    for (let i = 0; i < n; i++) {
      if (rand() < 0.38) continue;
      const x = start + i * dx;
      const paint = [white, 0xc9d2d7, 0xbb4237, 0x34485e][
        Math.floor(rand() * 4)
      ];
      box(x, 0.71, z, 2, 0.82, 4.43, paint);
      box(x, 1.32, z, 1.79, 0.72, 2.85, deep);
      box(x, 1.29, z, 1.82, 0.7, 0.16, paint);
      box(x, 0.74, z + 2.21, 1.15, 0.35, 0.091, deep);
      for (const s of [-1, 1])
        box(x + s * 0.73, 0.88, z + 2.24, 0.4, 0.23, 0.12, white);
      box(x, 1.73, z, 1.83, 0.15, 2.68, paint);
      for (const s of [-1, 1])
        for (const t of [-1, 1])
          form(
            "cylinder",
            x + t,
            0.45,
            z + s * 1.45,
            0.8,
            0.28,
            0.8,
            0x24303b,
            0,
            0,
            pi / 2,
          );
    }
  return batch;
}
export function campusModel() {
  const kit3d = kit();
  const overlay = landscape(kit3d);
  const contact = grounds(kit3d);
  garden(kit3d);
  sport(kit3d);
  const model = kit3d.finish();
  model.add(contact, overlay, ...entrance(kit3d), timberHouse(kit3d));
  const buildings = [
    [],
    ...[1, 2, 3].map((b) =>
      Array.from({ length: b === 3 ? 2 : 7 }, (_, i) => {
        const block = architecture(kit3d, b, i + 1);
        model.add(block);
        return block;
      }),
    ),
  ];
  return { model, buildings, overlay };
}
