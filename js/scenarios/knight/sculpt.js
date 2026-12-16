// Sculpting for the Knight's Quest characters. A character is described as soft lumps of clay
// (balls, limbs and slabs), each belonging to a bone. Lumps in the same layer melt into one
// another; separate layers (a tunic over a tummy) keep a crisp edge. From that this makes one
// smooth, jointed mesh that bends where its bones bend, with soft shading baked into the creases.
//
// Nothing here touches the page or the graphics card: it's arithmetic on arrays, so it can be tested.
(function (QQ) {
  var K = QQ.knight = QQ.knight || {};

  // ---------- the lumps ----------
  // { ball: [x,y,z], r: n | [rx,ry,rz], turn: [x,y,z] }       a ball or egg
  // { limb: [x,y,z], to: [x,y,z], r: n | [start, end] }        a rounded limb, thicker at one end or not
  // { slab: [x,y,z], s: [w,h,d], r: rounding, turn }           a box with soft corners
  // plus c: colour slot, b: bone, k: how softly it melts into what's already there,
  // cut: true to scoop it out, paint: true to only colour the surface it covers (edge: softness).
  function compile(p, layerK) {
    var o = { type: 0, c: p.c, b: p.b, k: p.k === undefined ? layerK : p.k, cut: !!p.cut, paint: !!p.paint, edge: p.edge || 0.02, m: null, bend: p.bend };
    var R;
    if (p.ball) {
      var r = typeof p.r === 'number' ? [p.r, p.r, p.r] : p.r;
      o.type = r[0] === r[1] && r[1] === r[2] ? 0 : 1;
      o.x = p.ball[0]; o.y = p.ball[1]; o.z = p.ball[2];
      o.rx = r[0]; o.ry = r[1]; o.rz = r[2];
      R = Math.max(r[0], r[1], r[2]);
      o.cx = o.x; o.cy = o.y; o.cz = o.z; o.R = R; o.size = Math.min(r[0], r[1], r[2]);
    } else if (p.limb) {
      var ra = typeof p.r === 'number' ? p.r : p.r[0], rb = typeof p.r === 'number' ? p.r : p.r[1];
      o.type = 2;
      o.x = p.limb[0]; o.y = p.limb[1]; o.z = p.limb[2];
      o.bx = p.to[0] - o.x; o.by = p.to[1] - o.y; o.bz = p.to[2] - o.z;
      o.ra = ra; o.rb = rb;
      var l2 = o.bx * o.bx + o.by * o.by + o.bz * o.bz, rr = ra - rb, a2 = l2 - rr * rr;
      if (a2 <= 1e-9) {                                   // one end swallows the other: a ball
        var big = ra > rb ? 0 : 1;
        o.type = 0; o.x += o.bx * big; o.y += o.by * big; o.z += o.bz * big;
        o.rx = o.ry = o.rz = Math.max(ra, rb);
        o.cx = o.x; o.cy = o.y; o.cz = o.z; o.R = o.rx; o.size = o.rx;
      } else {
        o.l2 = l2; o.rr = rr; o.a2 = a2; o.il2 = 1 / l2;
        o.cx = o.x + o.bx / 2; o.cy = o.y + o.by / 2; o.cz = o.z + o.bz / 2;
        o.R = Math.sqrt(l2) / 2 + Math.max(ra, rb); o.size = Math.min(ra, rb);
      }
    } else {
      o.type = 3;
      o.x = o.cx = p.slab[0]; o.y = o.cy = p.slab[1]; o.z = o.cz = p.slab[2];
      o.r = p.r || 0.02;
      o.rx = p.s[0] / 2 - o.r; o.ry = p.s[1] / 2 - o.r; o.rz = p.s[2] / 2 - o.r;
      o.R = Math.sqrt(p.s[0] * p.s[0] + p.s[1] * p.s[1] + p.s[2] * p.s[2]) / 2;
      o.size = Math.min(p.s[0], p.s[1], p.s[2]) / 2;
    }
    if (p.turn) {                                          // world → lump: the turn, undone
      var ax = p.turn[0], ay = p.turn[1], az = p.turn[2];
      var a = Math.cos(ax), b = Math.sin(ax), c = Math.cos(ay), d = Math.sin(ay), e = Math.cos(az), f = Math.sin(az);
      // rows of the transpose of the XYZ turn
      o.m = [c * e, a * f + b * e * d, b * f - a * e * d, -c * f, a * e - b * f * d, b * e + a * f * d, d, -b * c, a * c];
    }
    return o;
  }

  function dist(o, x, y, z) {
    x -= o.x; y -= o.y; z -= o.z;
    if (o.m) {
      var m = o.m, tx = m[0] * x + m[1] * y + m[2] * z, ty = m[3] * x + m[4] * y + m[5] * z;
      z = m[6] * x + m[7] * y + m[8] * z; x = tx; y = ty;
    }
    if (o.type === 0) return Math.sqrt(x * x + y * y + z * z) - o.rx;
    if (o.type === 1) {
      var ax = x / o.rx, ay = y / o.ry, az = z / o.rz, k0 = Math.sqrt(ax * ax + ay * ay + az * az);
      if (k0 < 1e-4) return -o.size;
      ax /= o.rx; ay /= o.ry; az /= o.rz;
      return k0 * (k0 - 1) / Math.sqrt(ax * ax + ay * ay + az * az);
    }
    if (o.type === 2) {
      var yy = x * o.bx + y * o.by + z * o.bz, zz = yy - o.l2;
      var qx = x * o.l2 - o.bx * yy, qy = y * o.l2 - o.by * yy, qz = z * o.l2 - o.bz * yy;
      var x2 = qx * qx + qy * qy + qz * qz, y2 = yy * yy * o.l2, z2 = zz * zz * o.l2;
      var k = (o.rr > 0 ? 1 : o.rr < 0 ? -1 : 0) * o.rr * o.rr * x2;
      if ((zz > 0 ? 1 : zz < 0 ? -1 : 0) * o.a2 * z2 > k) return Math.sqrt(x2 + z2) * o.il2 - o.rb;
      if ((yy > 0 ? 1 : yy < 0 ? -1 : 0) * o.a2 * y2 < k) return Math.sqrt(x2 + y2) * o.il2 - o.ra;
      return (Math.sqrt(x2 * o.a2 * o.il2) + yy * o.rr) * o.il2 - o.ra;
    }
    var bx = Math.abs(x) - o.rx, by = Math.abs(y) - o.ry, bz = Math.abs(z) - o.rz;
    var ox = bx > 0 ? bx : 0, oy = by > 0 ? by : 0, oz = bz > 0 ? bz : 0;
    return Math.sqrt(ox * ox + oy * oy + oz * oz) + Math.min(0, Math.max(bx, by, bz)) - o.r;
  }

  // Joins two distances, rounding the crease between them over a width of k.
  function melt(a, b, k) {
    if (k <= 0) return a < b ? a : b;
    var h = k - Math.abs(a - b);
    return (a < b ? a : b) - (h > 0 ? h * h / (4 * k) : 0);
  }

  // How far a point is from a layer's surface (negative inside).
  function field(shapes, x, y, z) {
    var d = 1e3;
    for (var i = 0; i < shapes.length; i++) {
      var s = shapes[i];
      if (s.cut) { d = -melt(-d, dist(s, x, y, z), s.k); continue; }
      var dx = x - s.cx, dy = y - s.cy, dz = z - s.cz, lim = d + s.k + s.R;
      if (lim <= 0 || dx * dx + dy * dy + dz * dz > lim * lim) continue;       // too far away to matter
      d = melt(d, dist(s, x, y, z), s.k);
    }
    return d;
  }

  // ---------- from lumps to a surface ----------
  // Samples a layer on a grid, puts one corner in every cell the surface passes through, then
  // slides each corner exactly onto the surface. (A generator: see K.sculpting.)
  function* skin(shapes, h) {
    var lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    shapes.forEach(function (s) {
      if (s.cut) return;
      var b = bounds(s);
      for (var i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], b[i]); hi[i] = Math.max(hi[i], b[i + 3]); }
    });
    for (var a = 0; a < 3; a++) { lo[a] -= 2.5 * h; hi[a] += 2.5 * h; }
    var nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1;
    var F = new Float32Array(nx * ny * nz).fill(1e3), sy = nx, sz = nx * ny;
    for (var si = 0; si < shapes.length; si++) {
      var s = shapes[si], b = bounds(s), pad = s.k + 2 * h;
      var i0 = Math.max(0, Math.floor((b[0] - pad - lo[0]) / h)), i1 = Math.min(nx - 1, Math.ceil((b[3] + pad - lo[0]) / h));
      var j0 = Math.max(0, Math.floor((b[1] - pad - lo[1]) / h)), j1 = Math.min(ny - 1, Math.ceil((b[4] + pad - lo[1]) / h));
      var k0 = Math.max(0, Math.floor((b[2] - pad - lo[2]) / h)), k1 = Math.min(nz - 1, Math.ceil((b[5] + pad - lo[2]) / h));
      for (var k = k0; k <= k1; k++) { for (var j = j0; j <= j1; j++) {
        var at = k * sz + j * sy + i0, y = lo[1] + j * h, z = lo[2] + k * h;
        for (var i = i0; i <= i1; i++, at++) {
          var d = dist(s, lo[0] + i * h, y, z);
          F[at] = s.cut ? -melt(-F[at], d, s.k) : melt(F[at], d, s.k);
        }
      } yield; }
    }

    var vid = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [];
    var off = [0, 1, sy, sy + 1, sz, sz + 1, sz + sy, sz + sy + 1];
    var edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    for (var kk = 0; kk < nz - 1; kk++) { yield; for (var jj = 0; jj < ny - 1; jj++) for (var ii = 0; ii < nx - 1; ii++) {
      var at0 = kk * sz + jj * sy + ii, mask = 0;
      for (var c = 0; c < 8; c++) if (F[at0 + off[c]] < 0) mask |= 1 << c;
      if (mask === 0 || mask === 255) continue;
      var px = 0, py = 0, pz = 0, n = 0;
      for (var e = 0; e < 12; e++) {
        var ca = edges[e][0], cb = edges[e][1];
        if (((mask >> ca) & 1) === ((mask >> cb) & 1)) continue;
        var fa = F[at0 + off[ca]], fb = F[at0 + off[cb]], t = fa / (fa - fb);
        px += (ca & 1) + ((cb & 1) - (ca & 1)) * t;
        py += ((ca >> 1) & 1) + (((cb >> 1) & 1) - ((ca >> 1) & 1)) * t;
        pz += ((ca >> 2) & 1) + (((cb >> 2) & 1) - ((ca >> 2) & 1)) * t;
        n++;
      }
      vid[at0] = P.length / 3;
      P.push(lo[0] + (ii + px / n) * h, lo[1] + (jj + py / n) * h, lo[2] + (kk + pz / n) * h);
    } }
    function quad(a, b, c, d, flip) {
      if (a < 0 || b < 0 || c < 0 || d < 0) return;
      if (flip) I.push(a, c, b, a, d, c); else I.push(a, b, c, a, c, d);
    }
    for (var k2 = 1; k2 < nz - 1; k2++) { yield; for (var j2 = 1; j2 < ny - 1; j2++) for (var i2 = 1; i2 < nx - 1; i2++) {
      var g = k2 * sz + j2 * sy + i2, inside = F[g] < 0;
      if (inside !== F[g + 1] < 0) quad(vid[g - sy - sz], vid[g - sz], vid[g], vid[g - sy], !inside);
      if (inside !== F[g + sy] < 0) quad(vid[g - 1 - sz], vid[g - 1], vid[g], vid[g - sz], !inside);
      if (inside !== F[g + sz] < 0) quad(vid[g - 1 - sy], vid[g - sy], vid[g], vid[g - 1], !inside);
    } }

    var N = new Float32Array(P.length), out = new Float32Array(P), eps = h * 0.25, grad = [0, 0, 0];
    function slope(x, y, z) {
      grad[0] = field(shapes, x + eps, y, z) - field(shapes, x - eps, y, z);
      grad[1] = field(shapes, x, y + eps, z) - field(shapes, x, y - eps, z);
      grad[2] = field(shapes, x, y, z + eps) - field(shapes, x, y, z - eps);
      var l = Math.sqrt(grad[0] * grad[0] + grad[1] * grad[1] + grad[2] * grad[2]) || 1;
      grad[0] /= l; grad[1] /= l; grad[2] /= l;
    }
    for (var v = 0; v < out.length; v += 3) {
      if (v % 96 === 0) yield;
      var x = out[v], y = out[v + 1], z = out[v + 2];
      for (var it = 0; it < 2; it++) {
        slope(x, y, z);
        var dd = Math.max(-h * 0.5, Math.min(h * 0.5, field(shapes, x, y, z)));
        x -= grad[0] * dd; y -= grad[1] * dd; z -= grad[2] * dd;
      }
      slope(x, y, z);
      out[v] = x; out[v + 1] = y; out[v + 2] = z;
      N[v] = grad[0]; N[v + 1] = grad[1]; N[v + 2] = grad[2];
    }
    return { position: out, normal: N, index: I };
  }

  function bounds(s) {
    if (s.type === 2) {
      var a = s.ra, b = s.rb, x2 = s.x + s.bx, y2 = s.y + s.by, z2 = s.z + s.bz;
      return [Math.min(s.x - a, x2 - b), Math.min(s.y - a, y2 - b), Math.min(s.z - a, z2 - b),
        Math.max(s.x + a, x2 + b), Math.max(s.y + a, y2 + b), Math.max(s.z + a, z2 + b)];
    }
    if (s.type === 1 && !s.m) return [s.x - s.rx, s.y - s.ry, s.z - s.rz, s.x + s.rx, s.y + s.ry, s.z + s.rz];
    return [s.cx - s.R, s.cy - s.R, s.cz - s.R, s.cx + s.R, s.cy + s.R, s.cz + s.R];
  }

  // ---------- the whole character ----------
  // design: {
  //   bones: [[name, parent | null, [x,y,z]], …]     where each joint is when the character stands at rest
  //   layers: [{ h: grid size, k: default melt, rough, metal, fuzz, lumps: [ … ] }, …]
  //   bits: [{ position, normal, index (arrays), c: slot | [slot per corner], b: bone, rough, metal, fuzz }]   ready-made hard pieces
  //     (b2 and pull2 (0..1 per corner) share a piece between two bones)
  // }
  // → plain arrays: { position, normal, index, skinIndex, skinWeight, surface (rough, metal, fuzz),
  //     slotA, slotB, mix, shade, slots: [names] }. K.paintSculpt turns the slots into colours.
  K.sculpt = function (design) {
    var job = K.sculpting(design), r;
    do r = job.next(); while (!r.done);
    return r.value;
  };
  // The same, as a job that stops for breath every fraction of a millisecond: call next() until it's
  // done. That way a character can be made between frames, without the ride stuttering.
  K.sculpting = function* (design) {
    var boneAt = {}, slots = [], slotAt = {};
    design.bones.forEach(function (b, i) { boneAt[b[0]] = i; });
    function slot(name) { if (slotAt[name] === undefined) { slotAt[name] = slots.length; slots.push(name); } return slotAt[name]; }
    var layers = design.layers.map(function (l) {
      var all = l.lumps.filter(Boolean).map(function (p) { return compile(p, l.k === undefined ? 0.08 : l.k); });
      var shapes = all.filter(function (s) { return !s.paint; });
      return { h: l.h || 0.04, rough: l.rough === undefined ? 0.7 : l.rough, metal: l.metal || 0, fuzz: l.fuzz || 0, blur: l.blur || 0.025, shade: l.shade === undefined ? 1 : l.shade,
        shapes: shapes, solid: shapes.filter(function (s) { return !s.cut; }), paint: all.filter(function (s) { return s.paint; }) };
    });
    var out = { position: [], normal: [], index: [], skinIndex: [], skinWeight: [], surface: [], slotA: [], slotB: [], mix: [], shade: [], slots: slots };

    for (var li = 0; li < layers.length; li++) {
      var L = layers[li], m = yield* skin(L.shapes, L.h), base = out.position.length / 3, n = m.position.length / 3;
      for (var i = 0; i < m.index.length; i++) out.index.push(m.index[i] + base);
      var wb = new Float32Array(design.bones.length);
      for (var v = 0; v < n; v++) {
        if (v % 32 === 0) yield;
        var x = m.position[v * 3], y = m.position[v * 3 + 1], z = m.position[v * 3 + 2];
        var nx = m.normal[v * 3], ny = m.normal[v * 3 + 1], nz = m.normal[v * 3 + 2];
        out.position.push(x, y, z); out.normal.push(nx, ny, nz);
        out.surface.push(L.rough, L.metal, L.fuzz);

        // Bones pull on the skin near their own lumps; colours come from the two nearest lumps.
        var best = 1e9, i1 = -1, i2 = -1, d1 = 1e9, d2 = 1e9, ds = [];
        for (var s = 0; s < L.solid.length; s++) {
          var d = dist(L.solid[s], x, y, z);
          ds.push(d);
          if (d < best) best = d;
        }
        wb.fill(0);
        for (s = 0; s < L.solid.length; s++) {
          var S = L.solid[s], soft = S.bend || Math.max(0.03, S.size * 0.35);
          var w = Math.exp(-(ds[s] - best) / soft);
          if (w > 0.004) wb[boneAt[S.b]] += w;
          if (ds[s] < d1) { if (i1 < 0 || L.solid[i1].c !== S.c) { d2 = d1; i2 = i1; } d1 = ds[s]; i1 = s; }
          else if (ds[s] < d2 && S.c !== L.solid[i1].c) { d2 = ds[s]; i2 = s; }
        }
        pushWeights(wb);
        var A = slot(L.solid[i1].c), B = A, mx = 0;
        if (i2 >= 0 && L.solid[i2].c !== L.solid[i1].c) {
          B = slot(L.solid[i2].c);
          var e = Math.exp(-(d2 - d1) / L.blur);
          mx = e / (1 + e);
        }
        for (var q = 0; q < L.paint.length; q++) {
          var pt = L.paint[q], pd = dist(pt, x, y, z), cover = 0.5 - pd / (2 * pt.edge);
          if (cover <= 0) continue;
          if (cover >= 1) { A = B = slot(pt.c); mx = 0; }
          else { if (mx > 0.5) A = B; B = slot(pt.c); mx = cover * cover * (3 - 2 * cover); }
        }
        out.slotA.push(A); out.slotB.push(B); out.mix.push(mx);
        out.shade.push(1 - (1 - crease(x, y, z, nx, ny, nz)) * L.shade);
      }
    }

    (design.bits || []).filter(Boolean).forEach(function (bit) {
      var base = out.position.length / 3, n = bit.position.length / 3;
      if (bit.index) for (var i = 0; i < bit.index.length; i++) out.index.push(bit.index[i] + base);
      else for (var j = 0; j < n; j++) out.index.push(base + j);
      for (var v = 0; v < n; v++) {
        for (var a = 0; a < 3; a++) { out.position.push(bit.position[v * 3 + a]); out.normal.push(bit.normal[v * 3 + a]); }
        out.surface.push(bit.rough === undefined ? 0.6 : bit.rough, bit.metal || 0, bit.fuzz || 0);
        var sl = slot(Array.isArray(bit.c) ? bit.c[v] : bit.c);
        out.slotA.push(sl); out.slotB.push(sl); out.mix.push(0); out.shade.push(1);
        var two = bit.pull2 ? bit.pull2[v] : 0;                       // a share for a second bone, if it bends
        out.skinIndex.push(boneAt[bit.b], two ? boneAt[bit.b2] : 0, 0, 0); out.skinWeight.push(1 - two, two, 0, 0);
      }
    });
    return out;

    // The four strongest pulls, adding up to one.
    function pushWeights(wb) {
      var ids = [0, 0, 0, 0], ws = [0, 0, 0, 0], sum = 0;
      for (var b = 0; b < wb.length; b++) {
        var w = wb[b];
        if (w <= ws[3]) continue;
        var at = 3;
        while (at > 0 && ws[at - 1] < w) { ws[at] = ws[at - 1]; ids[at] = ids[at - 1]; at--; }
        ws[at] = w; ids[at] = b;
      }
      for (var i = 0; i < 4; i++) sum += ws[i];
      for (i = 0; i < 4; i++) { out.skinIndex.push(ids[i]); out.skinWeight.push(ws[i] / sum); }
    }

    // Light reaching a point: less in creases and where another part is close by.
    function crease(x, y, z, nx, ny, nz) {
      var dark = 0;
      for (var s = 0; s < 3; s++) {
        var r = s === 0 ? 0.06 : s === 1 ? 0.15 : 0.32, px = x + nx * r, py = y + ny * r, pz = z + nz * r, d = r;
        for (var l = 0; l < layers.length && d > 0; l++) d = Math.min(d, field(layers[l].shapes, px, py, pz));
        dark += (r - Math.max(0, d)) / r * (s === 0 ? 0.22 : s === 1 ? 0.26 : 0.2);
      }
      return 1 - dark;
    }
  };

  // Colours for a sculpt: palette maps slot names to '#rrggbb' (or [r, g, b] already linear).
  K.paintSculpt = function (sc, palette, out) {
    out = out || new Float32Array(sc.slotA.length * 3);
    var cols = sc.slots.map(function (name) {
      var c = palette[name] === undefined ? name : palette[name];
      return typeof c === 'string' ? linear(c) : c;
    });
    for (var i = 0; i < sc.slotA.length; i++) {
      var a = cols[sc.slotA[i]], b = cols[sc.slotB[i]], m = sc.mix[i], s = sc.shade[i];
      // Creases go darker and a little richer, rather than grey.
      for (var k = 0; k < 3; k++) { var v = a[k] + (b[k] - a[k]) * m; out[i * 3 + k] = v * (s + (1 - s) * 0.35 * v); }
    }
    return out;
  };
  function linear(hex) {
    var n = parseInt(hex.slice(1), 16);
    return [n >> 16 & 255, n >> 8 & 255, n & 255].map(function (v) { v /= 255; return v < 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  }
  K.linearColor = linear;

  // The front surface of a design at (x, y), looking from +z (for laying a mouth or a badge on a face).
  K.frontOf = function (lumps, k) {
    var shapes = lumps.filter(function (p) { return p && !p.paint; }).map(function (p) { return compile(p, k === undefined ? 0.08 : k); });
    var top = -1e9;
    shapes.forEach(function (s) { top = Math.max(top, bounds(s)[5]); });
    return function (x, y) {
      var z = top + 0.02;
      for (var i = 0; i < 60; i++) {
        var d = field(shapes, x, y, z);
        if (d < 0.0008) return z;
        z -= d * 0.9;
        if (z < top - 3) break;
      }
      return null;
    };
  };
})(globalThis.QQ = globalThis.QQ || {});
