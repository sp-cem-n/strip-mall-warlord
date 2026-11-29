// Toad's mockups are drawn at 320x200; the game screens are 280x176. A Sketch draws in the mockup's coordinates,
// scaled onto a Pen: polygons, ellipses, lines and dithers, so a screen can follow its mockup shape for shape.
import { C } from '../art/palette';
import type { Pen } from './machines';

type Pt = readonly [number, number];
export class Sketch {
  constructor(public p: Pen, public s = 280 / 320) {}
  private X = (x: number) => Math.round(x * this.s);
  private span(y: number, x0: number, x1: number, c: number) {
    if (x1 >= x0) this.p.rect(x0, y, x1 - x0 + 1, 1, c);
  }
  rect(x: number, y: number, w: number, h: number, c: number | null, o?: number) {
    const x0 = this.X(x), y0 = this.X(y), x1 = this.X(x + w), y1 = this.X(y + h);
    if (c !== null) this.p.rect(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0), c);
    if (o !== undefined) this.p.rect(x0, y0, x1 - x0, 1, o).rect(x0, y1 - 1, x1 - x0, 1, o).rect(x0, y0, 1, y1 - y0, o).rect(x1 - 1, y0, 1, y1 - y0, o);
    return this;
  }
  px(x: number, y: number, c: number) {
    this.p.rect(this.X(x), this.X(y), 1, 1, c);
    return this;
  }
  // device-space rows a polygon covers: [y, x0, x1][]
  private rows(pts: readonly Pt[]) {
    const d = pts.map(([x, y]) => [x * this.s, y * this.s] as const);
    const ys = d.map((q) => q[1]), out: [number, number, number][] = [];
    for (let y = Math.ceil(Math.min(...ys) - 0.5); y <= Math.floor(Math.max(...ys) - 0.5); y++) {
      const yc = y + 0.5, xs: number[] = [];
      for (let i = 0; i < d.length; i++) {
        const [ax, ay] = d[i], [bx, by] = d[(i + 1) % d.length];
        if ((ay <= yc && by > yc) || (by <= yc && ay > yc)) xs.push(ax + ((yc - ay) / (by - ay)) * (bx - ax));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) out.push([y, Math.round(xs[k]), Math.round(xs[k + 1]) - 1]);
    }
    return out;
  }
  poly(pts: readonly Pt[], c: number | null, o?: number) {
    if (c !== null) for (const [y, a, b] of this.rows(pts)) this.span(y, a, b, c);
    if (o !== undefined) for (let i = 0; i < pts.length; i++) this.line(pts[i][0], pts[i][1], pts[(i + 1) % pts.length][0], pts[(i + 1) % pts.length][1], o);
    return this;
  }
  ditherPoly(pts: readonly Pt[], c: number, par = 0, sparse = false) {
    for (const [y, a, b] of this.rows(pts)) for (let x = a; x <= b; x++) if (sparse ? x % 2 === par && y % 2 === 0 : (x + y) % 2 === par) this.p.rect(x, y, 1, 1, c);
    return this;
  }
  line(x0: number, y0: number, x1: number, y1: number, c: number, w = 1) {
    let ax = this.X(x0), ay = this.X(y0);
    const bx = this.X(x1), by = this.X(y1), dx = Math.abs(bx - ax), dy = -Math.abs(by - ay), sx = ax < bx ? 1 : -1, sy = ay < by ? 1 : -1;
    let e = dx + dy;
    for (let n = 0; n < 2000; n++) {
      this.p.rect(ax, ay, w, w, c);
      if (ax === bx && ay === by) break;
      const e2 = 2 * e;
      if (e2 >= dy) ((e += dy), (ax += sx));
      if (e2 <= dx) ((e += dx), (ay += sy));
    }
    return this;
  }
  dots(x0: number, y0: number, x1: number, y1: number, c: number, step = 3) {
    const n = Math.max(1, Math.floor(Math.hypot(x1 - x0, y1 - y0) / step));
    for (let i = 0; i <= n; i++) this.px(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c);
    return this;
  }
  private ellRows(cx: number, cy: number, rx: number, ry: number) {
    const X = cx * this.s, Y = cy * this.s, RX = Math.max(0.5, rx * this.s), RY = Math.max(0.5, ry * this.s), out: [number, number, number][] = [];
    for (let y = Math.round(Y - RY); y <= Math.round(Y + RY); y++) {
      const t = (y - Y) / RY;
      if (Math.abs(t) > 1) continue;
      const w = RX * Math.sqrt(1 - t * t);
      out.push([y, Math.round(X - w), Math.round(X + w)]);
    }
    return out;
  }
  ell(cx: number, cy: number, rx: number, ry: number, c: number | null, o?: number) {
    if (o !== undefined) {
      const r = this.ellRows(cx, cy, rx, ry);
      r.forEach(([y, a, b], i) => (i === 0 || i === r.length - 1 ? this.span(y, a, b, o) : (this.p.rect(a, y, 1, 1, o), this.p.rect(b, y, 1, 1, o))));
      if (c !== null) for (const [y, a, b] of r.slice(1, -1)) this.span(y, a + 1, b - 1, c);
    } else if (c !== null) for (const [y, a, b] of this.ellRows(cx, cy, rx, ry)) this.span(y, a, b, c);
    return this;
  }
  ditherEll(cx: number, cy: number, rx: number, ry: number, c: number, par = 0) {
    for (const [y, a, b] of this.ellRows(cx, cy, rx, ry)) for (let x = a; x <= b; x++) if ((x + y) % 2 === par) this.p.rect(x, y, 1, 1, c);
    return this;
  }
  text(t: string, x: number, y: number, c: number, k = 1, shadow?: number) {
    if (shadow !== undefined) this.p.text(t, this.X(x) + k, this.X(y) + k, shadow, k);
    this.p.text(t, this.X(x), this.X(y), c, k);
    return this;
  }
  ctext(t: string, cx: number, y: number, c: number, k = 1, shadow?: number) {
    const x = Math.round(this.X(cx) - (t.length * 4 * k - k) / 2);
    if (shadow !== undefined) this.p.text(t, x + k, this.X(y) + k, shadow, k);
    this.p.text(t, x, this.X(y), c, k);
    return this;
  }
  // a coin door: slot and lit price plate, (x, y) top-left
  coinslot(x: number, y: number, cost: string, color: number = C.sodiumLight) {
    const w = Math.max(26, cost.length * 4 + 10);
    this.rect(x, y, w, 15, C.ink).rect(x + 1, y + 1, w - 2, 13, C.concrete).rect(x + 1, y + 1, w - 2, 1, C.stone);
    this.rect(x + 3, y + 3, w - 6, 7, color).ctext(cost, x + w / 2, y + 4, C.ink);
    this.rect(x + w / 2 - 3, y + 11, 6, 2, C.ink);
    return w;
  }
  // a spout of paper tickets: n strips hanging from (x, y)
  tickets(x: number, y: number, n: number) {
    this.rect(x - 4, y - 10, 24, 10, C.ink).text('TIX', x + 2, y - 8, C.sodiumLight);
    for (let i = 0; i < n; i++) this.rect(x + (i % 2), y + i * 4, 16, 3, i % 2 ? C.paper : C.sodiumLight).px(x + 7, y + 1 + i * 4, C.red);
    return this;
  }
}
