// Lysbaker for betagrafikken i Barnerommet. Kjøres av tools/beta_lys.py (som lager scene.txt og valgene).
//   beta_lys bake scene.txt ut.f32 probe.f32    regner lyskart (v = 0 nederst) og lysprøver
//   beta_lys vis  scene.txt lm.f32 ut_ bredde høyde grå   forhåndsviser med lyskart × farge
// Verdien i kartet er E/PI: 1 betyr at flaten viser sin egen farge.
#include <algorithm>
#include <atomic>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <fstream>
#include <functional>
#include <map>
#include <sstream>
#include <string>
#include <thread>
#include <vector>
using namespace std;
struct V { float x = 0, y = 0, z = 0; };
static inline V operator+(V a, V b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
static inline V operator-(V a, V b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
static inline V operator*(V a, float s) { return {a.x * s, a.y * s, a.z * s}; }
static inline V operator*(V a, V b) { return {a.x * b.x, a.y * b.y, a.z * b.z}; }
static inline V &operator+=(V &a, V b) { a = a + b; return a; }
static inline float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline V cross(V a, V b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
static inline float len(V a) { return sqrtf(dot(a, a)); }
static inline V norm(V a) { float l = len(a); return l > 1e-12f ? a * (1 / l) : V{0, 1, 0}; }
static inline float lum(V c) { return .2126f * c.x + .7152f * c.y + .0722f * c.z; }
static inline float ss(float a, float b, float x) { x = min(1.f, max(0.f, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
static inline V mix(V a, V b, float t) { return a * (1 - t) + b * t; }
static inline float &ax(V &v, int i) { return (&v.x)[i]; }
static inline float ax(const V &v, int i) { return (&v.x)[i]; }

static map<string, vector<float>> P;
static float pf(const string &k) { auto i = P.find(k); if (i == P.end()) { fprintf(stderr, "mangler valg %s\n", k.c_str()); exit(2); } return i->second[0]; }
static V pv(const string &k) { pf(k); auto &a = P[k]; return {a[0], a[1], a[2]}; }

// ---- scene ----
struct Mat { V color, emis; int tex = -1, mirror = 0, dbl = 0, skip = 0; float trans = 0; };
struct Tex { int w = 0, h = 0; vector<float> d; };
struct Obj { int v0, vn, i0, in, mat; };
static vector<Mat> mats; static vector<Tex> texs; static vector<Obj> objs;
static vector<V> vp, vn; static vector<float> vuv, vl; static vector<array<V, 2>> solid;
struct Tri { int a, b, c, mat, chart; V n; };
static vector<Tri> tris;
struct Win { V lo, hi; }; static vector<Win> wins;   // rutene, alle i veggen mot +x (beta_lys.py dreier rommet hvis de står i en annen vegg)
static int W, H, NT = 2;
static string binf;

static void load(const char *f) {
  ifstream in(f); string line; int verts = 0, nt = 0;
  while (getline(in, line)) {
    stringstream s(line); string k; s >> k;
    if (k == "p") { string n; s >> n; float v; while (s >> v) P[n].push_back(v); }
    else if (k == "bin") s >> binf >> verts >> nt;
    else if (k == "mat") { Mat m; s >> m.color.x >> m.color.y >> m.color.z >> m.emis.x >> m.emis.y >> m.emis.z >> m.tex >> m.mirror >> m.dbl >> m.trans >> m.skip; mats.push_back(m); }
    else if (k == "tex") { Tex t; string q; s >> q >> t.w >> t.h; t.d.resize(t.w * t.h * 3); ifstream(q, ios::binary).read((char *)t.d.data(), t.d.size() * 4); texs.push_back(t); }
    else if (k == "obj") { Obj o; s >> o.v0 >> o.vn >> o.i0 >> o.in >> o.mat; objs.push_back(o); }
    else if (k == "win") { Win win; s >> win.lo.x >> win.lo.y >> win.lo.z >> win.hi.x >> win.hi.y >> win.hi.z; wins.push_back(win); }
    else if (k == "solid") { array<V, 2> a; s >> a[0].x >> a[0].y >> a[0].z >> a[1].x >> a[1].y >> a[1].z; solid.push_back(a); }
  }
  ifstream b(binf, ios::binary); vector<int8_t> n8(verts * 4); vector<uint16_t> u16(verts * 2); vector<uint32_t> ix(nt * 3);
  vp.resize(verts); vn.resize(verts); vuv.resize(verts * 2); vl.resize(verts * 2);
  b.read((char *)vp.data(), verts * 12); b.read((char *)n8.data(), verts * 4); b.read((char *)vuv.data(), verts * 8); b.read((char *)u16.data(), verts * 4); b.read((char *)ix.data(), nt * 12);
  if (!b) { fprintf(stderr, "rom.bin er for kort\n"); exit(2); }
  for (int i = 0; i < verts; i++) { vn[i] = norm({n8[i * 4] / 127.f, n8[i * 4 + 1] / 127.f, n8[i * 4 + 2] / 127.f}); vl[i * 2] = u16[i * 2] / 65535.f; vl[i * 2 + 1] = u16[i * 2 + 1] / 65535.f; }
  // lapper: trekanter som deler hjørner (samme objekt, samme uv1)
  vector<int> up(verts); for (int i = 0; i < verts; i++) up[i] = i;
  function<int(int)> fnd = [&](int x) { while (up[x] != x) x = up[x] = up[up[x]]; return x; };
  for (auto &o : objs) { map<pair<int, int>, int> same; for (int i = o.v0; i < o.v0 + o.vn; i++) { auto r = same.insert({{u16[i * 2], u16[i * 2 + 1]}, i}); if (!r.second) up[fnd(i)] = fnd(r.first->second); } }
  for (auto &o : objs) for (int i = o.i0; i + 2 < o.i0 + o.in; i += 3) {
    Tri t; t.a = ix[i] + o.v0; t.b = ix[i + 1] + o.v0; t.c = ix[i + 2] + o.v0; t.mat = o.mat; if (mats[o.mat].skip == 1) continue;
    V g = cross(vp[t.b] - vp[t.a], vp[t.c] - vp[t.a]); if (dot(g, g) < 1e-14f) continue; g = norm(g); if (dot(g, vn[t.a] + vn[t.b] + vn[t.c]) < 0) g = g * -1; t.n = g;
    up[fnd(t.a)] = fnd(t.b); up[fnd(t.b)] = fnd(t.c); tris.push_back(t);
  }
  for (auto &t : tris) t.chart = fnd(t.a);
  P["lm"].empty() ? (void)0 : (void)(W = P["lm"][0], H = P["lm"][1]); NT = pf("traader");
}

// ---- BVH ----
struct Node { V lo; int first; V hi; int cnt; };
struct TR { V p, e1, e2; int id; };
static vector<Node> nd; static vector<TR> tr;
static void build() {
  int n = tris.size(); vector<V> lo(n), hi(n), c(n); vector<int> id(n);
  for (int i = 0; i < n; i++) { id[i] = i; V q[3] = {vp[tris[i].a], vp[tris[i].b], vp[tris[i].c]}; for (int k = 0; k < 3; k++) { ax(lo[i], k) = min({ax(q[0], k), ax(q[1], k), ax(q[2], k)}) - 1e-4f; ax(hi[i], k) = max({ax(q[0], k), ax(q[1], k), ax(q[2], k)}) + 1e-4f; } c[i] = (lo[i] + hi[i]) * .5f; }
  nd.reserve(n * 2 + 2); nd.push_back({{}, 0, {}, n});
  vector<int> st{0};
  while (!st.empty()) {
    int ni = st.back(); st.pop_back(); int f = nd[ni].first, m = nd[ni].cnt; V L{1e9, 1e9, 1e9}, U{-1e9, -1e9, -1e9}, cl = L, cu = U;
    for (int i = f; i < f + m; i++) for (int k = 0; k < 3; k++) { int t = id[i]; ax(L, k) = min(ax(L, k), ax(lo[t], k)); ax(U, k) = max(ax(U, k), ax(hi[t], k)); ax(cl, k) = min(ax(cl, k), ax(c[t], k)); ax(cu, k) = max(ax(cu, k), ax(c[t], k)); }
    nd[ni].lo = L; nd[ni].hi = U; if (m <= 2) continue;
    const int B = 24; float best = 1e30f; int ba = -1, bb = 0; auto area = [](V a, V b) { V d = b - a; return d.x * d.y + d.y * d.z + d.z * d.x; };
    for (int k = 0; k < 3; k++) {
      float w = ax(cu, k) - ax(cl, k); if (w < 1e-5f) continue; int cn[B] = {}; V bl[B], bu[B]; for (int j = 0; j < B; j++) bl[j] = {1e9, 1e9, 1e9}, bu[j] = {-1e9, -1e9, -1e9};
      for (int i = f; i < f + m; i++) { int t = id[i], j = min(B - 1, (int)((ax(c[t], k) - ax(cl, k)) / w * B)); cn[j]++; for (int q = 0; q < 3; q++) ax(bl[j], q) = min(ax(bl[j], q), ax(lo[t], q)), ax(bu[j], q) = max(ax(bu[j], q), ax(hi[t], q)); }
      float ra[B]; int rc[B]; V a{1e9, 1e9, 1e9}, b{-1e9, -1e9, -1e9}; int s = 0;
      for (int j = B - 1; j > 0; j--) { for (int q = 0; q < 3; q++) ax(a, q) = min(ax(a, q), ax(bl[j], q)), ax(b, q) = max(ax(b, q), ax(bu[j], q)); s += cn[j]; ra[j] = s ? area(a, b) : 0; rc[j] = s; }
      a = {1e9, 1e9, 1e9}; b = {-1e9, -1e9, -1e9}; s = 0;
      for (int j = 0; j < B - 1; j++) { for (int q = 0; q < 3; q++) ax(a, q) = min(ax(a, q), ax(bl[j], q)), ax(b, q) = max(ax(b, q), ax(bu[j], q)); s += cn[j]; if (!s || !rc[j + 1]) continue; float cst = area(a, b) * s + ra[j + 1] * rc[j + 1]; if (cst < best) best = cst, ba = k, bb = j; }
    }
    if (ba < 0 || (m <= 5 && best + area(L, U) * 1.2f > area(L, U) * m)) { if (m <= 8) continue; }
    int mid; if (ba < 0) mid = f + m / 2; else { float w = ax(cu, ba) - ax(cl, ba); mid = partition(id.begin() + f, id.begin() + f + m, [&](int t) { return min(B - 1, (int)((ax(c[t], ba) - ax(cl, ba)) / w * B)) <= bb; }) - id.begin(); }
    int l = nd.size(); nd.push_back({{}, f, {}, mid - f}); nd.push_back({{}, mid, {}, f + m - mid}); nd[ni].first = l; nd[ni].cnt = 0; st.push_back(l); st.push_back(l + 1);
  }
  tr.resize(n); for (int i = 0; i < n; i++) { auto &t = tris[id[i]]; tr[i] = {vp[t.a], vp[t.b] - vp[t.a], vp[t.c] - vp[t.a], id[i]}; }
}
struct Hit { float t, u, v; int id; };
static inline float slab(const Node &n, V o, V r, float tm) {
  float a = (n.lo.x - o.x) * r.x, b = (n.hi.x - o.x) * r.x, c = (n.lo.y - o.y) * r.y, d = (n.hi.y - o.y) * r.y, e = (n.lo.z - o.z) * r.z, f = (n.hi.z - o.z) * r.z;
  float lo = max(max(min(a, b), min(c, d)), max(min(e, f), 0.f)), hi = min(min(max(a, b), max(c, d)), min(max(e, f), tm)); return lo <= hi ? lo : 1e30f;
}
template <bool ANY> static bool trace(V o, V d, float tm, Hit &h) {
  auto inv = [](float x) { return 1 / (fabsf(x) < 1e-9f ? copysignf(1e-9f, x) : x); }; V r{inv(d.x), inv(d.y), inv(d.z)};
  int st[64], sp = 0, n = 0; h.id = -1; h.t = tm; if (slab(nd[0], o, r, tm) > 1e29f) return false;
  for (;;) {
    const Node &q = nd[n];
    if (q.cnt) {
      for (int i = q.first; i < q.first + q.cnt; i++) {
        const TR &t = tr[i]; V p = cross(d, t.e2); float det = dot(t.e1, p); if (fabsf(det) < 1e-12f) continue; float id = 1 / det; V s = o - t.p; float u = dot(s, p) * id; if (u < 0 || u > 1) continue; V k = cross(s, t.e1); float v = dot(d, k) * id; if (v < 0 || u + v > 1) continue; float tt = dot(t.e2, k) * id; if (mats[tris[t.id].mat].skip == 2) continue;      // kaster ikke skygge
        if (tt <= 1e-4f || tt >= h.t) continue; if (ANY) { V e = mats[tris[t.id].mat].emis; if (e.x + e.y + e.z > 0) continue; h.id = t.id; return true; } h = {tt, u, v, t.id};
      }
    } else {
      float a = slab(nd[q.first], o, r, h.t), b = slab(nd[q.first + 1], o, r, h.t); int l = q.first, m = l + 1; if (b < a) swap(a, b), swap(l, m);
      if (a < 1e29f) { if (b < 1e29f) st[sp++] = m; n = l; continue; }
    }
    if (!sp) break; n = st[--sp];
  }
  return h.id >= 0;
}
static inline bool blocked(V o, V d, float tm) { Hit h; return trace<true>(o, d, tm, h); }

static void par(int n, const function<void(int)> &f) { atomic<int> k{0}; vector<thread> t; for (int i = 0; i < NT; i++) t.emplace_back([&] { int j; while ((j = k++) < n) f(j); }); for (auto &x : t) x.join(); }
static inline uint32_t hs(uint32_t x) { x ^= x >> 16; x *= 0x7feb352d; x ^= x >> 15; x *= 0x846ca68b; return x ^ x >> 16; }
static inline float fr(float x) { return x - floorf(x); }
static inline float u01(uint32_t h) { return (h >> 8) * (1 / 16777216.f); }
static inline void r2(int i, float a, float b, float &u, float &v) { u = fr(a + i * .7548776662467f); v = fr(b + i * .5698402909980f); }
static void basis(V n, V &a, V &b) { a = norm(fabsf(n.x) > .6f ? cross(n, {0, 1, 0}) : cross(n, {1, 0, 0})); b = cross(n, a); }

static V texel(const Mat &m, float u, float v) {
  if (m.tex < 0) return m.color; const Tex &t = texs[m.tex]; auto w = [&](float x) { if (m.mirror) { x = fabsf(x - 2 * floorf(x * .5f + .5f)); return min(x, .9999f); } return fr(x); };
  float fx = w(u) * t.w - .5f, fy = (1 - w(v)) * t.h - .5f; int x = floorf(fx), y = floorf(fy); fx -= x; fy -= y; V c;
  for (int j = 0; j < 2; j++) for (int i = 0; i < 2; i++) { int X = (x + i + t.w) % t.w, Y = (y + j + t.h) % t.h; const float *q = &t.d[(Y * t.w + X) * 3]; c += V{q[0], q[1], q[2]} * ((i ? fx : 1 - fx) * (j ? fy : 1 - fy)); }
  return c * m.color;
}
static V albedo(const Tri &t, float u, float v) { float w = 1 - u - v; return texel(mats[t.mat], vuv[t.a * 2] * w + vuv[t.b * 2] * u + vuv[t.c * 2] * v, vuv[t.a * 2 + 1] * w + vuv[t.b * 2 + 1] * u + vuv[t.c * 2 + 1] * v); }

// ---- lysene ----
static float kR, kS, maxS; static V sunD, sunC, skyC, gndC, lampP, lampC, glC; static float sunR, lampR, glB, glU, glS, glD0, glD1, spS; static V rlo, rhi;
static void lights() {
  kR = pf("kontakt_avstand"); kS = pf("kontakt_styrke"); maxS = pf("maks_prove");
  sunD = norm(pv("sol_fra") - pv("sol_mot")); sunC = pv("sol_farge") * pf("sol_styrke"); sunR = tanf(pf("sol_radius") * 3.14159f / 180);
  skyC = pv("himmel_farge") * pf("himmel_styrke"); gndC = pv("bakke_farge") * pf("himmel_styrke"); lampP = pv("lampe_pos"); lampC = pv("lampe_farge") * pf("lampe_styrke"); lampR = pf("lampe_radius");
  glC = pv("glod_farge") * pf("glod_styrke"); glB = pf("glod_alle"); glU = pf("glod_ovenfra"); glS = pf("glod_vindu"); glD0 = P["glod_avstand"][0]; glD1 = P["glod_avstand"][1]; spS = pf("sprett_styrke"); rlo = pv("rom_min"); rhi = pv("rom_max");
}
static inline V sunJ(float u, float v) { static V a, b; static bool ok = (basis(sunD, a, b), true); (void)ok; float r = sqrtf(u) * sunR, p = v * 6.28318f; return norm(sunD + a * (r * cosf(p)) + b * (r * sinf(p))); }
static bool sunHit(V o, V d) { float t = (wins[0].lo.x - o.x) / d.x; if (t <= 0) return false; V p = o + d * t; for (auto &win : wins) if (p.y >= win.lo.y && p.y <= win.hi.y && p.z >= win.lo.z && p.z <= win.hi.z) return !blocked(o, d, 200); return false; }
static V skyL(V d) { return mix(gndC, skyC, ss(-.12f, .12f, d.y)); }
// kunstig glød fra vegger og tak: erstatter himmellyset i skissen, som slapp inn gjennom veggene
static V glow(V p, V d, float t) {
  const float e = .5f; if (!(p.x < rlo.x + e || p.x > rhi.x - e || p.z < rlo.z + e || p.z > rhi.z - e || p.y > rhi.y - e)) return {};
  return glC * (ss(glD0, glD1, t) * ss(-.25f, .1f, d.y) * (glB + glU * max(0.f, d.y) + glS * max(0.f, d.x)));
}
// dir=0: middel over alle retninger (lysprøver)
static V windowOne(const Win &win, V p, V n, int N, uint32_t seed, bool sphere) {
  int k = max(2, (int)roundf(sqrtf(N))); V s; float A = (win.hi.y - win.lo.y) * (win.hi.z - win.lo.z); if (p.x > win.lo.x - .02f) return {}; if (!sphere) { bool any = false; for (int c = 0; c < 4; c++) if (dot(V{win.lo.x, c & 1 ? win.hi.y : win.lo.y, c & 2 ? win.hi.z : win.lo.z} - p, n) > 0) any = true; if (!any) return {}; }
  for (int j = 0; j < k; j++) for (int i = 0; i < k; i++) { uint32_t h = hs(seed + j * k + i); V q{win.lo.x, win.lo.y + (win.hi.y - win.lo.y) * (i + u01(h)) / k, win.lo.z + (win.hi.z - win.lo.z) * (j + u01(hs(h))) / k}; V d = q - p; float r2 = dot(d, d), r = sqrtf(r2); d = d * (1 / r); float c = sphere ? .25f : dot(d, n); if (c <= 0) continue; if (blocked(p, d, r * 1.06f)) continue; s += skyL(d) * (c * d.x / max(r2, 1.f)); }
  return s * (A / (k * k) / 3.14159f);
}
static V windowLight(V p, V n, int N, uint32_t seed, bool sphere) { V s; for (size_t i = 0; i < wins.size(); i++) s += windowOne(wins[i], p, n, N, seed + i * 7717, sphere); return s; }
static V lampLight(V p, V n, int N, uint32_t seed, bool sphere) {
  V s; if (lampC.x <= 0) return s; if (len(lampP - p) > 70) return s; 
  for (int i = 0; i < N; i++) { float u, v; r2(i, u01(hs(seed)), u01(hs(seed + 77)), u, v); float z = 1 - 2 * u, q = sqrtf(max(0.f, 1 - z * z)); V l = lampP + V{q * cosf(v * 6.2832f), z, q * sinf(v * 6.2832f)} * lampR; V d = l - p; float r2_ = dot(d, d), r = sqrtf(r2_); d = d * (1 / r); float c = sphere ? .25f : dot(d, n); if (c <= 0) continue; if (blocked(p, d, r)) continue;
    float sh = .38f + .62f * ss(.45f, .68f, fabsf(d.y)); // skjermen slipper mest lys opp og ned
    s += lampC * (c * sh / (r2_ + 2.f)); }
  return s * (1.f / N / 3.14159f);
}

// ---- lyskart ----
static vector<int> cov; static const int S = 4; // 4×4 delprøver per teksel: trekant eller -1
static vector<V> LM, tp, tn; static vector<int> tch; static vector<uint8_t> val;
static void raster() {
  int w = W * S, h = H * S; cov.assign((size_t)w * h, -1); long over = 0;
  for (int i = 0; i < (int)tris.size(); i++) {
    auto &t = tris[i]; float x[3] = {vl[t.a * 2] * w, vl[t.b * 2] * w, vl[t.c * 2] * w}, y[3] = {vl[t.a * 2 + 1] * h, vl[t.b * 2 + 1] * h, vl[t.c * 2 + 1] * h};
    float d = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0]); if (fabsf(d) < 1e-9f) continue; float id = 1 / d;
    int x0 = max(0, (int)floorf(min({x[0], x[1], x[2]}))), x1 = min(w - 1, (int)ceilf(max({x[0], x[1], x[2]}))), y0 = max(0, (int)floorf(min({y[0], y[1], y[2]}))), y1 = min(h - 1, (int)ceilf(max({y[0], y[1], y[2]})));
    for (int Y = y0; Y <= y1; Y++) for (int X = x0; X <= x1; X++) { float px = X + .5f - x[0], py = Y + .5f - y[0]; float u = (px * (y[2] - y[0]) - py * (x[2] - x[0])) * id, v = (py * (x[1] - x[0]) - px * (y[1] - y[0])) * id; if (u < -1e-4f || v < -1e-4f || u + v > 1.0001f) continue; int &c = cov[(size_t)Y * w + X]; if (c >= 0 && tris[c].chart != t.chart) over++; c = i; }
  }
  if (over > 200) fprintf(stderr, "ADVARSEL: %ld delprøver ligger i to lapper (uv1 overlapper)\n", over);
}
struct Pt { V p, n, g; int tri; float u, v; };
static Pt point(size_t sub) {
  int i = cov[sub]; auto &t = tris[i]; int w = W * S, h = H * S; float X = sub % w + .5f, Y = sub / w + .5f;
  float x0 = vl[t.a * 2] * w, y0 = vl[t.a * 2 + 1] * h, x1 = vl[t.b * 2] * w - x0, y1 = vl[t.b * 2 + 1] * h - y0, x2 = vl[t.c * 2] * w - x0, y2 = vl[t.c * 2 + 1] * h - y0, id = 1 / (x1 * y2 - x2 * y1); X -= x0; Y -= y0;
  float u = min(1.f, max(0.f, (X * y2 - Y * x2) * id)), v = min(1 - u, max(0.f, (Y * x1 - X * y1) * id)), q = 1 - u - v; Pt r; r.p = vp[t.a] * q + vp[t.b] * u + vp[t.c] * v; r.n = norm(vn[t.a] * q + vn[t.b] * u + vn[t.c] * v); r.g = t.n; r.tri = i; r.u = u; r.v = v; return r;
}
static inline V lmAt(const Tri &t, float u, float v) { float q = 1 - u - v; int x = min(W - 1, max(0, (int)((vl[t.a * 2] * q + vl[t.b * 2] * u + vl[t.c * 2] * v) * W))), y = min(H - 1, max(0, (int)((vl[t.a * 2 + 1] * q + vl[t.b * 2 + 1] * u + vl[t.c * 2 + 1] * v) * H))); return LM[y * W + x]; }
// lyset en stråle møter; back = traff innsiden av noe
static V radiance(V o, V d, bool &back, float *dist = nullptr) {
  Hit h; back = false; if (dist) *dist = 1e9f; if (!trace<false>(o, d, 300, h)) { V p = o + d * 60; return glow({rhi.x, p.y, p.z}, d, 60) * .6f; }
  auto &t = tris[h.id]; const Mat &m = mats[t.mat]; if (dot(t.n, d) > 0 && !m.dbl) { back = true; return {}; }
  if (dist) *dist = h.t;
  V p = o + d * h.t; return albedo(t, h.u, h.v) * lmAt(t, h.u, h.v) * spS + glow(p, d, h.t);
}
static void fill(vector<V> &m, vector<uint8_t> ok, int passes) { // brer ut til tomme teksler, helst innen samme lapp
  vector<int> todo; for (int i = 0; i < W * H; i++) if (!ok[i]) { int x = i % W, y = i / W; bool near = false; for (int b = -1; b <= 1; b++) for (int a = -1; a <= 1; a++) { int X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < W && Y < H && ok[Y * W + X]) near = true; } if (near) todo.push_back(i); }
  for (int k = 0; k < passes && !todo.empty(); k++) {
    vector<V> res(todo.size()); vector<uint8_t> got(todo.size());
    for (size_t j = 0; j < todo.size(); j++) { int i = todo[j], x = i % W, y = i / W; V s, s2; float w = 0, w2 = 0; for (int b = -1; b <= 1; b++) for (int a = -1; a <= 1; a++) { int X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; int q = Y * W + X; if (!ok[q]) continue; float g = a && b ? .7f : 1; if (tch[i] >= 0 && tch[q] == tch[i]) s += m[q] * g, w += g; else s2 += m[q] * g, w2 += g; }
      if (w > 0) res[j] = s * (1 / w), got[j] = 1; else if (w2 > 0 && (tch[i] < 0 || k > 24)) res[j] = s2 * (1 / w2), got[j] = 1; }
    vector<int> nx; for (size_t j = 0; j < todo.size(); j++) if (got[j]) m[todo[j]] = res[j], ok[todo[j]] = 1; else nx.push_back(todo[j]);
    for (size_t j = 0; j < todo.size(); j++) if (got[j]) { int x = todo[j] % W, y = todo[j] / W; for (int b = -1; b <= 1; b++) for (int a = -1; a <= 1; a++) { int X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < W && Y < H && ok[Y * W + X] == 0) ok[Y * W + X] = 2, nx.push_back(Y * W + X); } }
    for (int i : nx) if (ok[i] == 2) ok[i] = 0; todo.swap(nx);
  }
}
struct Acc { V s; float l = 0, l2 = 0, oc = 0; int n = 0; };
static void hemi(const Pt &q, V n, V g, int N, int off, uint32_t seed, Acc &a, int &bk) {
  V x, y; basis(n, x, y); float ru = u01(hs(seed)), rv = u01(hs(seed * 3 + 1)); V o = q.p + g * .03f;
  for (int i = 0; i < N; i++) { float u, v; r2(off + i * 4, ru, rv, u, v); float r = sqrtf(u), f = v * 6.2831853f; V d = norm(x * (r * cosf(f)) + y * (r * sinf(f)) + n * sqrtf(1 - u)); if (dot(d, g) <= .001f) d = norm(d - g * (dot(d, g) * 1.9f - .01f)); bool b; float ds; V c = radiance(o, d, b, &ds); if (b) { bk++; continue; } if (ds < kR) { ds = 1 - ds / kR; a.oc += ds * ds; } float l0 = lum(c), cm = maxS; if (l0 > cm) c = c * (cm / l0); a.s += c; float l = lum(c); a.l += l; a.l2 += l * l; a.n++; }
}
static int subs(int i, size_t *c) { int x = i % W, y = i / W, n = 0; for (int q = 0; q < 4; q++) for (int k = 0; k < 4; k++) { size_t s = (size_t)(y * S + (q / 2) * 2 + k / 2) * (W * S) + x * S + (q % 2) * 2 + k % 2; if (cov[s] >= 0) c[n++] = s; } return n; }
static void denoise(vector<V> &m, vector<float> &var, int levels) {
  float kl = pf("stoy_lys"); vector<V> o(m.size()); vector<float> vo(var.size());
  for (int L = 0; L < levels; L++) { int st = 1 << L;
    par(H, [&](int y) { for (int x = 0; x < W; x++) { int i = y * W + x; if (!val[i]) { o[i] = m[i]; vo[i] = var[i]; continue; }
      float vb = 0, vw = 0; for (int b = -1; b <= 1; b++) for (int a = -1; a <= 1; a++) { int X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; int j = Y * W + X; if (val[j] && tch[j] == tch[i]) { float g = (a ? 1 : 2) * (b ? 1 : 2); vb += var[j] * g; vw += g; } }
      float sl = kl * sqrtf(vb / vw) + .0015f, l0 = lum(m[i]); V s; float w = 0, v2 = 0; static const float K[3] = {.375f, .25f, .0625f};
      for (int b = -2; b <= 2; b++) for (int a = -2; a <= 2; a++) { int X = x + a * st, Y = y + b * st; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; int j = Y * W + X; if (!val[j] || tch[j] != tch[i]) continue; V dp = tp[j] - tp[i]; float dn = max(0.f, dot(tn[i], tn[j])); dn *= dn; dn *= dn; dn *= dn; dn *= dn; float g = K[abs(a)] * K[abs(b)] * dn * expf(-fabsf(dot(dp, tn[i])) * 4 - fabsf(lum(m[j]) - l0) / sl) * (dot(dp, dp) < .09f * st * st * 8 + 1 ? 1 : 0); s += m[j] * g; w += g; v2 += var[j] * g * g; }
      if (w > 0) o[i] = s * (1 / w), vo[i] = v2 / (w * w); else o[i] = m[i], vo[i] = var[i]; } });
    m.swap(o); var.swap(vo); }
}
static double now() { return chrono::duration<double>(chrono::steady_clock::now().time_since_epoch()).count(); }

static void bake(const char *out, const char *pout) {
  double t0 = now(); raster(); int NN = W * H; LM.assign(NN, {}); tp.assign(NN, {}); tn.assign(NN, {}); tch.assign(NN, -1); val.assign(NN, 0); long used = 0;
  for (int i = 0; i < NN; i++) { size_t c[16]; int n = subs(i, c); if (!n) continue; used++; Pt q = point(c[n / 2]); int ch = tris[q.tri].chart; V p, nn; int k = 0; for (int j = 0; j < n; j++) { Pt r = point(c[j]); if (tris[r.tri].chart != ch) continue; p += r.p; nn += r.n; k++; } tp[i] = p * (1.f / k); tn[i] = norm(nn); tch[i] = ch; val[i] = 1; }
  printf("raster %.1fs, %zu trekanter, %.0f%% av kartet brukt\n", now() - t0, tris.size(), 100. * used / NN); fflush(stdout);
  vector<V> sun(NN), soft(NN), ind(NN), occ(NN); vector<float> var(NN), vs(NN); int ns = pf("prover_sol"), nw = pf("prover_vindu"), nl = pf("prover_lampe");
  auto trans = [&](int tri) { return mats[tris[tri].mat].trans; };
  // direkte lys
  par(H, [&](int y) { for (int x = 0; x < W; x++) { int i = y * W + x; if (!val[i]) continue; size_t c[16]; int n = subs(i, c); uint32_t sd = hs(i * 2654435761u + 1); float ru = u01(sd), rv = u01(hs(sd)); V s, f; float tw = trans(cov[c[0]]);
    auto sunv = [&](float side) { float z = 0; for (int k = 0; k < ns; k++) { Pt r = point(c[k * n / ns]); V N = r.n * side; float u, v; r2(k, ru, rv, u, v); V d = sunJ(u, v); float cs = dot(N, d); if (cs <= 0) continue; V G = dot(r.g, N) < 0 ? r.g * -1 : r.g; if (dot(G, d) <= 0) continue; if (sunHit(r.p + G * .03f, d)) z += cs; } return z / ns; };
    float a = sunv(1) * (1 - tw); if (tw > 0) a += sunv(-1) * tw; sun[i] = sunC * a;
    const int G = 4; float m2 = 0, m1 = 0; for (int g = 0; g < G; g++) { Pt r = point(c[g * n / G]); V t = (windowLight(r.p + r.g * .03f, r.n, max(4, nw / G), sd + g * 9973, false) + lampLight(r.p + r.g * .03f, r.n, max(1, nl / G), sd + g * 131, false)) * (1 - tw); if (tw > 0) t += (windowLight(r.p - r.g * .03f, r.n * -1, max(4, nw / G), sd + g * 9973, false) + lampLight(r.p - r.g * .03f, r.n * -1, max(1, nl / G), sd + g * 131, false)) * tw; f += t; float l = lum(t); m1 += l; m2 += l * l; }
    soft[i] = f * (1.f / G); m1 /= G; vs[i] = max(0.f, m2 / G - m1 * m1) / (G - 1) * .5f; } });
  printf("direkte lys %.1fs\n", now() - t0); fflush(stdout);
  { vector<float> v(NN, .003f); denoise(sun, v, 1); }
  denoise(soft, vs, 3); for (int i = 0; i < NN; i++) LM[i] = sun[i] + soft[i];
  { auto ok = val; fill(LM, ok, 4); }
  auto gather = [&](int N, uint32_t sd0, bool final) { vector<uint8_t> bad(NN);
    par(H, [&](int y) { for (int x = 0; x < W; x++) { int i = y * W + x; if (!val[i] && tch[i] < 0) continue; size_t c[16]; int n = subs(i, c); if (!n) continue; uint32_t sd = hs(i * 2654435761u + sd0); V s; float w = 0, l = 0, l2 = 0, ln = 0, oc = 0, ow = 0; float tw = trans(cov[c[0]]);
      for (int side = 0; side < (tw > 0 ? 2 : 1); side++) { float sw = side ? tw : 1 - tw; V ss_; int gw = 0; for (int g = 0; g < 4; g++) { Pt q = point(c[min(n - 1, g * n / 4 + (int)(hs(sd + g) % max(1, n / 4)))]); Acc a; int bk = 0; hemi(q, side ? q.n * -1 : q.n, side ? q.g * -1 : q.g, max(1, N / 4), g, sd, a, bk); if (bk > (a.n + bk) * .4f || !a.n) continue; ss_ += a.s * (1.f / a.n); oc += a.oc / a.n * sw; ow += sw; gw++; l += a.l; l2 += a.l2; ln += a.n; } if (gw) s += ss_ * (sw / gw), w += sw; }
      if (w > 0) { ind[i] = s * (1 / w); if (final) occ[i].x = oc / ow; float m = l / ln; var[i] = max(0.f, l2 / ln - m * m) / ln * .3f; } else bad[i] = 1; } });
    for (int i = 0; i < NN; i++) val[i] = tch[i] >= 0 && !bad[i]; denoise(ind, var, final ? (int)pf("stoy_nivaa") : 3); if (final) { vector<float> v0(NN); for (int i = 0; i < NN; i++) occ[i] = {occ[i].x, occ[i].x, occ[i].x}, v0[i] = .0004f; denoise(occ, v0, 2); } };
  int nb = pf("sprett"); for (int b = 0; b < nb; b++) { bool last = b == nb - 1; gather(last ? pf("prover_samle") : pf("prover_sprett"), 1000 + b * 77, last); for (int i = 0; i < NN; i++) LM[i] = sun[i] + (soft[i] + ind[i]) * (1 - kS * min(1.f, occ[i].x)); if (!last) fill(LM, val, 6); printf("sprett %d %.1fs\n", b + 1, now() - t0); fflush(stdout); }
  float mn = pf("minst"); V mc = pv("minst_farge"); long nbad = 0; for (int i = 0; i < NN; i++) { if (tch[i] >= 0 && !val[i]) nbad++; float l = lum(LM[i]), want = powf(l * l * l + mn * mn * mn, 1 / 3.f); LM[i] += mc * (want - l); }
  fill(LM, val, 4000); printf("gjemte teksler %.1f%%, kart ferdig %.1fs\n", 100. * nbad / max(1L, used), now() - t0);
  ofstream(out, ios::binary).write((char *)LM.data(), (size_t)NN * 12);
  // ---- lysprøver: middel over alle retninger, uten direkte sol; A = andel sol ----
  int nx = P["probe"][0], ny = P["probe"][1], nz = P["probe"][2], n = nx * ny * nz; V a = pv("probe_min"), b = pv("probe_max"); vector<float> pr(n * 4); vector<uint8_t> ok(n); int NR = pf("prover_probe"); float pl = pf("probe_lampe");
  auto inside = [&](V p) { for (auto &s : solid) if (p.x > s[0].x && p.y > s[0].y && p.z > s[0].z && p.x < s[1].x && p.y < s[1].y && p.z < s[1].z) return true; return false; };
  V st{(b.x - a.x) / (nx - 1), (b.y - a.y) / (ny - 1), (b.z - a.z) / (nz - 1)}; auto pos = [&](int i) { return V{a.x + st.x * (i % nx), a.y + st.y * (i / nx % ny), a.z + st.z * (i / nx / ny)}; };
  par(n, [&](int i) { V p = pos(i); if (inside(p)) return; uint32_t sd = hs(i + 5); float ru = u01(sd), rv = u01(hs(sd)); V s; int k = 0, bk = 0; for (int j = 0; j < NR; j++) { float u, v; r2(j, ru, rv, u, v); float z = 1 - 2 * u, q = sqrtf(max(0.f, 1 - z * z)); bool bb; V c = radiance(p, {q * cosf(v * 6.2832f), z, q * sinf(v * 6.2832f)}, bb); if (bb) { bk++; continue; } s += c; k++; } if (bk > NR * .3f || !k) return; s = s * (1.f / k) + windowLight(p, {}, 64, sd, true) + lampLight(p, {}, 16, sd, true) * pl;
    float l = lum(s), want = powf(l * l * l + mn * mn * mn, 1 / 3.f); s += mc * (want - l);
    float z = 0; int m = 0; for (int j = 0; j < 96; j++) { float u, v; r2(j, ru, rv, u, v); V q = p + V{(u01(hs(sd + j * 3)) - .5f) * st.x, (u01(hs(sd + j * 3 + 1)) - .5f) * st.y, (u01(hs(sd + j * 3 + 2)) - .5f) * st.z} * .8f; if (inside(q)) continue; m++; if (sunHit(q, sunJ(u, v))) z++; } pr[i * 4] = s.x; pr[i * 4 + 1] = s.y; pr[i * 4 + 2] = s.z; pr[i * 4 + 3] = m ? z / m : 0; ok[i] = 1; });
  int nf = 0; for (int i = 0; i < n; i++) if (!ok[i]) { nf++; V p = pos(i); float bd = 1e9; int bj = -1; for (int j = 0; j < n; j++) if (ok[j]) { V d = pos(j) - p; d.y *= d.y < 0 ? 1.6f : 1; float q = dot(d, d); if (q < bd) bd = q, bj = j; } if (bj >= 0) for (int k = 0; k < 4; k++) pr[i * 4 + k] = pr[bj * 4 + k]; }
  ofstream(pout, ios::binary).write((char *)pr.data(), pr.size() * 4); printf("lysprøver: %d av %d inne i noe, ferdig %.1fs\n", nf, n, now() - t0);
}

static V aces(V c, float ex) { // som ACESFilmicToneMapping i three
  c = c * (ex / .6f); V a{.59719f * c.x + .35458f * c.y + .04823f * c.z, .07600f * c.x + .90834f * c.y + .01566f * c.z, .02840f * c.x + .13383f * c.y + .83777f * c.z}; auto f = [](float v) { return (v * (v + .0245786f) - .000090537f) / (v * (.983729f * v + .4329510f) + .238081f); }; a = {f(a.x), f(a.y), f(a.z)};
  return {1.60475f * a.x - .53108f * a.y - .07367f * a.z, -.10208f * a.x + 1.10813f * a.y - .00605f * a.z, -.00327f * a.x - .07276f * a.y + 1.07602f * a.z};
}
static void vis(const char *lf, const string &out, int w, int h, bool gray) {
  LM.resize(W * H); ifstream(lf, ios::binary).read((char *)LM.data(), (size_t)W * H * 12); float ex = pf("vis_eksponering");
  auto bil = [&](float u, float v) { float x = u * W - .5f, y = v * H - .5f; int X = floorf(x), Y = floorf(y); x -= X; y -= Y; V c; for (int j = 0; j < 2; j++) for (int i = 0; i < 2; i++) c += LM[min(H - 1, max(0, Y + j)) * W + min(W - 1, max(0, X + i))] * ((i ? x : 1 - x) * (j ? y : 1 - y)); return c; };
  auto &cams = P["kamera"]; for (int c = 0; c * 7 + 6 < (int)cams.size(); c++) { float *k = &cams[c * 7]; V o{k[0], k[1], k[2]}, f = norm(V{k[3], k[4], k[5]} - o), r = norm(cross(f, {0, 1, 0})), u = cross(r, f); float th = tanf(k[6] * 3.14159f / 360); vector<uint8_t> im(w * h * 3);
    par(h, [&](int y) { for (int x = 0; x < w; x++) { V s; const int Q = 2; for (int q = 0; q < Q * Q; q++) { float X = (x + (q % Q + .5f) / Q) / w * 2 - 1, Y = 1 - (y + (q / Q + .5f) / Q) / h * 2; V d = norm(f + r * (X * th * w / h) + u * (Y * th)); Hit hh; V cc; if (!trace<false>(o, d, 500, hh)) cc = {3, 3.2f, 3.4f}; else { auto &t = tris[hh.id]; float b = 1 - hh.u - hh.v; V L = bil(vl[t.a * 2] * b + vl[t.b * 2] * hh.u + vl[t.c * 2] * hh.v, vl[t.a * 2 + 1] * b + vl[t.b * 2 + 1] * hh.u + vl[t.c * 2 + 1] * hh.v); cc = L * (gray ? V{.5f, .5f, .5f} : albedo(t, hh.u, hh.v)) + (gray ? V{} : mats[t.mat].emis); if (dot(t.n, d) > 0 && !mats[t.mat].dbl) cc = {1, 0, 1}; } cc = aces(cc, ex); auto g = [](float v) { v = min(1.f, max(0.f, v)); return v < .0031308f ? v * 12.92f : 1.055f * powf(v, 1 / 2.4f) - .055f; }; s += V{g(cc.x), g(cc.y), g(cc.z)}; }
        for (int q = 0; q < 3; q++) im[(y * w + x) * 3 + q] = ax(s, q) * 255 / (Q * Q) + .5f; } });
    ofstream p(out + to_string(c) + ".ppm", ios::binary); p << "P6 " << w << " " << h << " 255\n"; p.write((char *)im.data(), im.size()); }
}
int main(int c, char **v) {
  if (c < 5) return 1; load(v[2]); build(); lights();
  if (!strcmp(v[1], "bake")) bake(v[3], v[4]); else vis(v[3], v[4], atoi(v[5]), atoi(v[6]), atoi(v[7]));
}
