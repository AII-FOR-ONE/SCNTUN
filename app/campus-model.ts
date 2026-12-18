import * as T from "three";
import {
  blocks,
  aiHouse,
  links,
  sportsZones,
  entranceX,
  entryWalk,
  gatePoint,
  gateSites,
  gateYaw,
} from "./campus";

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
  const triangle = new T.Shape();
  triangle.moveTo(-0.5, 0);
  triangle.lineTo(0.5, 0);
  triangle.lineTo(0, 1);
  triangle.closePath();
  const shapes = {
    gable: new T.ExtrudeGeometry(triangle, {
      depth: 1,
      bevelEnabled: false,
    }).translate(0, 0, -0.5),
    pyramid: new T.CylinderGeometry(0.595, 0.707, 1, 4),
    lamp: new T.BoxGeometry(),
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
  const lit = new T.MeshBasicMaterial();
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
  // Soft pools under the fixtures, batched in a single draw call.
  const pools: T.Matrix4[] = [];
  function pool(x: number, y: number, z: number, w: number, d: number) {
    pools.push(
      new T.Matrix4()
        .makeRotationX(-pi / 2)
        .scale(new T.Vector3(w, d, 1))
        .setPosition(x, y, z),
    );
  }
  function lightPools() {
    const mat = drawing(96, 96, (c) => {
      const g = c.createRadialGradient(48, 48, 0, 48, 48, 48);
      g.addColorStop(0, "#fff0b299");
      g.addColorStop(0.46, "#ffde8e50");
      g.addColorStop(1, "#ffc76900");
      c.fillStyle = g;
      c.fillRect(0, 0, 96, 96);
    });
    mat.transparent = true;
    mat.depthWrite = false;
    mat.blending = T.AdditiveBlending;
    const mesh = new T.InstancedMesh(shapes.plane, mat, pools.length);
    pools.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.raycast = () => {};
    return mesh;
  }
  function finish() {
    for (const [kind, items] of parts) {
      const batch = new T.InstancedMesh(
        shapes[kind],
        kind === "ball" ? foliage : kind === "lamp" ? lit : diffuse,
        items.length,
      );
      items.forEach(([m, c], i) => {
        batch.setMatrixAt(i, m);
        batch.setColorAt(i, new T.Color(c));
      });
      batch.castShadow = batch.receiveShadow = kind !== "lamp";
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
        plane(
          i,
          0.16,
          0.065,
          0.065,
          c === tile
            ? 0xe57c58
            : new T.Color(c).lerp(new T.Color(white), 0.22).getHex(),
        );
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
      c === tile ? 0xe27853 : c,
    );
  }
  return {
    box,
    form,
    rod,
    panel,
    finish,
    sign,
    roof,
    drawing,
    pool,
    lightPools,
  };
}
type Kit = ReturnType<typeof kit>;
// White EP wing. Each storey is self-contained so cutaways can remove its
// balcony, sun shades and glazing together with the rooms underneath.
function epFloor(k: Kit, f: number, y: number, caps: Array<() => void>) {
  const { box, roof, sign } = k;
  const { x, z, width: w, depth: d } = blocks.two;
  const front = z + d / 2,
    back = z - d / 2;
  const shell = 0xf1f2f3,
    rose = 0xb74068,
    frame = 0x272737;
  const column =
    f <= 2 ? rose : f === 3 ? 0xe68eac : f < 6 ? 0xb5d5d3 : 0x8cbed9;
  const facade = front - (f <= 2 ? 0.36 : 2.24);
  box(x, y + 0.23, z, w, 0.46, d, shell);
  box(
    x,
    y + 1.98,
    (facade + back) / 2,
    w - 0.12,
    3.57,
    facade - back,
    0xe0e1e4,
  );
  const bay = (w - 11) / 7;
  for (const side of [-1, 1]) {
    const end = x + side * (w / 2 - 2.75);
    box(end, y + 1.92, z, 5.5, 3.76, d, shell);
    // Perforated screens over both stairwells.
    for (const [u, t] of [
      [end, front + 0.04],
      [end, back - 0.04],
    ]) {
      box(u, y + 2, t, 2.28, 2.12, 0.12, 0x58626e);
      for (let i = -5; i <= 5; i++)
        box(u + i * 0.225, y + 2, t, 0.047, 2.15, 0.17, shell);
      for (let i = -4; i <= 4; i++)
        box(u, y + 2 + i * 0.25, t, 2.33, 0.052, 0.2, shell);
      box(u, y + 0.91, t, 2.5, 0.15, 0.43, shell);
    }
    for (let i = -1; i <= 1; i++) {
      const u = x + side * (w / 2 - 0.03);
      box(u, y + 2, z + i * 4.6, 0.18, 1.57, 3.44, frame);
      for (let j = -1; j <= 1; j++)
        box(u, y + 2, z + i * 4.6 + j * 0.86, 0.23, 1.6, 0.07, shell);
    }
  }
  for (let i = 0; i <= 7; i++) {
    const edge = x + (i - 3.5) * bay;
    box(edge, y + 2, front - 0.1, 0.63, 3.62, 0.6, column);
    if (i === 7) break;
    const u = edge + bay / 2;
    for (const s of [-1, 1]) {
      const face = s > 0 ? facade : back;
      box(
        u,
        y + 2.08,
        face,
        bay - 0.6,
        1.82,
        0.22,
        (i + f) % 3 === 0 ? 0x283543 : 0x1e2736,
      );
      box(u, y + 2.6, face + s * 0.12, bay - 0.63, 0.51, 0.04, 0x394557);
      box(u, y + 2.32, face + s * 0.15, bay - 0.54, 0.08, 0.06, frame);
      for (let j = -2; j <= 2; j++)
        box(
          u + (j * (bay - 0.64)) / 5,
          y + 2.08,
          face + s * 0.15,
          0.082,
          1.83,
          0.08,
          frame,
        );
      box(u, y + 1.12, face + s * 0.13, bay - 0.47, 0.13, 0.4, shell);
    }
    if (f >= 3) {
      box(u, y + 0.73, front, bay - 0.5, 1.03, 0.25, shell);
      box(u, y + 1.26, front, bay - 0.47, 0.08, 0.33, 0xcbd1d7);
      for (let j = -2; j <= 2; j++)
        box(
          u + j * 0.95,
          y + 3.24,
          facade + 0.44,
          0.06,
          0.68,
          0.85,
          0x9ea9ae,
          0,
          0.28,
        );
    }
  }
  if (f === 3) box(x, y + 0.23, front + 0.21, w + 0.3, 0.85, 1.4, rose);
  if (f === 1) {
    for (const side of [-1, 1]) {
      const door = x + side * (w / 2 - 2.6);
      box(door, 1.67, front + 0.24, 2.54, 2.71, 0.24, frame);
      box(door, 3.13, front + 0.68, 3.8, 0.23, 1.78, shell);
      for (let i = 0; i < 3; i++)
        box(
          door,
          0.1 + i * 0.145,
          front + 1.55 - i * 0.42,
          4.55,
          0.19 + i * 0.29,
          0.45,
          0xbfc0c3,
        );
    }
    box(x - 15, 0.27, front + 1, 9, 0.19, 1.68, 0xc8cace, 0, 0, -0.046);
  }
  if (f === 7)
    caps.push(() => {
      box(x, y + story, z, w + 0.7, 0.46, d + 0.66, shell);
      roof(x, y + story + 0.37, z, w + 0.88, d + 1, 1.02, 0xf3f4f3);
      box(x, y + story + 0.17, front + 0.59, w + 1, 0.48, 0.21, 0x6899c8);
      sign(
        "อาคาร 2",
        "#f3f4f7",
        "#49566b",
        x,
        y + 0.51,
        front + 0.145,
        5.4,
        0.92,
      );
    });
}

// Multipurpose hall by the covered courts. Two mapped levels under a taller
// clerestory, with a stepped gable over the projecting entrance block.
function hallFloor(k: Kit, f: number, y: number, caps: Array<() => void>) {
  const { box, roof, form, sign } = k;
  const { x, z, width: w, depth: d } = blocks.three;
  const red = 0x923632,
    cream = 0xfff6e7,
    edge = z + d / 2;

  box(x, y + 0.21, z, w, 0.46, d, red);
  box(x, y + 2, z, w - 0.32, 3.62, d - 0.16, cream);
  for (const side of [-1, 1]) {
    const face = x + (side * w) / 2;
    for (let i = 0; i < 8; i++) {
      const u = z - d / 2 + ((i + 0.5) * d) / 8;
      box(face, y + 1.92, u, 0.25, f === 1 ? 3 : 2.13, 4.9, deep);
      box(face + side * 0.1, y + 2.52, u, 0.11, 0.82, 4.77, glass);
      for (let j = -2; j <= 2; j++)
        box(face + side * 0.17, y + 2, u + j, 0.1, 3, 0.062, 0x252f35);
      box(face + side * 0.11, y + 1.96, u, 0.14, 0.094, 5, 0x27333a);
      box(face, y + 1.97, u - 2.73, 0.62, 3.8, 0.52, red);
      if (i % 2 === 0 && f === 2) {
        box(face + side * 0.41, y + 0.84, u, 0.7, 0.87, 1.32, white);
        form(
          "cylinder",
          face + side * 0.78,
          y + 0.84,
          u,
          0.66,
          0.1,
          0.66,
          0x646d74,
          0,
          0,
          pi / 2,
        );
      }
    }
    for (let i = -2; i <= 2; i++) {
      box(x + i * 4.7, y + 2, z + (side * d) / 2, 4.13, 1.9, 0.2, deep);
      for (let j = -1; j <= 1; j++)
        box(
          x + i * 4.7 + j,
          y + 2,
          z + side * (d / 2 + 0.11),
          0.09,
          1.91,
          0.1,
          white,
        );
    }
    box(x + side * (w / 2 - 1.48), y + 1.92, edge, 3, 3.84, 0.68, red);
  }
  box(x, y + 1.9, edge + 1.93, 15.6, 3.8, 4.26, cream);
  box(x, y + 1.98, edge + 4.11, 10, f === 1 ? 3.33 : 1.86, 0.24, deep);
  for (let i = -3; i <= 3; i++)
    box(
      x + i * 1.42,
      y + 1.98,
      edge + 4.25,
      0.1,
      f === 1 ? 3.36 : 1.88,
      0.16,
      0x8a9899,
    );
  for (const side of [-1, 1]) {
    box(x + side * 7.34, y + 1.98, edge + 4.1, 1.05, 3.95, 0.44, red);
    box(x + side * 7.85, y + 1.98, edge + 2.1, 0.27, 1.96, 3.58, glass);
  }
  if (f === 1) {
    box(x, 3.63, edge + 5, 16.4, 0.44, 5.12, red);
    for (let i = 0; i < 4; i++)
      box(
        x,
        0.07 + i * 0.115,
        edge + 7.7 - i * 0.41,
        13,
        0.14 + i * 0.23,
        0.43,
        0xcdc6ba,
      );
    for (const side of [-1, 1])
      box(x + side * 6.91, 1.85, edge + 7.1, 0.55, 3.7, 0.52, cream);
    sign("อาคาร 3", "#842f2c", "#fff1d1", x, 3.63, edge + 7.59, 4.8, 0.75);
  }
  if (f === 2)
    caps.push(() => {
      const h = 2 * story;
      box(x, h + 2, z, w, 4, d, cream);
      for (let i = 0; i <= 8; i++) {
        const u = z - d / 2 + (i * d) / 8;
        for (const side of [-1, 1]) {
          const face = x + (side * w) / 2;
          if (i < 8) box(face, h + 2.32, u + 2.75, 0.21, 2.8, 5.32, deep);
          box(face, h + 2, u, 0.65, 4.1, 0.56, red);
        }
      }
      for (const side of [-1, 1]) {
        box(x + side * (w / 2 - 1.48), h + 2, edge, 3, 4.1, 0.68, red);
        box(x + side * 7.34, h + 0.48, edge + 4.1, 1.05, 1, 0.44, red);
      }
      form("gable", x, h + 4, z, w, 4, d, red);
      form("gable", x, h + 4, edge + 0.09, w - 6, 2.47, 0.4, cream);
      roof(x, h + 4, z, d + 1.2, w + 1.2, 4.24, 0xb54d3d, true);
      form("gable", x, h + 0.92, edge + 2, 15.7, 2.78, 4.62, cream);
      box(x, h + 0.42, edge + 2, 15.6, 1.03, 4.14, cream);
      roof(x, h + 0.97, edge + 2.4, 5.3, 16.5, 2.9, 0xb44a3e, true);
      form("cone", x, h + 2.1, edge + 4.42, 0.83, 1.63, 0.27, brass);
      coveredPassage(k);
    });
}
// Paired projecting towers frame the assembly court. Only the right-hand
// tower carries a clock. Local u is horizontal when facing the tower.
function courtTower(
  k: Kit,
  right: boolean,
  f: number,
  y: number,
  caps: Array<() => void>,
) {
  const { box, form, panel, drawing } = k;
  const s = right ? 1 : -1,
    x = right ? 96 : 20,
    z = 2;
  const red = 0x9e3833,
    wall = 0xfff3e6;
  const face = (
    u: number,
    v: number,
    t: number,
    w: number,
    h: number,
    d: number,
    c: number,
  ) => box(x - s * t, y + v, z + s * u, d, h, w, c);
  face(0, 1.98, 1.84, 10.6, 3.8, 4.44, f > 2 ? wall : plaster);
  face(0, 2, 4.11, 6.6, 3.8, 0.35, f > 2 ? red : deep);
  for (const i of [-1, 1]) {
    face(i * 4.28, 2, 4.13, 1.77, 2.12, 0.23, glass);
    face(i * 4.28, 2, 4.29, 0.072, 2.14, 0.11, white);
    face(i * 4.28, 2.53, 4.29, 1.76, 0.08, 0.12, white);
    face(i * 4.28, 0.31, 4.37, 2.34, 0.3, 1.15, red);
    face(i * 5.22, 2, 4.16, 0.26, 3.8, 0.4, wall);
    if (f < 3) face(i * 3.24, 2, 4.78, 0.44, 3.9, 0.53, wall);
  }
  if (f < 3) {
    for (const i of [-2, -1, 0, 1, 2])
      face(i * 1.05, 1.97, 4.36, 0.086, 3.1, 0.11, 0x808d90);
    face(0, 2.74, 4.38, 6.18, 0.09, 0.1, white);
    face(0, 3.11, 4.32, 6.14, 0.59, 0.07, glass);
  }
  if (f === 2) {
    face(0, 0.29, 4.5, 11.8, 0.72, 2.6, red);
    face(0, 1.37, 5.66, 11.7, 0.13, 0.13, deep);
    for (let i = -15; i <= 15; i++)
      face(i * 0.38, 1.01, 5.66, 0.076, 0.76, 0.08, deep);
  }
  if (f === 6 && right) {
    const clock = drawing(512, 512, (ctx) => {
      ctx.fillStyle = "#9e3833";
      ctx.fillRect(0, 0, 512, 512);
      ctx.translate(256, 256);
      ctx.fillStyle = "#fff4dc";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "bold 48px serif";
      const numerals = [
        "XII",
        "I",
        "II",
        "III",
        "IV",
        "V",
        "VI",
        "VII",
        "VIII",
        "IX",
        "X",
        "XI",
      ];
      numerals.forEach((label, i) =>
        ctx.fillText(
          label,
          205 * Math.sin((i * pi) / 6),
          -205 * Math.cos((i * pi) / 6),
        ),
      );
      for (const [angle, len] of [
        [-1.01, 116],
        [1.31, 168],
      ]) {
        ctx.save();
        ctx.rotate(angle);
        ctx.fillRect(-8, -len, 16, len + 22);
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 19, 0, 2 * pi);
      ctx.fill();
    });
    panel(clock, x - s * 4.31, y + 1.93, z, 4.23, 4.23, 0, (-s * pi) / 2);
  }
  if (f === 7)
    caps.push(() => {
      face(0, story + 0.3, 2, 11.05, 0.66, 4.86, red);
      form(
        "gable",
        x - s * 2,
        y + story + 0.57,
        z,
        11.04,
        2.55,
        4.83,
        red,
        0,
        pi / 2,
      );
      form(
        "gable",
        x - s * 4.45,
        y + story + 0.73,
        z,
        6.18,
        1.31,
        0.1,
        wall,
        0,
        pi / 2,
      );
      k.roof(x - s * 2, y + story + 0.58, z, 5.25, 11.65, 2.77, 0xa44338);
      if (right) {
        for (const dz of [-0.4, 0.4])
          box(x - 2, y + story + 4.4, z + dz, 0.08, 5.26, 0.08, deep);
        for (let i = 0; i < 5; i++)
          box(x - 2, y + story + 3 + i * 0.76, z, 0.09, 0.08, 0.92, deep);
      }
    });
}
// Accessible ground level below the main classroom block. The floor plan
// puts the large canteen behind this through corridor and seats at both ends.
function groundHall(k: Kit) {
  const { box, sign } = k;
  const apricot = 0xd98866,
    timber = 0x734534;
  box(58, 0.26, -26, 104, 0.55, 16, 0x9f9588);
  box(58, 3.71, -26, 104, 0.16, 16, 0xcac5b7);
  box(58, 2.12, -33.84, 104, 3.23, 0.21, plaster);
  for (let j = 0; j <= 16; j++) {
    const x = 6 + j * 6.5;
    for (const z of [-18.4, -23.5, -30.6]) {
      box(x, 2.07, z, 0.51, 3.3, 0.51, plaster);
      box(x, 1.13, z, 0.54, 1.19, 0.54, apricot);
      box(x, 0.64, z, 0.58, 0.19, 0.58, 0x7e6452);
    }
    box(x, 3.48, -26, 0.47, 0.42, 16, plaster);
    if (j === 16) break;
    for (const z of [-21, -27, -31]) {
      box(x + 3.25, 3.57, z, 0.27, 0.11, 1.8, 0x8e8c87);
      k.form("lamp", x + 3.25, 3.49, z, 0.18, 0.06, 1.67, 0xfffee6);
      k.pool(x + 3.25, 0.562, z, 8, 5);
    }
    if (j < 2 || j > 13) {
      box(x + 3.25, 2.14, -28.61, 6.5, 3.19, 10.52, plaster);
      box(x + 3.25, 1.12, -23.31, 6.5, 1.19, 0.17, apricot);
      box(x + 2, 1.87, -23.2, 1.67, 2.67, 0.2, timber);
      box(x + 2, 1.82, -23.08, 1.28, 2.39, 0.08, deep);
      box(x + 4.58, 2.19, -23.2, 2.53, 1.45, 0.23, glass);
      box(x + 4.58, 1.46, -23.05, 2.72, 0.12, 0.52, timber);
      box(x + 3.25, 2.09, -18.34, 6.49, 3.19, 0.21, plaster);
      box(x + 3.25, 1.1, -18.49, 6.49, 1.16, 0.18, apricot);
      box(x + 3.24, 1.89, -18.68, 2.71, 2.73, 0.31, timber);
      box(x + 3.24, 1.77, -18.85, 2.26, 2.47, 0.1, 0x986048);
      box(x + 3.24, 1.77, -18.93, 0.06, 2.45, 0.07, 0x513b34);
      continue;
    }
    box(x + 3.25, 1.13, -32.1, 5.84, 1.16, 1.67, 0xb3754d);
    box(x + 3.25, 1.75, -32.1, 5.94, 0.095, 1.78, white);
    box(
      x + 3.25,
      3,
      -31.58,
      6.1,
      0.62,
      0.22,
      [0xd8945c, 0xab5247, 0x478e94][j % 3],
    );
    for (const z of [-25, -28.5])
      for (const dx of [1.62, 4.88]) {
        const u = x + dx;
        for (const offset of [0, -0.78, 0.78]) {
          const h = offset ? 1 : 1.34;
          box(u, h, z + offset, 2.44, 0.083, offset ? 0.31 : 0.88, 0xbabfc0);
          for (const s of [-1, 1])
            box(
              u + s * 0.93,
              (h + 0.54) / 2,
              z + offset,
              0.072,
              h - 0.54,
              0.17,
              0x686e6c,
            );
        }
      }
  }
  for (const z of [-19.12, -22.51])
    for (const y of [3.14, 3.21]) box(58, y, z, 104, 0.043, 0.052, 0x7a756a);
  for (let i = 0; i < 3; i++) {
    const h = 0.2 + i * 0.164;
    box(5.15 + i * 0.32, h / 2, -21, 0.32, h, 4.05, 0xc5bdb3);
    box(5.03 + i * 0.32, h, -21, 0.033, 0.016, 4.05, deep);
    box(58, h / 2, -17.25 - i * 0.3, 69, h, 0.32, 0xccccbd);
  }
  sign("โรงอาหารใหญ่", "#893835", "#ffeed8", 36, 3.33, -18.07, 5.05, 0.59);
}
function courtyardSeats(k: Kit, x: number, z: number) {
  const { box } = k;
  const wood = 0x9f492a;
  box(x, 0.08, z, 7.2, 0.16, 7.2, 0xb98878);
  for (const side of [-1, 1]) {
    for (const cross of [true, false]) {
      const part = (
        u: number,
        y: number,
        v: number,
        w: number,
        h: number,
        d: number,
        c: number,
      ) =>
        box(
          x + (cross ? v * side : u),
          y,
          z + (cross ? u : v * side),
          cross ? d : w,
          h,
          cross ? w : d,
          c,
        );
      for (const v of [1.14, 3.15]) {
        const len = v === 1.14 ? 2.75 : 5.7;
        for (let j = 0; j < 3; j++)
          part(0, 0.68, v - 0.16 + j * 0.16, len, 0.076, 0.149, wood);
        for (const y of [0.95, 1.13])
          part(0, y, v + (v === 1.14 ? -0.24 : 0.24), len, 0.17, 0.076, wood);
        for (const s of [-1, 1]) {
          part(s * len * 0.41, 0.41, v, 0.095, 0.58, 0.38, deep);
          part(
            s * len * 0.41,
            0.86,
            v + (v === 1.14 ? -0.24 : 0.24),
            0.077,
            0.63,
            0.054,
            deep,
          );
        }
      }
    }
  }
}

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
    piece(0, 0.26, 0, w + 0.1, 0.38, d + 0.2, trim);
    const through = side && x === entranceX && f === 1;
    if (through) {
      // Leave a walkable strip through the centre of the ground floor.
      for (const s of [-1, 1])
        piece(0, 1.98, 3.25 * s, w - 0.6, 3.38, 3.1, 0x594a41);
      piece(0, 0.47, 0, w, 0.06, 3.4, 0xd9cabc);
      for (let u = -15; u <= 15; u += 3) {
        piece(u, 3.45, 0, 0.13, 0.09, 1.7, 0xfff4c7);
        for (const s of [-1, 1])
          piece(u, 1.6, 1.68 * s, 0.4, 2.4, 0.05, 0xcc8066);
      }
    } else
      piece(0, 1.98, 0, w - 0.6, 3.38, d - 4.4, f === 1 ? 0x594a41 : 0xb6a898);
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
        if (walk && f === 1) {
          // The court opens onto a shaded ground-floor arcade.
          piece(center, 1.88, face, step - 0.62, 2.87, 0.22, 0x243441);
          piece(
            center,
            2.85,
            face + 0.12 * s,
            step - 0.68,
            0.63,
            0.1,
            0x4f636d,
          );
          for (let j = -1; j <= 1; j++)
            piece(
              center + (j * (step - 0.64)) / 4,
              1.88,
              face + 0.18 * s,
              0.08,
              2.91,
              0.08,
              0xafaa9b,
            );
          piece(center, 3.46, t - s, 2.3, 0.12, 0.3, 0xffedbb);
          piece(center, 0.43, t - s, step, 0.09, 1.95, 0xa59c92);
          continue;
        }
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
        if (!walk && (i + f) % 3 === 0) {
          // Split-system condensers recessed under the outer windows.
          piece(center, 0.89, t + 0.2 * s, 1.34, 0.84, 0.7, white);
          piece(center, 0.89, t + 0.56 * s, 0.77, 0.61, 0.06, 0x61717e);
          for (let j = -2; j <= 2; j++)
            piece(
              center,
              0.89 + j * 0.11,
              t + 0.61 * s,
              0.81,
              0.035,
              0.04,
              0xc4c7c4,
            );
        }
        if (walk) {
          piece(center, 0.85, t, step - 0.38, 0.77, 0.21, white);
          piece(center, 1.16, t + 0.12 * s, step - 0.4, 0.092, 0.09, 0xe2cfb5);
          piece(center, 1.43, t, step, 0.1, 0.14, deep);
          for (let j = -2; j < 3; j++)
            piece(center + (j * step) / 5, 1.32, t, 0.065, 0.28, 0.065, deep);
          if ((i + f) % 3 !== 1) {
            piece(center, 0.97, t + s * 0.19, 1.54, 0.2, 0.41, 0x93624a);
            for (let j = -1; j <= 1; j++)
              k.form(
                "leaf",
                x + (side ? t + s * 0.26 : center + 0.43 * j),
                y + 1.21 + j * 0.047,
                z + (side ? center + 0.43 * j : t + s * 0.26),
                0.59,
                0.48,
                0.55,
                j === 1 ? 0x457744 : 0x65964e,
              );
          }
        }
      }
    }
    for (const s of [-1, 1]) {
      if (through) {
        for (const j of [-1, 1]) {
          piece((w / 2) * s, 2, j * 4.3, 0.35, 3.69, 5.2, plaster);
          piece((w / 2 + 0.2) * s, 2, j * 2.73, 0.22, 3.69, 2.06, trim);
        }
        piece((w / 2 + 0.15) * s, 3.45, 0, 0.42, 0.64, 3.42, trim);
        continue;
      }
      piece((w / 2) * s, 2, 0, 0.35, 3.69, d - 0.2, plaster);
      piece((w / 2 + 0.21) * s, 2, 0, 0.13, 3.65, d * 0.54, 0xa84139);
      piece((w / 2 + 0.29) * s, 2, 0, 0.1, 3.65, d * 0.31, plaster);
      piece((w / 2 + 0.35) * s, 2, 0, 0.08, 3.65, d * 0.19, 0xc66a55);
    }
    if (last)
      caps.push(() => {
        piece(0, story, 0, w, 0.45, d, trim);
        roof(x, y + story + 0.41, z, w + 1.7, d + 1.9, 2.7, tile, side);
        k.form(
          "gable",
          x,
          y + story + 0.38,
          z,
          d,
          2.67,
          w,
          plaster,
          0,
          side ? 0 : pi / 2,
        );
      });
  }
  if (b === 1) {
    if (f === 1) groundHall(k);
    else wing(58, -26, 104, 16, 16);
    for (const x of [13, 103]) {
      wing(x, -1, 34, 14, 6, true);
      courtTower(k, x === 103, f, y, caps);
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
      if (link.building === 3 && f === 1) {
        box(x, 0.09, z, w, 0.17, 3.8, 0xbfb5a6);
        for (const u of [x - 2.76, x + 2.76])
          box(u, 1.87, z + 1.77, 0.37, 3.75, 0.44, plaster);
        continue;
      }
      box(x, y + 0.22, z, w, 0.45, 3.8, plaster);
      for (const side of [-1, 1]) {
        const edge = z + side * 1.8;
        box(x, y + 0.28, edge, w, 0.36, 0.22, trim);
        if (link.building === 3) {
          box(x, y + 0.52, edge, w, 0.38, 0.25, plaster);
          for (let i = 1; i < 26; i++)
            box(
              link.x1 + (w * i) / 26,
              y + 1.01,
              edge,
              0.094,
              0.73,
              0.17,
              0x643627,
            );
        } else box(x, y + 0.84, edge, w, 0.72, 0.18, white);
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
  } else if (b === 2) epFloor(k, f, y, caps);
  else hallFloor(k, f, y, caps);
  const block = k.finish();
  if (last) {
    caps.forEach((build) => build());
    const cap = k.finish();
    cap.name = "roof";
    block.add(cap);
  }
  return block;
}
// Under the canopy from the driveway to the bridge. Leave the centre open
// at ground level. The cream bridge spans the far end above the passage.
function coveredPassage(k: Kit) {
  const { box, form, rod, roof, panel, drawing } = k;
  const left = blocks.three.x + blocks.three.width / 2,
    right = 6;
  const cx = (left + right) / 2,
    red = 0x742e2d,
    steel = 0xaeb6b7;
  roof(cx, 6.87, -4.8, 28.6, 6.4, 0.85, 0x923631, true);
  const paving = drawing(384, 1536, (c) => {
    c.fillStyle = "#84776b";
    c.fillRect(0, 0, 384, 1536);
    for (let j = 0; j < 128; j++) {
      for (let i = -1; i < 16; i++) {
        const x = i * 24 + (j % 2) * 12;
        const v = Math.sin(i * 122 + j * 17) * 7;
        c.fillStyle =
          "hsl(" + (i % 5 === 0 ? 156 : 26) + " 14% " + (61 + v) + "%)";
        c.fillRect(x, j * 12, 23, 11);
      }
    }
    for (const x of [95, 280, 290]) {
      c.fillStyle = x === 95 ? "#ac363047" : "#245a9677";
      c.fillRect(x, 0, 4, 1536);
    }
  });
  panel(paving, cx, 0.087, -4.25, 6, 29.5, -pi / 2);
  for (const s of [-1, 1]) {
    box(
      cx + s * 1.55,
      7.09,
      -4.8,
      3.26,
      0.08,
      28.38,
      0x868d94,
      0,
      0,
      -s * 0.26,
    );
    for (let j = 0; j < 5; j++) {
      const offset = j * 0.71;
      box(
        cx + s * offset,
        7.37 - offset * 0.27,
        -4.8,
        0.075,
        0.095,
        28.3,
        steel,
      );
    }
  }
  for (let j = 0; j <= 7; j++) {
    const z = 9.2 - j * 4;
    box(0.5, 3.36, z, 0.24, 6.7, 0.25, red);
    box(0.5, 0.29, z, 0.43, 0.56, 0.43, 0xa04a3c);
    box(5.8, 3.55, z, 0.24, 6.95, 0.2, red);
    rod([5.74, 4.05, z], [4.83, 6.59, z], 0.16, red);
    box(cx, 6.41, z, 5.85, 0.09, 0.09, steel);
    for (const s of [-1, 1]) {
      rod([cx, 7.35, z], [cx + 2.9 * s, 6.54, z], 0.1, steel);
      for (let i = 0; i < 4; i++) {
        const x = cx + i * s * 0.7;
        rod([x, 7.33 - 0.19 * i, z], [x, 6.4, z], 0.058, steel);
        rod([x, 6.41, z], [x + s * 0.7, 7.13 - 0.19 * i, z], 0.067, steel);
      }
    }
    if (j % 2 === 1) {
      rod([cx, 7.3, z], [cx, 6.18, z], 0.045, deep);
      form("cylinder", cx, 6.15, z, 0.54, 0.13, 0.54, deep);
      form("lamp", cx, 6.06, z, 0.4, 0.075, 0.4, 0xfffee1);
      k.pool(cx, 0.101, z, 6.4, 10);
    }
    if (j === 7) continue;
    const u = z - 2;
    box(5.86, 0.66, u, 0.48, 1.25, 4, 0xdb8968);
    box(5.7, 2.2, u, 0.2, 1.97, 3.92, 0x243039);
    box(5.55, 2.77, u, 0.13, 0.074, 3.96, 0x62554c);
    for (let i = -2; i <= 2; i++)
      box(5.57, 2.2, u + i * 0.8, 0.11, 1.97, 0.06, 0x554a43);
    box(5.27, 3.52, u, 1.2, 0.13, 4, 0xd9c4ae, 0, 0, 0.19);
    for (let i = 0; i < 12; i++)
      box(
        5.25,
        3.6,
        u - 1.84 + i * 0.33,
        1.19,
        0.067,
        0.033,
        white,
        0,
        0,
        0.19,
      );
    box(5.39, 4.11, u, 0.59, 0.85, 1.22, 0xece9de);
    form("cylinder", 5.08, 4.11, u, 0.66, 0.067, 0.66, 0x54636b, 0, 0, pi / 2);
    for (let i = -2; i <= 2; i++)
      box(5.03, 4.11 + i * 0.102, u, 0.037, 0.022, 0.56, 0xb0b8bc);
    box(0.53, 3.54, u, 0.21, 0.24, 4, red);
  }
  for (const z of [-9, -12, -15]) {
    box(4.96, 0.62, z, 1.07, 1.2, 1.85, 0xa23829);
    box(4.96, 1.24, z, 1.12, 0.08, 1.9, 0xe58641);
    for (const t of [-0.68, 0.68])
      form("cylinder", 4.47, 0.18, z + t, 0.27, 0.15, 0.27, deep, 0, 0, pi / 2);
  }
  for (let i = 0; i < 3; i++)
    box(
      0.98 + i * 0.16,
      0.82,
      -6 + i * 1.56,
      0.09,
      1.77,
      1.46,
      i % 2 ? 0xe3c398 : 0xbd9477,
      0,
      0,
      0.33,
    );
}

// The assembly court still has painted lines but no baskets. All sports
// equipment is inside a single hall. Each bay opens onto the same lane.
function indoorSports(k: Kit, hallRoof: T.Group) {
  const { box, rod, panel, drawing } = k;
  // One slab, a clear strip along the pitch and a shared entrance in front.
  const cx = -55.72;
  box(-56, 0.08, -9, 28, 0.16, 52, 0x809897);
  box(-68.25, 0.17, -9, 3.38, 0.02, 51.66, 0xa7b4b1);
  for (let j = 0; j < 7; j++)
    box(-68.25, 0.19, -34.4 + j * 8.4, 3.3, 0.02, 0.08, white);
  for (const [index, zone] of sportsZones.entries()) {
    const { z, depth, width, color, axis } = zone;
    const across = axis === "z";
    const length = across ? width : depth;
    const breadth = across ? depth : width;
    // The hoops face each other across the frontage, while the goals
    // face the lane and pitch. Keep the equipment aligned with the paint.
    const baseline = (length * 484) / 1088;
    const sideline =
      index === 2 ? 5.35 : index === 0 ? 7.55 : (breadth * 324) / 768;
    const paint = drawing(1088, 768, (c) => {
      c.fillStyle = color;
      c.fillRect(0, 0, 1088, 768);
      const inset = (sideline / breadth) * 768;
      c.fillStyle = ["#295580", "#14685f", "#a94f39"][index];
      c.fillRect(0, 0, 1088, 384 - inset);
      c.fillRect(0, 384 + inset, 1088, 384 - inset);
      c.translate(544, 384);
      c.scale(1, inset / 324);
      c.translate(-544, -384);
      c.strokeStyle = "#f9f4dc";
      c.lineWidth = 6;
      c.strokeRect(60, 60, 968, 648);
      c.beginPath();
      c.moveTo(544, 60);
      c.lineTo(544, 708);
      c.stroke();
      if (index === 2) {
        c.strokeRect(381, 60, 326, 648);
        for (const x of [60, 1028]) {
          c.fillStyle = "#fff7de";
          c.fillRect(x, 21, 4, 20);
          c.fillRect(x, 728, 4, 20);
        }
      } else {
        c.beginPath();
        // Use metre-based radii even on the narrow central strip.
        const xScale = 1088 / length,
          yScale = 324 / sideline;
        const radius = index === 1 ? 1.7 : 1.4;
        c.ellipse(544, 384, radius * xScale, radius * yScale, 0, 0, 2 * pi);
        c.stroke();
        for (const s of [-1, 1]) {
          const x = 544 - 484 * s;
          c.beginPath();
          const arcRadius = index === 1 ? 2.65 : 5.35;
          c.ellipse(
            x,
            384,
            arcRadius * xScale,
            arcRadius * yScale,
            0,
            s > 0 ? -pi / 2 : pi / 2,
            s > 0 ? pi / 2 : 1.5 * pi,
          );
          c.stroke();
          if (index === 0) {
            c.strokeRect(x, 296, s * 181, 176);
            c.beginPath();
            c.ellipse(
              x + s * 181,
              384,
              1.25 * xScale,
              1.25 * yScale,
              0,
              0,
              2 * pi,
            );
            c.stroke();
          } else {
            c.fillStyle = "#fff";
            c.beginPath();
            c.arc(x + s * 139, 384, 8, 0, 2 * pi);
            c.fill();
          }
        }
      }
    });
    panel(paint, cx, 0.19, z, length, breadth, -pi / 2, across ? pi / 2 : 0);
    const label = drawing(512, 98, (c) => {
      c.fillStyle = "#132f46";
      c.fillRect(0, 0, 512, 98);
      c.font = "bold 75px sans-serif";
      c.fillStyle = "white";
      c.textAlign = "center";
      c.fillText(zone.title, 256, 74, 484);
    });
    panel(
      label,
      -43.45,
      0.23,
      z,
      Math.min(12, width - 0.48),
      2.52,
      -pi / 2,
      pi / 2,
    );
    for (const s of [-1, 1]) {
      if (index === 0) {
        const post = z + (baseline + 0.53) * s,
          board = post - s * 1.02;
        box(cx, 1.85, post, 0.17, 3.56, 0.21, deep);
        box(cx, 0.92, post, 0.34, 1.46, 0.38, 0x173c70);
        box(cx, 3.33, post - s * 0.51, 0.14, 0.14, 1.02, deep);
        box(cx, 3.52, board, 1.92, 1.16, 0.11, white);
        for (const side of [-1, 1]) {
          box(
            cx + side * 0.32,
            3.36,
            board - s * 0.065,
            0.045,
            0.46,
            0.027,
            trim,
          );
          box(
            cx,
            3.36 + side * 0.23,
            board - s * 0.065,
            0.67,
            0.045,
            0.027,
            trim,
          );
        }
        const rim = board - s * 0.35;
        for (let i = 0; i < 12; i++) {
          const point = (n: number): XYZ => [
            cx + 0.276 * Math.sin((n * pi) / 6),
            3.02,
            rim + 0.276 * Math.cos((n * pi) / 6),
          ];
          rod(point(i), point(i + 1), 0.06, trim);
          rod(
            point(i),
            [
              cx + 0.17 * Math.sin((i * pi) / 6),
              2.64,
              rim + 0.17 * Math.cos((i * pi) / 6),
            ],
            0.019,
            white,
          );
        }
      } else if (index === 1) {
        const x = cx + baseline * s;
        for (const side of [-1, 1]) {
          rod(
            [x, 0.19, z + side * 1.5],
            [x, 2.23, z + side * 1.5],
            0.106,
            white,
          );
          rod(
            [x, 2.23, z + side * 1.5],
            [x + s * 0.89, 0.19, z + side * 1.5],
            0.07,
            white,
          );
        }
        rod([x, 2.23, z - 1.5], [x, 2.23, z + 1.5], 0.12, white);
        for (let i = -8; i <= 8; i++)
          rod(
            [x, 2.21, z + i * 0.185],
            [x + s * 0.89, 0.19, z + i * 0.185],
            0.027,
            white,
          );
      } else
        box(cx, 1.45, z + (sideline + 0.5) * s, 0.15, 2.63, 0.15, 0x144779);
    }
    if (index === 2) {
      const end = sideline + 0.5;
      for (let i = 0; i <= 8; i++) {
        const y = 1.46 + i * 0.132;
        rod(
          [cx, y, z - end],
          [cx, y, z + end],
          i === 8 ? 0.095 : 0.026,
          i === 8 ? white : deep,
        );
      }
      for (let i = -27; i <= 27; i++)
        box(cx, 1.99, z + i * 0.21, 0.025, 1.06, 0.025, deep);
    }
  }
  // Ball-stop netting on the ends and along the front, with the opening
  // facing the middle bay. Keep the roof cutaway legible from above.
  const mesh = drawing(128, 128, (c) => {
    c.strokeStyle = "#264758";
    c.lineWidth = 2;
    c.beginPath();
    for (let i = 0; i <= 128; i += 16) {
      c.moveTo(i, 0);
      c.lineTo(i, 128);
      c.moveTo(0, i);
      c.lineTo(128, i);
    }
    c.stroke();
  });
  mesh.map!.wrapS = mesh.map!.wrapT = T.RepeatWrapping;
  mesh.map!.repeat.set(2.5, 2);
  mesh.side = T.DoubleSide;
  mesh.alphaTest = 0.38;
  function net(x: number, z: number, dx: number, dz: number) {
    const distance = Math.hypot(dx, dz),
      steps = Math.ceil(distance / 5);
    rod([x, 3.68, z], [x + dx, 3.68, z + dz], 0.071, deep);
    for (let i = 0; i <= steps; i++) {
      box(
        x + (dx * i) / steps,
        1.91,
        z + (dz * i) / steps,
        0.095,
        3.58,
        0.095,
        deep,
      );
      if (i === steps) continue;
      panel(
        mesh,
        x + (dx * (i + 0.5)) / steps,
        1.91,
        z + (dz * (i + 0.5)) / steps,
        distance / steps,
        3.52,
        0,
        dx === 0 ? pi / 2 : 0,
      );
    }
  }
  for (const z of [-35, 17]) net(-70, z, 28, 0);
  const courts = k.finish();
  // Lift the front panels with the roof so the names stay readable.
  // Open both bays at the black-and-yellow bollards.
  net(-42, -35, 0, 37);
  net(-42, 13.6, 0, 3.4);
  const front = k.finish();
  front.userData.place = 5;
  hallRoof.add(front);
  courts.userData.place = 5;
  return courts;
}

function cooperative(k: Kit) {
  const { box, sign, form } = k;
  box(3, 1.88, -29, 5.96, 3.65, 8, plaster);
  box(3, 0.1, -24.17, 5.92, 0.2, 1.66, 0xcac7b8);
  box(3, 1.41, -24.93, 5.6, 2.48, 0.16, deep);
  for (const x of [1.14, 4.86]) {
    box(x, 0.49, -24.8, 1.73, 0.62, 0.18, trim);
    for (let j = 0; j < 4; j++) {
      const y = 0.83 + j * 0.38;
      box(x, y, -24.77, 1.67, 0.045, 0.21, white);
      for (let i = 0; i < 8; i++)
        box(
          x + (i - 3.5) * 0.19,
          y + 0.14,
          -24.76,
          0.15,
          0.21 + (i % 3) * 0.03,
          0.09,
          [0xf4bb44, 0x63b3a1, 0xd76351, 0xbcdce7][(j + (i >> 1)) % 4],
        );
    }
    for (const u of [-0.82, 0, 0.82])
      box(x + u, 1.58, -24.62, 0.05, 1.65, 0.06, 0xb8c6ca);
  }
  for (const s of [-1, 1]) {
    box(3 + s * 0.46, 1.34, -24.81, 0.86, 2.21, 0.05, glass);
    box(3 + s * 0.09, 1.21, -24.73, 0.035, 0.54, 0.1, white);
  }
  box(3, 3.49, -24.46, 5.94, 0.14, 1.24, trim);
  sign("สหกรณ์โรงเรียน", "#085859", "white", 3, 2.94, -24.33, 5.53, 0.85);
  form("lamp", 3, 2.48, -24.53, 5.32, 0.065, 0.2, 0xffe8bb);
  const shop = k.finish();
  shop.userData.place = 27;
  return shop;
}

function swimmingPool(k: Kit) {
  const { box, rod, drawing, panel, sign } = k;
  box(22, 0.15, 54, 24, 0.3, 17, 0xebdeca);
  box(22, 0.305, 54, 20.5, 0.04, 12.5, white);
  const water = drawing(1200, 720, (c) => {
    const blue = c.createLinearGradient(0, 0, 0, 720);
    blue.addColorStop(0, "#087790");
    blue.addColorStop(0.58, "#23bfce");
    blue.addColorStop(1, "#0988b1");
    c.fillStyle = blue;
    c.fillRect(0, 0, 1200, 720);
    c.fillStyle = "#085075";
    for (let y = 60; y < 720; y += 120) {
      c.fillRect(58, y - 4, 1086, 8);
      for (const x of [54, 1140]) c.fillRect(x, y - 25, 8, 50);
    }
    for (let i = 0; i < 1200; i += 15) {
      c.fillStyle = "#ffffff24";
      c.fillRect(i, 0, 1, 720);
      c.fillRect(0, i, 1200, 1);
    }
    c.lineWidth = 2.5;
    c.strokeStyle = "#d3ffff61";
    for (let i = 0; i < 1600; i++) {
      const x = 600 + 610 * Math.sin(i * 63.7),
        y = 360 + 362 * Math.sin(i * 5.48);
      c.beginPath();
      c.moveTo(x, y);
      c.bezierCurveTo(x + 7, y - 6, x + 10, y + 6, x + 23, y);
      c.stroke();
    }
  });
  panel(water, 22, 0.34, 54, 20, 12, -pi / 2);
  for (let i = 0; i < 6; i++) {
    const z = 49 + i * 2;
    box(11.45, 0.55, z, 0.4, 0.46, 0.46, white);
    box(11.45, 0.82, z, 0.76, 0.11, 0.76, 0x14619e);
    if (i)
      for (let j = 0; j < 40; j++)
        box(
          12.25 + j * 0.5,
          0.39,
          z - 1,
          0.48,
          0.083,
          0.088,
          j < 6 || j > 33 ? trim : j % 2 ? white : 0x186ba0,
        );
  }
  for (const z of [48, 60]) {
    const s = z === 60 ? 1 : -1;
    for (const x of [30, 30.62]) {
      rod([x, 0.31, z + s * 0.54], [x, 1.1, z + s * 0.54], 0.066, white);
      rod([x, 1.1, z + s * 0.54], [x, 1.1, z - s * 0.14], 0.066, white);
      rod([x, 1.1, z - s * 0.14], [x, 0.34, z - s * 0.14], 0.066, white);
    }
    for (let j = 0; j <= 11; j++)
      box(11 + j * 2, 0.92, 54 + s * 8.25, 0.055, 1.32, 0.055, deep);
    for (const y of [0.52, 1.49])
      box(22, y, 54 + s * 8.25, 22, 0.066, 0.066, deep);
  }
  for (const z of [51.5, 56.5]) box(33.54, 1.96, z, 0.19, 3.44, 0.19, white);
  box(33.54, 3.66, 54, 2.64, 0.17, 6, 0x29659a);
  sign("สระว่ายน้ำ", "#145781", "white", 33.54, 3.31, 57, 2.63, 0.55);
  const basin = k.finish();
  basin.userData.place = 26;
  return basin;
}

// All small gate structures share the direction of the pavement. The street
// crossing and the approach to building 1 stay on the main school axes.
function atEntrance(k: Kit, place?: number) {
  const group = k.finish();
  const [x, z] = gatePoint(0, 0);
  group.rotation.y = gateYaw;
  group.position.set(x, 0, z);
  if (place) group.userData.place = place;
  return group;
}

function checkpoint(k: Kit) {
  const { box, form, drawing, panel } = k;
  const metal = 0x6a737a;
  // Booth window and desk face arrivals from the right of the sketch.
  box(7.15, 0.1, 3.56, 5.05, 0.2, 4.8, 0xbab9ac);
  box(7.15, 1.77, 3.56, 4.64, 3.2, 4.4, 0xf7eed6);
  box(7.15, 3.43, 3.56, 4.66, 0.14, 4.44, 0x953035);
  box(9.5, 1.97, 3.46, 0.1, 1.64, 2.43, metal);
  form("lamp", 9.57, 1.98, 3.46, 0.07, 1.47, 2.25, 0xffdf9e);
  box(9.62, 1.98, 3.46, 0.059, 1.48, 0.061, metal);
  box(9.68, 1.19, 3.46, 0.45, 0.091, 2.58, white);
  box(7.18, 1.95, 1.32, 3.52, 1.5, 0.1, glass);
  for (const u of [5.42, 6.59, 7.77, 8.94])
    box(u, 1.95, 1.25, 0.066, 1.5, 0.055, deep);
  const sign = drawing(512, 128, (c) => {
    c.fillStyle = "#fff2ce";
    c.fillRect(0, 0, 512, 128);
    c.fillStyle = "#653b26";
    c.textAlign = "center";
    c.font = "bold 78px sans-serif";
    c.fillText("ป้อมยาม", 256, 95);
  });
  panel(sign, 9.66, 2.55, 3.5, 1.58, 0.4, 0, pi / 2);
  for (const [z, h, w] of [
    [4.04, 1.04, 0.96],
    [3.06, 0.66, 0.54],
  ]) {
    box(10.15, h, z, 0.6, 0.065, w, 0xb57642);
    for (const dx of [-0.23, 0.23])
      for (const dz of [-1, 1])
        box(10.15 + dx, h / 2, z + dz * (w / 2 - 0.06), 0.042, h, 0.042, deep);
    if (w < 0.6) box(9.9, 0.95, z, 0.055, 0.58, w, 0xb57642);
  }
  // Only the pedestrian lane passes between these posts.
  for (const v of [-1.13, 1.13]) {
    box(9.48, 1.68, v, 0.52, 3.32, 0.42, 0x888890);
    box(9.48, 3.28, v, 0.68, 0.18, 0.65, white);
    form("ball", 9.48, 3.64, v, 0.4, 0.44, 0.4, white);
  }
  return atEntrance(k, 13);
}

function pedestrianEntrance(k: Kit) {
  const { box, rod, panel, drawing, form } = k;
  // Continuous covered pavement past the two adjoining rooms.
  box(8.85, 0.1, 0, 20.2, 0.2, 2.57, 0xe2d5bd);
  for (let i = 0; i < 29; i++)
    box(-1.17 + i * 0.72, 0.205, 0, 0.018, 0.008, 2.53, 0xb7aa95);
  box(2.42, 1.68, 3.56, 4.84, 3.34, 4.4, plaster);
  box(2.42, 3.42, 3.56, 4.85, 0.15, 4.44, 0x506c7e);
  box(2.42, 1.7, 1.29, 4.81, 2.59, 0.14, deep);
  for (const x of [0.51, 1.51, 2.51, 3.51, 4.41])
    box(x, 1.72, 1.2, x > 4 ? 0.71 : 0.945, 2.4, 0.045, glass);
  box(1.71, 1.58, 1.15, 2.56, 2.33, 0.075, white);
  const mirror = drawing(384, 384, (c) => {
    const g = c.createLinearGradient(0, 0, 100, 384);
    g.addColorStop(0, "#7898ae");
    g.addColorStop(0.55, "#def7ff");
    g.addColorStop(1, "#8aaabd");
    c.fillStyle = g;
    c.fillRect(0, 0, 384, 384);
    for (const x of [80, 149, 380]) {
      c.fillStyle = "#ffffff75";
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x + 42, 0);
      c.lineTo(x - 130, 384);
      c.lineTo(x - 172, 384);
      c.fill();
    }
  });
  panel(mirror, 1.71, 1.58, 1.105, 2.39, 2.25, 0, pi);
  box(3.67, 0.97, 0.985, 0.15, 1.56, 0.15, deep);
  box(3.67, 1.79, 0.985, 0.71, 0.89, 0.17, deep);
  form("lamp", 3.67, 2.15, 0.885, 0.08, 0.08, 0.05, 0x48dfbc);
  const screen = drawing(256, 288, (c) => {
    c.fillStyle = "#076188";
    c.fillRect(0, 0, 256, 288);
    c.lineWidth = 6;
    c.strokeStyle = "#b5ffff";
    c.strokeRect(52, 20, 152, 153);
    c.fillStyle = "#98f1fc";
    c.beginPath();
    c.arc(128, 76, 31, 0, pi * 2);
    c.fill();
    c.beginPath();
    c.arc(128, 156, 46, pi, pi * 2);
    c.fill();
    c.font = "bold 44px sans-serif";
    c.textAlign = "center";
    c.fillStyle = "white";
    c.fillText("สแกนหน้า", 128, 246, 240);
  });
  panel(screen, 3.67, 1.73, 0.885, 0.63, 0.7, 0, pi);
  const scanner = atEntrance(k, 29);
  for (const u of [2.2, 5.64, 12.59, 16.18]) {
    box(u, 1.78, -1.17, 0.12, 3.54, 0.12, 0x428197);
    rod([u, 2.76, -1.17], [u, 3.38, -0.48], 0.064, white);
  }
  // Pink planters stand at the curb, clear of the pedestrian strip.
  for (const u of [6.34, 7.76, 11.34]) {
    box(u, 0.38, -1.41, 1.35, 0.62, 0.5, 0x955640);
    for (let i = -2; i <= 2; i++) {
      form("ball", u + i * 0.25, 0.89, -1.41, 0.46, 0.54, 0.51, 0x518947);
      form("leaf", u + i * 0.25, 1.13, -1.35, 0.24, 0.2, 0.28, 0xd3437a);
    }
  }
  const rail = atEntrance(k);
  const red = 0x952f38;
  for (const h of [3.24, 3.45, 3.66]) {
    box(7.04, h, 3.56, 4.95, 0.21, 5.21, red);
    form("cylinder", 9.48, h, 3.56, 1.66, 0.21, 5.21, red);
  }
  box(9.55, 4, 1.98, 0.18, 0.47, 0.61, deep);
  box(9.65, 4, 1.98, 0.04, 0.38, 0.52, white);
  box(2.24, 3.47, 3.63, 5.32, 0.19, 5.02, 0x608399);
  box(8.39, 3.47, -0.06, 17.38, 0.16, 2.79, 0x83959c);
  for (let i = 0; i < 20; i++)
    box(0.09 + i * 0.88, 3.59, -0.06, 0.038, 0.07, 2.84, 0xb9c8d0);
  for (const u of [2.3, 5.4, 8.3, 11.3, 14.8])
    form("lamp", u, 3.35, 0.04, 1.25, 0.05, 0.1, 0xfff8c8);
  const awning = atEntrance(k, 28);
  for (let i = 0; i < 3; i++)
    box(
      entranceX,
      0.08 * (i + 1),
      17.05 - i * 0.32,
      3.35,
      0.16 * (i + 1),
      0.34,
      0xdacfb9,
    );
  // Keep the road free of columns below the high span.
  for (const x of [entranceX - 1.35, entranceX + 1.35])
    for (const z of [16.75, 24.1]) {
      box(x, 2.44, z, 0.14, 4.88, 0.14, white);
      for (const s of [-1, 1])
        rod([x, 4.12, z], [x, 4.85, z + s * 0.85], 0.08, white);
    }
  const posts = k.finish();
  posts.add(rail);

  for (const s of [-1, 1]) {
    box(
      entranceX + s * 0.78,
      5.08,
      20.93,
      1.65,
      0.13,
      9.9,
      0x79929e,
      0,
      0,
      -s * 0.15,
    );
    box(entranceX + s * 1.35, 4.82, 20.93, 0.12, 0.17, 9.9, white);
  }
  for (let i = 0; i < 10; i++) {
    const z = 16.11 + i * 1.06;
    box(entranceX, 4.76, z, 2.84, 0.077, 0.089, white);
    for (const s of [-1, 1])
      rod([entranceX, 5.14, z], [entranceX + s * 1.41, 4.77, z], 0.05, white);
  }
  const walkCover = k.finish();
  walkCover.add(awning);
  walkCover.userData.place = 28;
  return { scanner, posts, walkCover };
}

function walkingLine(k: Kit) {
  const { rod, form } = k;
  for (const [i, [x, z]] of entryWalk.entries()) {
    const last = i === entryWalk.length - 1;
    form(
      "cylinder",
      x,
      0.32,
      z,
      last || !i ? 0.98 : 0.46,
      0.1,
      last || !i ? 0.98 : 0.46,
      white,
    );
    form(
      "cylinder",
      x,
      0.38,
      z,
      last || !i ? 0.74 : 0.32,
      0.07,
      last || !i ? 0.74 : 0.32,
      0x009969,
    );
    if (last) break;
    const [u, v] = entryWalk[i + 1];
    rod([x, 0.31, z], [u, 0.31, v], 0.61, white);
    rod([x, 0.4, z], [u, 0.4, v], 0.44, 0x008957);
    const d = Math.hypot(u - x, v - z),
      dx = (u - x) / d,
      dz = (v - z) / d;
    for (let t = 1.6; t < d; t += 2.6)
      for (const s of [-1, 1]) {
        const a = x + dx * t,
          b = z + dz * t;
        rod(
          [a, 0.59, b],
          [a - dx * 0.37 + s * dz * 0.3, 0.59, b - dz * 0.37 - s * dx * 0.3],
          0.13,
          white,
        );
      }
  }
  // Draw the route over the gate eaves without changing shared materials.
  const route = k.finish();
  route.renderOrder = 10;
  for (const mesh of route.children) {
    if (!(mesh instanceof T.InstancedMesh)) continue;
    mesh.material = new T.MeshBasicMaterial({
      depthTest: false,
      depthWrite: false,
    });
    mesh.castShadow = mesh.receiveShadow = false;
  }
  return route;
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
    for (let i = -4; i <= 4; i++) {
      const v = z + i * 3.15;
      box(-139.92, 1.61, v, 0.13, 3.05, 0.13, 0x909ca2);
      for (const t of [-1, 1])
        rod([-139.9, 0.27, v], [-139.9, 1.91, v + t * 1.53], 0.068, white);
    }
    for (const y of [0.28, 1.93, 2.94])
      box(-139.9, y, z, 0.11, 0.08, 28.9, white);
    for (const side of [-1, 1]) {
      const mat = drawing(768, 146, (c) => {
        const color =
          z < 0
            ? side === 1
              ? "#942152"
              : "#197658"
            : side === 1
              ? "#164487"
              : "#af582b";
        c.fillStyle = color;
        c.fillRect(0, 0, 768, 146);
        for (let i = -4; i < 26; i++) {
          c.fillStyle = i % 2 ? "#ffffff21" : "#00000014";
          c.beginPath();
          c.moveTo(i * 35, 0);
          c.lineTo(120 + i * 35, 146);
          c.lineTo(30 + i * 35, 146);
          c.fill();
        }
        c.fillStyle = "white";
        c.font = "bold italic 80px sans-serif";
        c.textAlign = "center";
        c.fillText("NTUN", 384, 100);
      });
      for (const t of [-1, 1])
        box(-139.55, 8.53, z + side * 7 + t * 6.72, 0.11, 3.46, 0.11, deep);
      panel(mat, -139.46, 8.84, z + side * 7, 13.51, 2.39, 0, pi / 2);
    }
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
  box(-145, 3.88, 4, 6.1, 0.24, 6.1, 0xc4cbce);
  for (const z of [2.3, 5.7]) box(-145, 1.85, z, 0.2, 3.7, 0.2, white);
  const court = drawing(1024, 612, (c) => {
    c.fillStyle = "#408c84";
    c.fillRect(0, 0, 1024, 612);
    c.fillStyle = "#a34845";
    c.fillRect(39, 22, 946, 568);
    c.fillStyle = "#3b6696";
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
      c.arc(
        x,
        306,
        222,
        s === 1 ? -pi / 2 : pi / 2,
        s === 1 ? pi / 2 : 1.5 * pi,
      );
      c.stroke();
      c.beginPath();
      c.arc(x + 179 * s, 306, 55, 0, 2 * pi);
      c.stroke();
    }
  });
  panel(court, 58, 0.16, -0.5, 54, 30, -pi / 2);
  for (let j = 0; j < 7; j++) {
    const z = 3 + j * 1.65;
    box(-41.33, 0.57, z, 0.18, 1.14, 0.18, 0x213343);
    for (const y of [0.44, 0.85]) box(-41.33, y, z, 0.19, 0.16, 0.19, 0xf8bc37);
  }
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
function coveredRoof(k: Kit) {
  const { box, rod, roof } = k;
  for (const s of [-1, 1]) {
    for (let j = 0; j <= 10; j++) {
      const z = -35 + j * 5.2,
        x = -56 + 14 * s;
      box(x, 5.8, z, 0.58, 11.6, 0.58, white);
      box(x, 1.3, z, 0.65, 2.6, 0.65, 0x164783);
      for (let n = 0; n < 7; n++) {
        const u = x - s * n * 2,
          h = 11.65 + n * 0.6;
        rod([u, h, z], [u - s, h - 0.47, z], 0.12, 0x6a7882);
        rod([u - s, h - 0.47, z], [u - 2 * s, h + 0.6, z], 0.12, 0x6a7882);
      }
      rod([x, 8.8, z], [x - 4 * s, 12.2, z], 0.38, trim);
      rod([x, 11, z], [-56, 15.75, z], 0.5, plaster);
    }
    box(-56 + s * 14, 11.34, -9, 0.7, 0.52, 53, trim);
  }
  roof(-56, 11.7, -9, 54, 30, 4.5, 0xcf7359, true);

  const hall = k.finish();
  hall.userData.place = 5;
  return hall;
}
function barrier(k: Kit, x: number, z: number, length: number, angle = 0) {
  const { rod, form } = k;
  const pt = (u: number, y: number): XYZ => [
    x + u * Math.cos(angle),
    y,
    z + u * Math.sin(angle),
  ];
  for (const h of [0.24, 1.14])
    rod(pt(-length / 2, h), pt(length / 2, h), 0.066, trim);
  const n = Math.ceil(length / 0.19);
  for (let i = 0; i <= n; i++) {
    const end = i === 0 || i === n,
      u = length * (i / n - 0.5);
    rod(
      pt(u, end ? 0.12 : 0.24),
      pt(u, 1.15),
      end ? 0.074 : 0.038,
      end ? trim : white,
    );
    if (end)
      form("cylinder", ...pt(u, 0.1), 0.2, 0.09, 0.2, deep, pi / 2, -angle);
  }
}
function bollard(k: Kit, x: number, z: number) {
  k.box(x, 0.052, z, 0.55, 0.09, 0.55, trim);
  k.form("cone", x, 0.5, z, 0.45, 0.89, 0.45, 0xd2402e);
  for (const [y, w] of [
    [0.42, 0.324],
    [0.72, 0.19],
  ])
    k.form("cylinder", x, y, z, w, 0.103, w, white);
}
function gateDetails(k: Kit) {
  const { box, rod, form, sign } = k;
  for (let i = 0; i <= 24; i++) {
    const x = 42.9 + i * 0.22;
    box(x, 1.12, 25, 0.052, 2.23, 0.057, deep);
    form("cone", x, 2.3, 25, 0.12, 0.23, 0.12, brass);
  }
  for (const y of [0.42, 2.09]) box(45.6, y, 25, 5.4, 0.1, 0.14, deep);
  for (const [y, w, h] of [
    [0.35, 3.07, 0.69],
    [0.87, 2.61, 0.37],
    [1.21, 2.86, 0.29],
  ])
    box(45.72, y, 25.64, w, h, 1.34, 0xb08238);
  box(45.72, 3.57, 25.64, 2.68, 4.47, 0.29, brass);
  box(45.72, 3.57, 25.8, 2.14, 3.88, 0.048, 0x273b4d);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 17; i++)
      form(
        "leaf",
        45.72 + s * 1.24,
        1.45 + i * 0.26,
        25.87,
        0.36,
        0.52,
        0.26,
        0xe1ab4a,
        0,
        0,
        s * 0.42,
      );
    for (let i = -4; i < 5; i++)
      form(
        "leaf",
        45.72 + i * 0.3,
        3.57 + s * 2.12,
        25.88,
        0.45,
        0.38,
        0.25,
        brass,
      );
  }
  form("cone", 45.72, 6.03, 25.73, 0.89, 1.12, 0.45, brass);
  // Use the school initials in the frame.
  sign("น.ต.อ.น.", "#273b4d", "#ffdd82", 45.72, 3.45, 25.85, 1.89, 0.49);
  // Dark stone inset and white finials on the raised entrance wall.
  for (const x of [47.53, 59.47]) {
    box(x, 2.09, 24.93, 1.12, 4.12, 1.63, white);
    for (let j = 0; j < 4; j++)
      box(
        x,
        4.2 + j * 0.21,
        24.93,
        1.47 - j * 0.22,
        0.21,
        1.71 - j * 0.26,
        white,
      );
    form("cone", x, 5.19, 24.93, 0.68, 0.92, 0.76, white);
  }
  form("gable", 53.5, 3.46, 25, 4.43, 1.91, 1.1, white);
  form("cone", 53.5, 4.22, 25.59, 0.61, 1.15, 0.16, brass);
  box(54, 0.12, 27.27, 14.6, 0.22, 2.38, 0x719044);
  for (const side of [-1, 1]) {
    const x = 53.5 + side * 5.47;
    box(x, 0.57, 22.3, 1.36, 1.07, 4.04, 0x786c63);
    for (let i = 0; i < 12; i++) {
      form("ball", x, 1.34, 20.54 + i * 0.31, 1.26, 0.95, 0.83, 0x4c7236);
      for (let n = -1; n <= 1; n++)
        form(
          "ball",
          x + n * 0.41,
          1.76 - 0.34 * Math.abs(n),
          20.59 + i * 0.31,
          0.33,
          0.35,
          0.36,
          0xfdf7da,
        );
    }
  }
  barrier(k, 46.9, 28.9, 3.1, 0.73);
  bollard(k, 60.1, 32.85);
  bollard(k, 61.6, 32.8);
  rod([60.1, 0.78, 32.85], [61.6, 0.78, 32.8], 0.07, white);
}

function entrance(k: Kit) {
  const { box, rod, form, roof, sign } = k;
  const blue = 0x153966;
  // Gate pillars, globes, curved railings and the security kiosk
  for (const x of [48, 67]) {
    box(x, 1.73, 38, 0.93, 3.46, 0.93, plaster);
    for (const y of [0.3, 3, 3.38]) box(x, y, 38, 1.2, 0.19, 1.2, white);
    form("cone", x, 3.92, 38, 1.23, 1.2, 1.23, white);
    form("ball", x, 4.62, 38, 0.47, 0.47, 0.47, brass);
  }
  // Sliding gate parked behind the fence.
  for (let j = 0; j < 29; j++) {
    const x = 48 + j * 0.25,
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
  box(51.5, 0.5, 36.6, 7, 0.24, 0.1, blue);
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
  // The shrine faces the court. Stepped white masonry, red lacquer and
  // gilded bargeboards on both the street and courtyard elevations.
  const marble = 0xf6f7ff,
    lacquer = 0x882b27;
  for (const [y, w, h] of [
    [0.45, 10, 0.88],
    [1.17, 9.24, 0.64],
    [1.63, 8.62, 0.28],
    [2.2, 7.84, 1.02],
    [2.8, 8.56, 0.32],
    [3.16, 7.82, 0.45],
    [3.47, 8.16, 0.19],
  ])
    box(58.5, y, 35, w, h, w * 0.56, marble);
  for (const side of [-1, 1]) {
    const x = 58.5 + side * 2.65;
    for (const z of [33.4, 36.6]) {
      box(x, 4.99, z, 0.54, 3.08, 0.54, marble);
      box(x + side * 0.21, 5.19, z, 0.23, 2.48, 0.58, lacquer);
      for (const y of [3.69, 6.18, 6.41]) box(x, y, z, 0.69, 0.15, 0.69, brass);
    }
    const z = 35 + side * 2.37;
    form("gable", 58.5, 6.36, z, 7.24, 3.8, 0.28, lacquer);
    form("gable", 58.5, 6.54, z + side * 0.16, 5.74, 3.08, 0.14, brass);
    form("gable", 58.5, 6.68, z + side * 0.26, 4.79, 2.52, 0.12, lacquer);
    form("cone", 58.5, 7.56, z + side * 0.38, 0.88, 1.48, 0.16, brass);
  }
  for (const tier of [0, 1]) {
    const w = 8.2 - tier * 0.96,
      depth = 5.8 - tier * 0.96,
      y = 5.72 + 1.29 * tier;
    roof(58.5, y, 35, depth, w, 4.1, 0xa12f29, true);
    for (const side of [-1, 1]) {
      const z = 35 + side * (depth / 2 + 0.1);
      for (const dir of [-1, 1]) {
        const x = 58.5 + (w / 2) * dir;
        rod([58.5, y + 4.26, z], [x, y + 0.08, z], 0.24, brass);
        rod([x, y + 0.08, z], [x + dir * 0.57, y + 0.76, z], 0.21, brass);
        form(
          "cone",
          x + dir * 0.61,
          y + 1.15,
          z,
          0.26,
          1,
          0.2,
          brass,
          0,
          0,
          -dir * 0.28,
        );
      }
      form("cone", 58.5, y + 4.57, z, 0.41, 1.28, 0.37, brass);
    }
  }
  for (const [y, w, h] of [
    [11.21, 1.51, 0.6],
    [11.76, 1.04, 0.68],
    [12.81, 0.56, 1.73],
  ])
    form("cone", 58.5, y, 35, w, h, w, brass);
  const gate = k.finish();
  gate.position.set(-5, 0, -13);
  // Stone flag pedestal on the court side of the shrine.
  for (const [y, w, h] of [
    [0.24, 5.18, 0.48],
    [0.58, 4.13, 0.24],
    [0.98, 3.35, 0.58],
    [1.43, 2.76, 0.35],
    [1.86, 2.14, 0.57],
  ])
    box(0, y, 0, w, h, w, y < 0.5 ? 0x8a8d92 : marble);
  rod([0, 2, 0], [0, 21.4, 0], 0.18, 0xc5cbd2);
  form("ball", 0, 21.47, 0, 0.27, 0.27, 0.27, brass);
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 9; j++)
      box(
        0.26 + j * 0.48,
        21 - i * 0.44 - j * 0.04,
        0.29 * Math.sin(j * 0.7),
        0.52,
        0.47,
        0.085,
        [trim, white, blue, blue, white, trim][i],
        0,
        -0.41 * Math.cos(j * 0.7),
      );
  const flag = k.finish();
  flag.position.set(53.5, 0, 17.9);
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
    [62, 54],
    [58, 44],
    [48, 33.2],
    [38, 25.3],
    [31, 22.25],
    [21, 20],
    [-5, 20],
    [-37, 20],
    [-65, 20],
    [-71, 22],
    [-73, 27],
    [-71, 32],
    [-65, 34],
    [-33, 29],
    [-5, 24],
    [8, 20],
  ],
  [
    [62, 54],
    [76, 50],
    [99, 47],
    [108, 49],
    [113, 55],
    [113, 66],
    [108, 74],
  ],
  [
    [-37, 20],
    [-37, 5],
    [-37, -20],
    [-37, -42],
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
    fill(24, 26, 31, 16, "#b6b7b4");
    fill(15, 28, 12, 7, "#cccac2");
    fill(9, 42, 27, 23, "#e7dece");
    fill(-79, 37, 15, 10, "#bcbdb8");
    fill(64, 36, 33, 9, "#b9b6b1");
    fill(50, 42, 61, 32, "#c6c5b9");
    fill(28, 40, 26, 31, "#d4cebd");
    fill(112, -35, 55, 55, "#91b672");
    fill(112, -35, 55, 27, "#d8d4cd");
    fill(111, -14, 14, 26, "#c7c2b8");
    fill(117, -5, 44, 24, "#96b968");
    walk(
      [
        [108, 9],
        [116, 9],
        [128, 9],
        [136, 9],
      ],
      3.2,
    );
    walk(
      [
        [160, -10],
        [160, 1],
        [159, 9],
        [148, 9],
      ],
      2.8,
    );
    walk(
      [
        [122, -9],
        [131, -3],
        [131, 6],
      ],
      2.36,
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
        [-37, 20],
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
        [118, 13],
        [118, 16],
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
    for (const [i, l] of lines.entries()) edge(l, [15, 8, 11, 7][i], "#d5cfc2");
    for (const [i, l] of lines.entries())
      edge(l, [12.6, 6.7, 9, 6.2][i], "#fbf2db");
    for (const [i, l] of lines.entries())
      edge(l, [12, 6.25, 8.4, 5.7][i], i === 0 ? "#838e92" : "#9fa6a6");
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
    for (const start of [-31, -7])
      for (let i = 0; i <= 2; i++)
        fill(start + i * 2.7, 11, 0.17, 5, "#ffffeb");
    for (let j = 0; j < 8; j++) {
      fill(entranceX - 1.61, 17.2 + j * 0.8, 3.22, 0.82, "#a6504b");
      fill(entranceX - 1.61, 17.2 + j * 0.8, 3.22, 0.42, "#fff7ef");
    }
    for (let j = 0; j < 8; j++) {
      c.save();
      c.translate(55, 40);
      c.rotate(-0.76);
      fill(-3.8 + j, -1.5, 0.53, 3, "#f8f7ed");
      c.restore();
      fill(64.7, 44 + j * 0.94, 3.6, 0.94, "#ae5f55");
      fill(64.7, 44 + j * 0.94, 3.6, 0.46, "#f8f7ed");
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
      [38, 25.3],
      [8, 20],
      [-37, 20],
      [62, 54],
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
  const { box, form, panel, drawing } = k;
  const { width: w, depth: d } = aiHouse;
  const black = 0x202328,
    eave = 4.05,
    rise = 2.05;
  const siding = drawing(1536, 384, (c) => {
    let seed = 123;
    const random = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
    for (let i = 0; i < 64; i++) {
      const u = i * 24;
      c.fillStyle =
        "hsl(" + (22 + random() * 5) + " 44% " + (42 + random() * 12) + "%)";
      c.fillRect(u, 0, 24, 384);
      c.fillStyle = "#512e20";
      c.fillRect(u, 0, 2, 384);
      for (let j = 0; j < 12; j++) {
        const v = u + random() * 22;
        c.strokeStyle = j % 2 ? "#ffe7ac26" : "#40262438";
        c.beginPath();
        c.moveTo(v, 0);
        c.bezierCurveTo(v + 4, 140, v - 4, 240, v, 384);
        c.stroke();
      }
      if (random() < 0.4) {
        c.fillStyle = "#57281877";
        c.beginPath();
        c.ellipse(u + 12, random() * 384, 3, 9, 0, 0, pi * 2);
        c.fill();
      }
    }
  });
  // Glossy charcoal glazing with reflected foliage, sky and interior blinds.
  const glazing = drawing(256, 384, (c) => {
    const g = c.createLinearGradient(0, 0, 44, 384);
    g.addColorStop(0, "#132029");
    g.addColorStop(0.23, "#495860");
    g.addColorStop(0.6, "#162625");
    g.addColorStop(1, "#405339");
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 384);
    c.fillStyle = "#172123aa";
    for (let i = 0; i < 16; i++) {
      c.beginPath();
      c.arc(
        17 * i,
        170 + 18 * Math.cos(i),
        26 + 12 * Math.sin(i * 3.4),
        0,
        pi * 2,
      );
      c.fill();
    }
    c.fillRect(0, 188, 256, 121);
    for (let i = 0; i < 9; i++) c.fillRect(0, 10 * i, 256, 3);
    c.fillStyle = "#c4e4fc18";
    c.beginPath();
    c.moveTo(15, 0);
    c.lineTo(124, 0);
    c.lineTo(68, 384);
    c.lineTo(0, 384);
    c.fill();
  });
  box(0, 0.15, 0, w + 3.55, 0.3, d + 3.42, 0xe4e0d7);
  box(0, 2.17, 0, w, 3.74, d, 0xad6b43);
  form("gable", 0, eave - 0.04, 0, d, rise, w, 0xb16c44, 0, pi / 2);
  for (const s of [-1, 1]) {
    const wall = (s * d) / 2;
    panel(siding, 0, 2.16, wall + s * 0.015, w, 3.72, 0, s > 0 ? 0 : pi);
    for (const y of [0.42, 3.95]) box(0, y, wall, w + 0.23, 0.21, 0.21, black);
    for (const [u, width] of [
      [-5.84, 1.89],
      [-2.68, 2.27],
      [4.21, 2.18],
    ]) {
      box(u, 2.14, wall + s * 0.09, width, 3.58, 0.19, black);
      panel(
        glazing,
        u,
        2.16,
        wall + s * 0.193,
        width - 0.23,
        3.29,
        0,
        s > 0 ? 0 : pi,
      );
      box(u, 0.55, wall + s * 0.2, width, 0.1, 0.16, black);
    }
    for (let j = 0; j < 51; j++)
      box(
        -1.34 + j * 0.082,
        2.19,
        wall + s * 0.066,
        0.038,
        3.45,
        0.082,
        0x73402b,
      );
    const end = (s * w) / 2;
    for (let i = -15; i <= 15; i++) {
      const top = eave + rise * (1 - Math.abs(i * 0.2) / (d / 2));
      box(end, (top + 0.32) / 2, i * 0.2, 0.033, top - 0.32, 0.018, 0x663825);
    }
    for (const y of [0.42, 3.95]) box(end, y, 0, 0.21, 0.21, d + 0.12, black);
    for (const side of [-1, 1])
      box(end, 2.17, (side * d) / 2, 0.19, 3.83, 0.19, black);
    box(end, 2.17, 0.51, 0.24, 3.7, 2.65, black);
    for (const side of [-1, 1]) {
      panel(
        glazing,
        end + s * 0.13,
        2.11,
        0.51 + side * 0.62,
        1.14,
        3.23,
        0,
        (s * pi) / 2,
      );
      box(
        end + s * 0.19,
        2.05,
        0.51 + side * 0.12,
        0.09,
        0.62,
        0.053,
        0xcbbda3,
      );
    }
    const pitch = Math.atan2(rise, d / 2);
    const len = Math.hypot(rise, d / 2);
    box(
      0,
      eave + rise / 2,
      wall / 2,
      w + 0.44,
      0.18,
      len + 0.46,
      black,
      s * pitch,
    );
    for (let i = -47; i <= 47; i++)
      box(
        i * 0.16,
        eave + rise / 2 + 0.095,
        wall / 2,
        0.045,
        0.046,
        len + 0.46,
        0x52555b,
        s * pitch,
      );
    for (const side of [-1, 1])
      box(
        side * (w / 2 + 0.18),
        eave + rise / 2 - 0.02,
        wall / 2,
        0.16,
        0.28,
        len + 0.5,
        black,
        s * pitch,
      );
  }
  box(0, eave + rise + 0.11, 0, w + 0.55, 0.13, 0.24, black);
  const angle = Math.atan2(rise, d / 2);
  for (let i = -3; i <= 3; i++) {
    const u = -0.56 + i * 1.46;
    box(u, 5.69, 1.01, 1.45, 0.12, 2.17, 0xaeb7bf, angle);
    box(u, 5.76, 1.06, 1.38, 0.076, 2.1, 0x243552, angle);
    for (let j = -3; j <= 3; j++)
      box(
        u,
        5.81 - j * 0.26 * Math.sin(angle),
        1.09 + j * 0.26 * Math.cos(angle),
        1.4,
        0.013,
        0.017,
        0x6d7d94,
        angle,
      );
    box(u, 5.81, 1.09, 0.018, 0.014, 2.11, 0x6d7d94, angle);
  }
  // Small folding chair on the edge of the concrete apron.
  box(-6, 0.76, 4.62, 0.62, 0.08, 0.6, deep);
  box(-6, 1.13, 4.34, 0.62, 0.56, 0.09, deep, -0.15);
  for (const x of [-6.23, -5.77])
    for (const s of [-1, 1])
      k.rod(
        [x, 0.29, 4.62 + s * 0.25],
        [x, 0.8, 4.62 - s * 0.23],
        0.049,
        black,
      );
  const house = k.finish();
  house.position.set(aiHouse.x, 0, aiHouse.z);
  house.userData.place = 16;
  return house;
}
function garden(k: Kit) {
  const { box, sign, roof, rod } = k;
  // Road-facing shelter along the garden, with seats and stop marker.
  box(83, 0.21, 39.55, 24, 0.39, 4.9, 0xccc5b7);
  for (let j = 0; j <= 6; j++) {
    const x = 71 + j * 4;
    box(x, 1.97, 40.64, 0.21, 3.62, 0.22, 0x586570);
    for (const t of [-1, 1])
      rod([x, 2.68, 40.64], [x, 3.85, 40.64 + 1.58 * t], 0.105, 0x667580);
    box(x, 3.78, 39.64, 0.1, 0.12, 5.68, 0x718087);
    for (let n = 0; n < 6; n++)
      rod(
        [x, n % 2 ? 3.8 : 4.1, 36.88 + n * 0.92],
        [x, n % 2 ? 4.1 : 3.8, 37.8 + n * 0.92],
        0.074,
        white,
      );
    if (j === 6) continue;
    if (j === 1 || j === 2) continue;
    for (const y of [0.84, 1.22])
      box(x + 2, y, 39.22, 3.68, 0.14, y < 1 ? 0.63 : 0.16, 0x596f7c);
    for (const dx of [0.61, 3.39])
      box(x + dx, 0.65, 39.27, 0.14, 0.58, 0.59, deep);
    k.form("lamp", x + 2, 3.92, 39.43, 1.19, 0.08, 0.21, 0xfff0bb);
    k.pool(x + 2, 0.417, 39.43, 5, 4);
  }
  roof(83, 4.1, 39.55, 24.6, 6.04, 0.43, 0x667b89);
  for (const z of [36.56, 39.5, 42.55])
    box(83, 3.99, z, 24.6, 0.13, 0.11, 0x626975);
  sign("ป้ายรถเมล์", "#163b59", "#ffffff", 83, 4.09, 42.76, 4.7, 0.66);
  box(70.78, 2.42, 40.66, 0.12, 0.78, 1.31, 0x185c89);
  const stop = k.drawing(256, 144, (c) => {
    c.fillStyle = "#164d77";
    c.fillRect(0, 0, 256, 144);
    c.fillStyle = "white";
    c.font = "bold 40px sans-serif";
    c.textAlign = "center";
    c.fillText("ป้ายรถเมล์", 128, 67);
    c.font = "bold 28px sans-serif";
    c.fillText("BUS STOP", 128, 112);
  });
  k.panel(stop, 70.7, 2.42, 40.66, 1.31, 0.78, 0, -pi / 2);
  for (const u of [76, 78.2, 80.4]) {
    for (const z of [38.44, 39.87]) {
      k.form("cylinder", u, 0.6, z, 0.53, 0.12, 0.53, deep, 0, 0, pi / 2);
      k.form("cylinder", u, 0.6, z, 0.34, 0.135, 0.34, 0xaab3b5, 0, 0, pi / 2);
    }
    box(u, 0.93, 39.09, 0.47, 0.36, 1.15, 0x365265);
    box(u, 1.14, 39.03, 0.47, 0.15, 0.87, deep);
    rod([u, 0.63, 39.87], [u, 1.51, 39.72], 0.089, deep);
    box(u, 1.49, 39.72, 0.74, 0.08, 0.08, deep);
  }
  for (let i = 0; i < 3; i++) barrier(k, 73 + i * 4.36, 42.94, 4);
  for (const x of [67, 69, 71, 73])
    k.form("ball", x, 1.21, 36.98, 2.25, 2.54, 2.13, 0x376f39);
  // Path follows the water towards the garden and Building 2.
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

function gazebo(k: Kit) {
  const { box, form } = k;
  const timber = 0x704c36;
  // Four-sided tiled roof, open on all sides.
  const x = 15,
    z = 4.45;
  box(x, 0.14, z, 6.3, 0.26, 4.96, 0xbcb7aa);
  for (let j = 0; j < 19; j++)
    box(x, 0.34, z - 1.89 + j * 0.21, 4.37, 0.14, 0.202, timber);
  for (const dx of [-1.94, 1.94])
    for (const dz of [-1.77, 1.77]) {
      box(x + dx, 1.71, z + dz, 0.22, 2.92, 0.22, 0x634636);
      for (let j = 0; j < 12; j++)
        box(x + dx, 0.51 + j * 0.21, z + dz, 0.25, 0.051, 0.25, 0x987557);
      box(x + dx, 0.33, z + dz, 0.39, 0.35, 0.39, 0x4f392d);
    }
  for (const s of [-1, 1]) {
    box(x, 2.97, z + s * 1.77, 4.63, 0.22, 0.22, timber);
    box(x + s * 1.94, 2.97, z, 0.19, 0.23, 4.3, timber);
    for (const y of [0.82, 1.23, 1.49])
      box(
        x,
        y,
        z + s * (y < 1 ? 1.36 : 1.67),
        3.86,
        0.13,
        y < 1 ? 0.54 : 0.12,
        timber,
      );
    box(x + s * 0.91, 0.84, z, 0.19, 1.06, 0.54, deep);
  }
  box(x, 1.25, z, 2.94, 0.11, 0.94, 0x78513a);
  for (let j = 0; j < 11; j++) {
    const w = 5.65 - j * 0.47;
    form(
      "pyramid",
      x,
      3.13 + j * 0.136,
      z,
      w,
      0.19,
      w - 0.4,
      j % 2 ? 0x53433b : 0x49382e,
      0,
      pi / 4,
    );
  }
  form("cone", x, 4.7, z, 0.5, 0.62, 0.5, 0x49362c);
  box(x + 3.35, 0.9, z, 1.16, 0.084, 2.09, 0x685748);
  for (const i of [-1, 1])
    for (const j of [-1, 1])
      box(
        x + 3.35 + i * 0.49,
        0.43,
        z + j * 0.96,
        0.053,
        0.89,
        0.053,
        0x51382e,
      );
  return atEntrance(k, 21);
}
function roadside(k: Kit) {
  const { box, form, rod } = k;
  // Tiled pad with two rows of tanks perpendicular to the covered parking.
  box(-73.61, 0.1, 43.98, 8.9, 0.2, 4.86, 0x5685b3);
  for (let i = 0; i < 17; i++)
    for (let j = 0; j < 9; j++)
      box(
        -77.68 + i * 0.51,
        0.211,
        41.88 + j * 0.52,
        0.502,
        0.016,
        0.509,
        [0x468bc1, 0x6badd7, 0x598ec1, 0x659fc3][(i * 17 + j * j) % 4],
      );
  for (const back of [true, false]) {
    const z = back ? 45.12 : 42.91,
      w = back ? 2.14 : 1.72,
      h = back ? 2.84 : 1.92,
      color = back ? 0xd7c1ab : 0x799693;
    for (let i = 0; i < (back ? 3 : 4); i++) {
      const u = -73.6 + (i - (back ? 1 : 1.5)) * (w + 0.26);
      form("cylinder", u, h / 2 + 0.22, z, w, h, w, color);
      for (let j = 1; j < 6; j++)
        form(
          "cylinder",
          u,
          0.21 + (h * j) / 6,
          z,
          w + 0.07,
          0.06,
          w + 0.07,
          color,
        );
      form("cone", u, h + 0.35, z, w, 0.28, w, color);
      form("cylinder", u, h + 0.52, z, 0.59, 0.11, 0.59, deep);
      box(u, 1.03, z - w * 0.49, 0.27, 0.77, 0.1, back ? white : 0x156dae);
    }
  }
  for (let i = 0; i < 17; i++) {
    const u = -68.5 + i * 5,
      v = 43.4 - i * 0.9;
    box(u, 0.069, v, 5.1, 0.12, 5.7, 0xbdbbb2, 0, 0.178);
    box(u, 2, v + 2, 0.15, 4, 0.15, 0x72818b);
    box(u, 4.16, v, 5.13, 0.14, 5.58, 0x72818b, 0.084, 0.178);
    for (const t of [-2.53, 0, 2.53])
      box(
        u + 0.18 * t,
        3.995 - 0.083 * t,
        v + t,
        5.18,
        0.15,
        0.11,
        0x576a78,
        0,
        0.178,
      );
    rod([u, 2.85, v + 2], [u - 0.4, 3.99, v - 0.63], 0.12, 0x536470);
  }
  for (const u of [-65, -62, -59, -51, -47]) {
    const v = 43 - (u + 67) * 0.18;
    for (const dz of [-0.8, 0.8]) {
      form(
        "cylinder",
        u,
        0.46,
        v + dz,
        0.69,
        0.18,
        0.69,
        0x202733,
        0,
        0,
        pi / 2,
      );
      form(
        "cylinder",
        u,
        0.46,
        v + dz,
        0.43,
        0.21,
        0.43,
        0xadacac,
        0,
        0,
        pi / 2,
      );
    }
    box(u, 0.74, v, 0.58, 0.43, 1.41, u % 2 ? 0x28466b : trim);
    box(u, 1, v + 0.17, 0.58, 0.18, 1.1, 0x272629);
    rod([u, 0.4, v - 0.8], [u, 1.37, v - 0.64], 0.12, deep);
    box(u, 1.33, v - 0.64, 0.88, 0.08, 0.09, deep);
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
  fence(-79, 48, ...gatePoint(0, 3.7), true);

  fence(62, 25, 68, 35);
  fence(68, 35, 70, 37);
  fence(97, 37, 108, 41);
  fence(108, 41, 121, 41);
  // School garden between the EP yard and the water. The opening in the
  // blue railings lines up with the paved approach from the main building.
  fence(113, -7, 113, 6);
  fence(113, 12, 113, 20);
  fence(113, 20, 167, 20, true);
  fence(167, 20, 167, -36, true);
  for (let i = 0; i <= 28; i++) {
    const z = 6 + (i * 6) / 28;
    box(113, 1.24, z, 0.075, 2.44, 0.07, 0x185177);
    if (i % 2 === 0) form("ball", 113, 2.5, z, 0.1, 0.17, 0.1, brass);
  }
  for (const y of [0.26, 1.05, 2.32]) box(113, y, 9, 0.15, 0.13, 6.1, 0x224f77);
  for (const z of [6, 12]) box(113, 1.36, z, 0.32, 2.72, 0.32, deep);
  for (let i = 0; i < 19; i++) {
    const z = -9 + i * 0.77;
    const x = 115.9 + 0.5 * Math.sin(z * 0.38);
    form("cylinder", x, 0.22, z, 0.58, 0.43, 0.58, 0x996448);
    form("ball", x, 0.64, z, 0.81, 0.64, 0.7, 0x557d36);
    for (let n = 0; n < 3; n++)
      form(
        "ball",
        x + 0.17 * Math.cos(n * 2),
        0.91,
        z + 0.2 * Math.sin(n * 2),
        0.19,
        0.21,
        0.18,
        [0xe95889, 0xffb439, 0xffede0][i % 3],
      );
  }
  for (let j = 0; j < 8; j++) {
    const x = 118 + Math.sin(4 * j),
      z = -10 + 2 * j;
    rod([x, 0, z], [x, 2.6, z], 0.24, 0x8b8953);
    for (let i = 0; i < 8; i++) {
      const a = i * 2.4 + j;
      form(
        "leaf",
        x + Math.sin(a) * 0.85,
        2.9 + Math.cos(i) * 0.49,
        z + Math.cos(a) * 0.85,
        0.9,
        0.29,
        2.94,
        i % 2 ? 0x75a131 : 0x459036,
        -0.4 - 0.33 * Math.sin(i),
        a,
      );
    }
  }
  roadside(k);
  for (const x of [26, 89]) {
    courtyardSeats(k, x, -11);
    for (let j = 0; j < 8; j++) {
      const ax = Math.sin(j * 2.4),
        az = Math.cos(j * 2.4);
      rod(
        [x, 3.31, -11],
        [x + ax * 1.61, 4.48, -11 + az * 1.61],
        0.15,
        0x6e4738,
      );
      form(
        "ball",
        x + ax * 1.57,
        4.7 + j * 0.19,
        -11 + az * 1.57,
        3.52,
        2.96,
        3.69,
        j % 2 ? 0x316744 : 0x497d39,
      );
    }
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
    [gateSites.booth.x, gateSites.booth.z, 5, 4.4],
    [...gatePoint(2.42, 3.56), 4.8, 4.4],
    [gateSites.gazebo.x, gateSites.gazebo.z, 5, 4],
    [3, -4, 4, 27],
    [-73.6, 44, 8.6, 4.6],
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
    [106, 19, 26],
    [111, 9, 4],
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
    tree(i, i < -79 ? 62.6 : 53 - (i + 79) * 0.18, 4 + rand() * 5);
  for (let j = 0; j < 11; j++) tree(71 + j * 3, 60.75, 2.2 + rand() * 0.8);
  for (const x of [26, 89])
    for (let j = 0; j < 4; j++) tree(x, -11 + j * 7, 6 + rand() * 3, true);
  for (const [x, z] of [
    [19, 38],
    [15, 34],
    [68, 25],
    [66, 29],
    [96, 21],
    [119, 34],
    [126, 37],
    [164, 25],
    [126, -3],
    [155, -5],
    [123, 16],
    [164, 14],
    [162, 4],
    [159, 30],
    [98, 35],
    [103, 38],
    [135, 65],
    [153, 63],
    [167, 60],
    [20, 71],
    [31, 71],
    [8, 42],
    [6, 57],
    [6, 70],
    [6, 48],
    [38, 70],
    [-78, 34],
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
  for (const x of [63]) {
    box(x, 1.8, 26, 0.22, 3.6, 0.22, deep);
    box(x, 0.53, 26, 0.68, 1.06, 0.68, plaster);
    form("ball", x, 3.96, 26, 0.79, 0.79, 0.79, white);
  }
  box(53.5, 0.31, 26.55, 13, 0.5, 1.2, 0x9a6049);
  for (let i = 0; i < 28; i++) {
    const x = 47.34 + i * 0.46;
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
    [-29.65, 13.7, 2, 2.7],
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
  gateDetails(kit3d);
  garden(kit3d);
  sport(kit3d);
  const model = kit3d.finish();
  const hallRoof = coveredRoof(kit3d);
  const pedestrianRoute = walkingLine(kit3d);
  const { scanner, posts, walkCover } = pedestrianEntrance(kit3d);
  model.add(
    scanner,
    posts,
    walkCover,
    contact,
    overlay,
    ...entrance(kit3d),
    checkpoint(kit3d),
    gazebo(kit3d),
    timberHouse(kit3d),
    hallRoof,
    indoorSports(kit3d, hallRoof),
    pedestrianRoute,
    swimmingPool(kit3d),
    cooperative(kit3d),
  );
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
  model.add(kit3d.lightPools());
  return { model, buildings, overlay, hallRoof, walkCover, pedestrianRoute };
}
