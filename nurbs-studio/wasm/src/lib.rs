//! Geometry core of Atelier NURBS, compiled to WebAssembly (no imports).
//!
//! Every function repeats the page's JavaScript arithmetic operation for operation (same order, same
//! Math.hypot as V8 computes it, same skipped zero terms), so a mesh made here is bit for bit the mesh
//! the JavaScript makes: the page uses either, and the tests compare them.
//!
//! Memory: the page asks for buffers with `alloc` and gives them back with `dealloc`.

use std::alloc::{alloc as sys_alloc, dealloc as sys_dealloc, Layout};

#[no_mangle]
pub unsafe extern "C" fn alloc(bytes: usize) -> *mut u8 {
    sys_alloc(Layout::from_size_align_unchecked(bytes.max(8), 8))
}

#[no_mangle]
pub unsafe extern "C" fn dealloc(p: *mut u8, bytes: usize) {
    sys_dealloc(p, Layout::from_size_align_unchecked(bytes.max(8), 8))
}

/// Math.hypot of three numbers, as V8 computes it (normalized by the largest, Kahan summation).
fn hypot3(a: f64, b: f64, c: f64) -> f64 {
    let v = [a, b, c];
    let (mut max, mut nan, mut av) = (0.0f64, false, [0.0f64; 3]);
    for i in 0..3 {
        if v[i].is_nan() { nan = true; } else { av[i] = v[i].abs(); if av[i] > max { max = av[i]; } }
    }
    if max == f64::INFINITY { return f64::INFINITY; }
    if nan { return f64::NAN; }
    if max == 0.0 { return 0.0; }
    let (mut sum, mut comp) = (0.0f64, 0.0f64);
    for i in 0..3 {
        let n = av[i] / max;
        let summand = n * n - comp;
        let pre = sum + summand;
        comp = (pre - sum) - summand;
        sum = pre;
    }
    sum.sqrt() * max
}

/// JavaScript truthiness of a number: false for 0, -0 and NaN.
#[inline(always)]
fn truthy(x: f64) -> bool { x != 0.0 && !x.is_nan() }

/// Knot span (as `span` in the page), n = count - 1.
fn span(n: usize, p: usize, u: f64, k: &[f64]) -> usize {
    if u >= k[n + 1] { return n; }
    if u <= k[p] { return p; }
    let (mut lo, mut hi) = (p, n + 1);
    let mut mid = (lo + hi) >> 1;
    while u < k[mid] || u >= k[mid + 1] {
        if u < k[mid] { hi = mid; } else { lo = mid; }
        mid = (lo + hi) >> 1;
    }
    mid
}

const MP: usize = 16; // highest degree + 1 handled here (higher degrees stay with the JavaScript)

/// Basis functions and their derivatives up to nd (The NURBS Book A2.3, as `ders` in the page).
fn ders(i: usize, u: f64, p: usize, nd: usize, k: &[f64], out: &mut [[f64; MP]; 3]) {
    let mut ndu = [[0.0f64; MP]; MP];
    let (mut l, mut r) = ([0.0f64; MP], [0.0f64; MP]);
    ndu[0][0] = 1.0;
    for j in 1..=p {
        l[j] = u - k[i + 1 - j];
        r[j] = k[i + j] - u;
        let mut saved = 0.0;
        for q in 0..j {
            ndu[j][q] = r[q + 1] + l[j - q];
            let t = ndu[q][j - 1] / ndu[j][q];
            ndu[q][j] = saved + r[q + 1] * t;
            saved = l[j - q] * t;
        }
        ndu[j][j] = saved;
    }
    for row in out.iter_mut() { for x in row.iter_mut() { *x = 0.0; } }
    for j in 0..=p { out[0][j] = ndu[j][p]; }
    let n = nd.min(p);
    for rr in 0..=p {
        let mut a = [[0.0f64; MP]; 2];
        let (mut s1, mut s2) = (0usize, 1usize);
        a[0][0] = 1.0;
        for kk in 1..=n {
            let mut d = 0.0;
            let rk = rr as isize - kk as isize;
            let pk = p - kk;
            if rr >= kk {
                a[s2][0] = a[s1][0] / ndu[pk + 1][rk as usize];
                d = a[s2][0] * ndu[rk as usize][pk];
            }
            let j1: isize = if rk >= -1 { 1 } else { -rk };
            let j2: isize = if rr as isize - 1 <= pk as isize { kk as isize - 1 } else { p as isize - rr as isize };
            let mut j = j1;
            while j <= j2 {
                let ju = j as usize;
                let c = (rk + j) as usize;
                a[s2][ju] = (a[s1][ju] - a[s1][ju - 1]) / ndu[pk + 1][c];
                d += a[s2][ju] * ndu[c][pk];
                j += 1;
            }
            if rr <= pk {
                a[s2][kk] = -a[s1][kk - 1] / ndu[pk + 1][rr];
                d += a[s2][kk] * ndu[rr][pk];
            }
            out[kk][rr] = d;
            std::mem::swap(&mut s1, &mut s2);
        }
    }
    let mut rf = p as f64;
    for kk in 1..=n {
        for j in 0..=p { out[kk][j] *= rf; }
        rf *= (p - kk) as f64;
    }
}

struct Srf<'a> { pu: usize, pv: usize, nu: usize, nv: usize, ku: &'a [f64], kv: &'a [f64], cv: &'a [f64] }

#[derive(Default, Clone, Copy)]
struct D { s: [f64; 3], su: [f64; 3], sv: [f64; 3], suu: [f64; 3], svv: [f64; 3], suv: [f64; 3] }

impl<'a> Srf<'a> {
    /// Point and derivatives up to nd (as `srfD`)
    fn d(&self, u: f64, v: f64, nd: usize) -> D {
        let su = span(self.nu - 1, self.pu, u, self.ku);
        let sv = span(self.nv - 1, self.pv, v, self.kv);
        let (mut du, mut dv) = ([[0.0f64; MP]; 3], [[0.0f64; MP]; 3]);
        ders(su, u, self.pu, nd, self.ku, &mut du);
        ders(sv, v, self.pv, nd, self.kv, &mut dv);
        let h = |k: usize, l: usize| -> [f64; 4] {
            let (mut x, mut y, mut z, mut w) = (0.0f64, 0.0f64, 0.0f64, 0.0f64);
            for a in 0..=self.pu {
                let bu = du[k][a];
                if !truthy(bu) { continue; }
                let row = (su - self.pu + a) * self.nv;
                for b in 0..=self.pv {
                    let f = bu * dv[l][b];
                    if !truthy(f) { continue; }
                    let q = 4 * (row + sv - self.pv + b);
                    let ww = self.cv[q + 3] * f;
                    x += self.cv[q] * ww; y += self.cv[q + 1] * ww; z += self.cv[q + 2] * ww; w += ww;
                }
            }
            [x, y, z, w]
        };
        let h0 = h(0, 0);
        let w = h0[3];
        let mut r = D::default();
        r.s = [h0[0] / w, h0[1] / w, h0[2] / w];
        if nd >= 1 {
            let (a, b) = (h(1, 0), h(0, 1));
            let iw = 1.0 / w;
            for i in 0..3 {
                r.su[i] = (a[i] - r.s[i] * a[3]) * iw;
                r.sv[i] = (b[i] - r.s[i] * b[3]) * iw;
            }
            if nd >= 2 {
                let (aa, ab, bb) = (h(2, 0), h(1, 1), h(0, 2));
                for i in 0..3 {
                    r.suu[i] = ((aa[i] - r.su[i] * (2.0 * a[3])) - r.s[i] * aa[3]) * iw;
                    r.svv[i] = ((bb[i] - r.sv[i] * (2.0 * b[3])) - r.s[i] * bb[3]) * iw;
                    r.suv[i] = (((ab[i] - r.su[i] * b[3]) - r.sv[i] * a[3]) - r.s[i] * ab[3]) * iw;
                }
            }
        }
        r
    }
}

#[inline(always)]
fn cross(a: &[f64; 3], b: &[f64; 3]) -> [f64; 3] {
    [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
}
#[inline(always)]
fn dot(a: &[f64; 3], b: &[f64; 3]) -> f64 { a[0] * b[0] + a[1] * b[1] + a[2] * b[2] }

unsafe fn sl<'a>(p: *const f64, n: usize) -> &'a [f64] { std::slice::from_raw_parts(p, n) }

/// The tessellation grid of a surface (as the grid loop of `tessSurface`): (ru + 1) x (rv + 1) vertices,
/// row by row in u. Writes positions and normals (3 each) and, with kmode 1 (Gaussian) or 2 (mean),
/// the curvature. Returns 0, or 1 when the degree is too high for this core (the page then does it).
#[no_mangle]
pub unsafe extern "C" fn grid(pu: usize, pv: usize, nu: usize, nv: usize, ku: *const f64, nku: usize, kv: *const f64, nkv: usize,
    cv: *const f64, u0: f64, u1: f64, ru: usize, v0: f64, v1: f64, rv: usize, kmode: u32,
    pos: *mut f64, nor: *mut f64, kout: *mut f64) -> u32 {
    if pu + 1 > MP || pv + 1 > MP { return 1; }
    let s = Srf { pu, pv, nu, nv, ku: sl(ku, nku), kv: sl(kv, nkv), cv: sl(cv, 4 * nu * nv) };
    let nd = if kmode != 0 { 2 } else { 1 };
    let mut k = 0usize;
    for i in 0..=ru {
        let u = u0 + (u1 - u0) * i as f64 / ru as f64;
        for j in 0..=rv {
            let v = v0 + (v1 - v0) * j as f64 / rv as f64;
            vert(&s, u, v, u0, u1, v0, v1, nd, kmode, pos.add(3 * k), nor.add(3 * k), kout.add(k));
            k += 1;
        }
    }
    0
}

/// One vertex at (u, v) (as `vert` in `tessSurface`), for the cut edges of a trimmed mesh as well.
#[no_mangle]
pub unsafe extern "C" fn vert1(pu: usize, pv: usize, nu: usize, nv: usize, ku: *const f64, nku: usize, kv: *const f64, nkv: usize,
    cv: *const f64, u0: f64, u1: f64, v0: f64, v1: f64, u: f64, v: f64, kmode: u32, out: *mut f64) -> u32 {
    if pu + 1 > MP || pv + 1 > MP { return 1; }
    let s = Srf { pu, pv, nu, nv, ku: sl(ku, nku), kv: sl(kv, nkv), cv: sl(cv, 4 * nu * nv) };
    vert(&s, u, v, u0, u1, v0, v1, if kmode != 0 { 2 } else { 1 }, kmode, out, out.add(3), out.add(6));
    0
}

unsafe fn vert(s: &Srf, u: f64, v: f64, u0: f64, u1: f64, v0: f64, v1: f64, nd: usize, kmode: u32, pos: *mut f64, nor: *mut f64, kout: *mut f64) {
    let r = s.d(u, v, nd);
    let mut n = cross(&r.su, &r.sv);
    if hypot3(n[0], n[1], n[2]) < 1e-10 {
        let uu = u + (if u < (u0 + u1) / 2.0 { 1.0 } else { -1.0 }) * 2e-3 * (u1 - u0);
        let vv = v + (if v < (v0 + v1) / 2.0 { 1.0 } else { -1.0 }) * 2e-3 * (v1 - v0);
        let r2 = s.d(uu, vv, 1);
        n = cross(&r2.su, &r2.sv);
    }
    let mut l = hypot3(n[0], n[1], n[2]);
    if !truthy(l) { l = 1.0; }
    let il = 1.0 / l;
    let n = [n[0] * il, n[1] * il, n[2] * il];
    for i in 0..3 { *pos.add(i) = r.s[i]; *nor.add(i) = n[i]; }
    if kmode != 0 {
        let (e, f, g) = (dot(&r.su, &r.su), dot(&r.su, &r.sv), dot(&r.sv, &r.sv));
        let (ll, m, nn) = (dot(&r.suu, &n), dot(&r.suv, &n), dot(&r.svv, &n));
        let mut den = e * g - f * f;
        if !truthy(den) { den = 1e-12; }
        *kout = if kmode == 1 { (ll * nn - m * m) / den } else { (e * nn - 2.0 * f * m + g * ll) / (2.0 * den) };
    }
}

/// Points of a surface at the given (u, v) pairs (as `srfPt`): isocurves and borders.
#[no_mangle]
pub unsafe extern "C" fn pts(pu: usize, pv: usize, nu: usize, nv: usize, ku: *const f64, nku: usize, kv: *const f64, nkv: usize,
    cv: *const f64, uv: *const f64, n: usize, out: *mut f64) -> u32 {
    if pu + 1 > MP || pv + 1 > MP { return 1; }
    let s = Srf { pu, pv, nu, nv, ku: sl(ku, nku), kv: sl(kv, nkv), cv: sl(cv, 4 * nu * nv) };
    for i in 0..n {
        let r = s.d(*uv.add(2 * i), *uv.add(2 * i + 1), 0);
        for c in 0..3 { *out.add(3 * i + c) = r.s[c]; }
    }
    0
}
