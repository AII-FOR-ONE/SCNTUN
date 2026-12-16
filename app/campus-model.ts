import * as T from "three";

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
          side ? 2.7 : b === 2 ? 4 : 2.35,
          b === 3 ? 0xdddcd2 : tile,
          side,
        );
        for (const s of [-1, 1]) {
          const end = (w / 2) * s;
          for (let j = 0; j < 10; j++)
            piece(
              end,
              story + 0.45 + j * 0.23,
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
  } else if (b === 2) wing(-19, -18, 38, 26, 7);
  else wing(135, -20, 46, 28, 8);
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
  const pitch = drawing(1536, 1024, (c) => {
    c.fillStyle = "#c2815b";
    c.fillRect(0, 0, 1536, 1024);
    c.strokeStyle = "#ffe5c8";
    c.lineWidth = 2;
    for (let i = 0; i <= 6; i++) {
      c.beginPath();
      c.roundRect(
        12 + i * 18,
        9 + i * 18,
        1512 - 36 * i,
        1006 - 36 * i,
        500 - 18 * i,
      );
      c.stroke();
    }
    c.save();
    c.beginPath();
    c.roundRect(120, 117, 1296, 790, 392);
    c.clip();
    for (let j = 0; j < 14; j++) {
      c.fillStyle = j % 2 ? "#77a946" : "#89b750";
      c.fillRect(120 + j * 93, 117, 94, 790);
    }
    c.restore();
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
  panel(pitch, -137, 0.13, -9, 94, 64, -pi / 2);
  for (const s of [-1, 1]) {
    const x = -137 + s * 33.85;
    for (const t of [-1, 1]) {
      rod([x, 0.13, -9 + t * 3.66], [x, 2.57, -9 + t * 3.66], 0.16, white);
      rod(
        [x, 2.57, -9 + t * 3.66],
        [x + s * 1.6, 0.13, -9 + t * 3.66],
        0.095,
        white,
      );
    }
    rod([x, 2.57, -12.66], [x, 2.57, -5.34], 0.16, white);
    for (let j = 0; j <= 16; j++)
      rod(
        [x, 2.57, -12.66 + j * 0.4575],
        [x + s * 1.6, 0.13, -12.66 + j * 0.4575],
        0.035,
        white,
      );
  }
  for (let i = 0; i < 8; i++) {
    box(
      -137,
      0.35 + i * 0.37,
      -42.4 - i * 0.98,
      68,
      0.56 + i * 0.74,
      0.99,
      0xbfb8a7,
    );
    for (let j = 0; j < 6; j++)
      box(
        -164.5 + j * 11,
        0.72 + i * 0.74,
        -42.4 - i * 0.98,
        10,
        0.21,
        0.63,
        [0x356bb4, 0x5387c1, 0xdd8653][j % 3],
      );
  }
  for (let i = -4; i <= 4; i++)
    box(-137 + i * 8, 4.7, -49, 0.43, 9.4, 0.43, deep);
  box(-137, 9, -46, 70, 0.41, 10, 0x45839b, -0.09);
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
  for (const z of [-25, 5]) panel(court, -66, 0.16, z, 37, 26, -pi / 2);
  for (const s of [-1, 1]) {
    for (let j = 0; j <= 10; j++) {
      const z = -40 + j * 6,
        x = -66 + 18 * s;
      box(x, 5.8, z, 0.58, 11.6, 0.58, plaster);
      rod([x, 8.8, z], [x - 4 * s, 12.2, z], 0.38, trim);
      rod([x, 11, z], [-66, 15.75, z], 0.5, plaster);
    }
    box(-66 + s * 18, 10.8, -10, 0.7, 1.32, 61, trim);
  }
  roof(-66, 11.7, -10, 63, 39, 4.5, tile, true);
  for (const x of [-110, -151]) {
    box(x, 2.65, 34, 32, 5.3, 10, plaster);
    box(x, 2.25, 39, 31, 3, 0.22, glass);
    for (let j = -15; j <= 15; j += 3)
      box(x + j, 2.6, 39.2, 0.32, 5.2, 0.45, white);
    roof(x, 5.55, 34, 34, 12, 1.6, 0x9fadb5);
  }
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
  // The school driveway joins the assembly court under a blue awning.
  for (let i = 0; i < 8; i++)
    box(40 + i * 0.99, 0.102, 32, 0.61, 0.041, 3.5, white);
  for (const x of [32, 75])
    for (const z of [20, 29]) {
      box(x, 0.72, z, 0.37, 1.38, 3.7, 0xac674c);
      box(x + 0.59, 0.43, z, 1.1, 0.19, 3.7, 0xffe9d2);
      for (const dir of [-1, 1])
        box(x + 0.55, 0.26, z + 1.5 * dir, 0.87, 0.52, 0.16, 0xe2d8bc);
    }
  for (let j = 0; j < 29; j++) {
    const x = 38 + j * 0.25,
      h = 2.87 + 0.56 * Math.cos((j * pi) / 28);
    box(x, h / 2, 38, 0.061, h, 0.075, blue);
    form("ball", x, h + 0.15, 38, 0.13, 0.23, 0.13, brass);
    if (j > 0)
      rod(
        [x - 0.25, 2.87 + 0.56 * Math.cos(((j - 1) * pi) / 28), 38],
        [x, h, 38],
        0.14,
        blue,
      );
  }
  box(41.5, 0.5, 38, 7, 0.24, 0.1, blue);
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
  // The approach and convenience store are approximate, not surveyed.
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
  for (let j = 0; j < 7; j++) box(15 + j * 3, 0.055, 71, 0.14, 0.04, 5, white);
}
function grounds(k: Kit) {
  const { box, panel, drawing, form, rod } = k;
  let seed = 125;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  box(-10, -2.7, 1, 360, 4.2, 112, 0xadbfaf);
  box(-10, -0.35, 1, 360, 0.65, 112, 0x91b878);
  box(31, -2.22, 66, 78, 4.24, 29, 0xadbfaf);
  box(31, -0.12, 66, 78, 0.27, 29, 0x899698);
  box(-9, -0.12, 47, 358, 0.27, 12, 0x899698);
  box(49, 0.02, 44, 10, 0.06, 70, 0x8f999d);
  for (let j = -184; j < 168; j += 5)
    if (Math.abs(j - 49) > 7) box(j, 0.051, 47, 2.47, 0.025, 0.14, white);
  for (let j = 0; j < 7; j++)
    box(45 + j * 1.26, 0.094, 54, 0.66, 0.05, 4, white);
  box(40, 0.025, -10, 254, 0.08, 64, 0xd9d6c8);
  box(2, 0.04, 31, 172, 0.09, 20, 0xbcc3bc);
  box(-18, 0.08, 3, 42, 0.07, 9, 0xb4bbb5);
  for (let i = -186; i <= 168; i += 2) {
    if (i > 36 && i < 68) continue;
    box(i, 0.16, 40.7, 2, 0.31, 0.46, i % 4 ? trim : white);
    box(i, 1, 40.4, 0.19, 2, 0.19, plaster);
  }
  for (const x of [-76, 118])
    for (const y of [0.62, 1.75])
      box(x, y, 40.4, x === 118 ? 102 : 226, 0.097, 0.1, deep);
  box(-10, 0.76, -53, 357, 1.5, 0.38, plaster);
  // Soft ambient occlusion along the bases of the larger blocks.
  for (const [x, z, w, d] of [
    [58, -26, 104, 16],
    [13, -1, 14, 34],
    [103, -1, 14, 34],
    [-19, -18, 38, 26],
    [135, -20, 46, 28],
    [24, 59, 19, 12],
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
    [-18, 16, 98],
    [95, 27, 49],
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
  for (let i = -181; i < 166; i += 7.8)
    tree(i, -52 + rand(), i < -94 ? 4 : 5 + rand() * 7);
  for (let i = -183; i < 166; i += 8.2)
    if (i < 11 || i > 74)
      tree(i, i < -90 ? 40 : 36 + rand() * 2.4, i < -90 ? 3.5 : 5 + rand() * 6);
  for (let i = 0; i < 20; i++)
    tree(115 + rand() * 46, 2 + rand() * 29, 6 + rand() * 8);
  for (let i = 0; i < 10; i++) tree(-39 + i * 8, 10, 6 + rand() * 3, true);
  for (const x of [27, 88])
    for (let i = 0; i < 4; i++) tree(x, -12 + i * 8, 7 + rand() * 3, true);
  for (const [x, z] of [
    [29, 35],
    [36, 27],
    [71, 36],
    [76, 34],
    [69, 26],
    [91, 19],
    [30, 20],
    [3, 59],
    [9, 58],
    [-83, 28],
    [-177, 34],
    [-42, -6],
  ])
    tree(x, z, 9 + rand() * 6);
  // Front garden, tiled walkway, lanterns and trimmed boxwoods.
  for (const x of [35, 59]) {
    for (let i = 0; i < 7; i++)
      box(x, 0.085, 55 + i * 3.8, 10, 0.115, 3.73, 0xc6c9c6);
  }
  for (const x of [39, 49, 68]) {
    box(x, 1.8, 39, 0.22, 3.6, 0.22, deep);
    box(x, 0.53, 39, 0.68, 1.06, 0.68, plaster);
    form("ball", x, 3.96, 39, 0.79, 0.79, 0.79, white);
  }
  box(58.5, 0.31, 39.55, 19, 0.5, 1.2, 0x9a6049);
  for (let i = 0; i < 28; i++) {
    const x = 49.1 + i * 0.7;
    form(
      "ball",
      x,
      0.82,
      39.6,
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
        39.7 + rand() * 0.23,
        0.26,
        0.23,
        0.26,
        i % 2 === 1 ? 0xff94bc : 0xe9746d,
      );
  }
  for (let i = 0; i < 4; i++) tree(-4 + i * 3, 60 + i * 3, 6 + rand() * 3);
  for (let i = 0; i < 6; i++) tree(66, 55 + i * 4, 5 + rand() * 4);
  for (const x of [24, 80]) tree(x, 23, 12, true);
  const batch = new T.InstancedMesh(
    new T.PlaneGeometry(),
    shade,
    shadows.length,
  );
  shadows.forEach((m, i) => batch.setMatrixAt(i, m));
  for (const x of [-35, -30, -25, -15, -5, 6, 11, 16, 79, 85, 92]) {
    const paint = [white, 0xc9d2d7, 0xbb4237, 0x34485e][Math.floor(rand() * 4)];
    box(x, 0.71, 31, 2, 0.82, 4.43, paint);
    box(x, 1.32, 31, 1.79, 0.72, 2.85, deep);
    box(x, 1.29, 31, 1.82, 0.7, 0.16, paint);
    box(x, 0.74, 33.21, 1.15, 0.35, 0.091, deep);
    for (const s of [-1, 1])
      box(x + s * 0.73, 0.88, 33.24, 0.4, 0.23, 0.12, white);
    box(x, 1.73, 31, 1.83, 0.15, 2.68, paint);
    for (const s of [-1, 1])
      for (const t of [-1, 1])
        form(
          "cylinder",
          x + t,
          0.45,
          31 + s * 1.45,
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
  const contact = grounds(kit3d);
  sport(kit3d);
  entrance(kit3d);
  const model = kit3d.finish();
  model.add(contact);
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
  return { model, buildings };
}
