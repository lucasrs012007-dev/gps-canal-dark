// Cinema da demo "O nucleo do guardiao": renderer, luzes por clima e pos-processamento (bloom, foco, vinheta) + motion blur por subquadros.
// Deterministico: sem Math.random/Date.now. Quem desenha a cena chama quadro(ctx, W, H, t, atualiza, opt).
import * as THREE from 'three';

export const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
export const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 9 / 16, .1, 220);
export const sun = new THREE.DirectionalLight(0xffffff, 2.6), amb = new THREE.AmbientLight(0xffffff, .7), hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1), rim = new THREE.DirectionalLight(0xffffff, .8);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .025; scene.add(sun, sun.target, amb, hemi, rim, rim.target);
scene.fog = new THREE.Fog(0xffffff, 40, 120);

// climas: dia (sol baixo dourado em neve azulada), noite (azul roxo com lampioes), alerta (maldicao vermelha), macro (escuro, so a brasa manda)
export const CLIMA = {
  dia: { sun: [0xffe2b0, 3.0], sd: [6, 9, 7], amb: [0xe6f0ff, .62], hemi: [0xbfdcff, 0xa9b6cc, 1.0], rim: [0xbfe4ff, 1.1], fog: [0xcfe3f7, 26, 90], bloom: .35, sat: 1.08 },
  noite: { sun: [0x9fb4ff, 1.15], sd: [-6, 10, 5], amb: [0x6a78c8, .5], hemi: [0x5b6bd0, 0x2a2748, .85], rim: [0xff9a5a, 1.0], fog: [0x2b2a5e, 22, 80], bloom: .95, sat: 1.12 },
  alerta: { sun: [0xffd9c8, 2.7], sd: [5, 11, 9], amb: [0xffffff, 1.0], hemi: [0xffb0a8, 0x8a2a30, 1.15], rim: [0xbfe4ff, .8], fog: [0xd8434a, 60, 160], bloom: .3, sat: 1.05 },
  macro: { sun: [0x8fa2ff, .75], sd: [-5, 9, 6], amb: [0x5560a8, .42], hemi: [0x4a58b8, 0x3a2030, .6], rim: [0xff8a40, 1.3], fog: [0x1a1838, 14, 60], bloom: 1.25, sat: 1.12 },
};
export function clima(nome, foco = [0, 1, 0], raio = 9) {
  const c = CLIMA[nome], f = new THREE.Vector3(...foco); sun.color.set(c.sun[0]); sun.intensity = c.sun[1]; amb.color.set(c.amb[0]); amb.intensity = c.amb[1]; hemi.color.set(c.hemi[0]); hemi.groundColor.set(c.hemi[1]); hemi.intensity = c.hemi[2]; rim.color.set(c.rim[0]); rim.intensity = c.rim[1];
  scene.fog.color.set(c.fog[0]); scene.fog.near = c.fog[1]; scene.fog.far = c.fog[2]; sun.position.set(f.x + c.sd[0], f.y + c.sd[1], f.z + c.sd[2]); sun.target.position.copy(f); rim.position.set(f.x - 5, f.y + 5, f.z - 7); rim.target.position.copy(f);
  const s = sun.shadow.camera; if (s.right !== raio) { s.left = -raio; s.right = raio; s.top = raio; s.bottom = -raio; s.near = .5; s.far = 45; s.updateProjectionMatrix(); } return c;
}

// ---------- pos ----------
const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); tri.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
const qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), qm = new THREE.Mesh(tri), qs = new THREE.Scene(); qm.frustumCulled = false; qs.add(qm);
const VS = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', mat = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 v; ' + fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
const claro = mat('uniform sampler2D a; uniform vec2 px; void main(){ vec3 c = vec3(0.); for(int i=0;i<4;i++){ vec2 o = vec2(i%2==0?-1.:1., i<2?-1.:1.); c += min(texture2D(a, v+o*px).rgb, vec3(6.)); } c *= .25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(.95, 1.6, l), 1.); }', { a: { value: null }, px: { value: new THREE.Vector2() } });
const borra = mat('uniform sampler2D a; uniform vec2 d; void main(){ vec3 c = texture2D(a, v).rgb * .227; c += (texture2D(a, v+d*1.385).rgb + texture2D(a, v-d*1.385).rgb) * .316; c += (texture2D(a, v+d*3.231).rgb + texture2D(a, v-d*3.231).rgb) * .0703; gl_FragColor = vec4(c, 1.); }', { a: { value: null }, d: { value: new THREE.Vector2() } });
const junta = mat(`uniform sampler2D a, z, b1, b2; uniform float bk, foco, ap, asp, vig, sat, nr, fr; 
  float dist(vec2 p){ float d = texture2D(z, p).x; return nr*fr/(fr - d*(fr-nr)); }
  float coc(float d){ return clamp(abs(d - foco)/d * ap, 0., .011); }
  void main(){ vec3 c = texture2D(a, v).rgb; if (ap > 0.) { float d0 = dist(v), r = coc(d0); if (r > .0009) { vec3 s = c; float w = 1.; for (int i=1;i<20;i++){ float f = float(i), an = f*2.39996, q = sqrt(f/19.)*r; vec2 p = v + vec2(cos(an), sin(an)*asp)*q; float d = dist(p), k = d > d0 - .25 ? 1. : smoothstep(q*.6, q, coc(d)); s += min(texture2D(a, p).rgb, vec3(3.)) * k; w += k; } c = s/w; } }
  c += (texture2D(b1, v).rgb*.6 + texture2D(b2, v).rgb*.8) * bk; float l = dot(c, vec3(.2126,.7152,.0722)); c = max(vec3(0.), mix(vec3(l), c, sat)); c = mix(c, 1. - exp(-(c-.72)/.28)*.28, step(.72, c)); 
  vec2 q = v - .5; c *= 1. - vig*smoothstep(.32, .78, length(q*vec2(.85, 1.))); c = mix(c*12.92, 1.055*pow(max(c, 1e-5), vec3(1./2.4)) - .055, step(.0031308, c)); gl_FragColor = vec4(c, 1.); }`,
  { a: { value: null }, z: { value: null }, b1: { value: null }, b2: { value: null }, bk: { value: .4 }, foco: { value: 8 }, ap: { value: 0 }, asp: { value: 9 / 16 }, vig: { value: .3 }, sat: { value: 1.05 }, nr: { value: .1 }, fr: { value: 220 } });
let R = null; const rt = (w, h, o) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, ...o });
export function tamanho(w, h) { renderer.setSize(w, h, false); cam.aspect = w / h; const g = rt(w, h, { samples: 4 }); g.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); const q = [Math.ceil(w / 4), Math.ceil(h / 4)], o = q.map((x) => Math.ceil(x / 3)); R = { w, h, g, a1: rt(...q), b1: rt(...q), a2: rt(...o), b2: rt(...o) }; }
const passe = (m, alvo) => { qm.material = m; renderer.setRenderTarget(alvo); renderer.render(qs, qc); };
function pos(o) {
  claro.uniforms.a.value = R.g.texture; claro.uniforms.px.value.set(1 / R.w, 1 / R.h); passe(claro, R.a1); const bl = (src, dst, w, h, x, y) => { borra.uniforms.a.value = src.texture; borra.uniforms.d.value.set(x / w, y / h); passe(borra, dst); };
  const [w, h, W2, H2] = [R.a1.width, R.a1.height, R.a2.width, R.a2.height]; bl(R.a1, R.b1, w, h, 1, 0); bl(R.b1, R.a1, w, h, 0, 1); bl(R.a1, R.a2, w, h, 1.5, 0); bl(R.a2, R.b2, W2, H2, 1, 0); bl(R.b2, R.a2, W2, H2, 0, 1); bl(R.a2, R.b2, W2, H2, 2.2, 0); bl(R.b2, R.a2, W2, H2, 0, 2.2);
  const u = junta.uniforms; u.a.value = R.g.texture; u.z.value = R.g.depthTexture; u.b1.value = R.a1.texture; u.b2.value = R.a2.texture; u.bk.value = o.bloom ?? .4; u.foco.value = o.foco ?? 8; u.ap.value = o.ap ?? 0; u.sat.value = o.sat ?? 1.05; u.vig.value = o.vig ?? .3; u.nr.value = cam.near; u.fr.value = cam.far; passe(junta, null);
}
// atualiza(t) posiciona tudo e devolve { bloom, foco (distancia em u), ap (abertura; 0 = tudo nitido; .01 leve; .03 macro), sat, vig, mb (subquadros), obt (obturador em quadros) }
export function quadro(cx, W, H, t, atualiza, { fps = 60, pos: usa = true } = {}) {
  const o = atualiza(t) ?? {}, n = usa ? o.mb ?? 1 : 1; for (let i = 0; i < n; i++) { const q = n > 1 ? atualiza(t + ((i + .5) / n - .5) * (o.obt ?? .9) / fps) ?? o : o; if (usa) { renderer.setRenderTarget(R.g); renderer.render(scene, cam); pos(q); } else { renderer.setRenderTarget(null); renderer.render(scene, cam); } cx.globalAlpha = 1 / (i + 1); cx.drawImage(renderer.domElement, 0, 0, W, H); }
  cx.globalAlpha = 1; if (n > 1) atualiza(t); return o;
}
