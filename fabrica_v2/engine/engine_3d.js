/**
 * engine_3d.js - Motor Three.js nativo REA (Lote 01) acoplado em fabrica_v2/engine/player.html.
 *
 * Recursos acoplados nativamente:
 * - Assets CC0 opcionais via fabrica_v2/threejs_helpers_cc0.js (HDRI, PBR chao/paredes, GLB props)
 *   com fallback limpo offline (RoomEnvironment + materiais padrao, zero console.error).
 * - Regra Frame 0 poster imediato (zero fade-in preto no quadro 0).
 * - Pos-processamento GLSL: DoF 12-tap Vogel, chicote direcional, zoom radial, fusao,
 *   modo shader termico (ironbow + isotermas) e modo shader raio-X (bordas + varredura ciano).
 * - Camada #overlay via rea_overlay.js: legenda Lote 01 (1..3 palavras, 66%..78%, #F4B732),
 *   mini-diagrama cientifico 2D (12%..56%), impact frame (2..4 quadros) e speedlines.
 * - Suporte opcional a `scene_module` customizado por episodio (`episodio.json`), mantendo
 *   cena 3D deterministica padrao caso o episodio seja apenas declarativo.
 *
 * Determinismo absoluto: nenhuma chamada a Math.random(), Date.now() ou performance.now().
 */

import * as THREE from 'three';
import { RoomEnvironment } from './vendor3d/RoomEnvironment.js';
import { RGBELoader } from './vendor3d/RGBELoader.js';
import { GLTFLoader } from './vendor3d/GLTFLoader.js';
import {
  loadHDRIEnvironment,
  loadPBRMaterial,
  loadNormalizedGLB,
  preloadEpisodeCC0Assets,
} from '../threejs_helpers_cc0.js';
import {
  clamp,
  buildReaCaptionBlocks,
  resolveActiveCues,
  renderReaOverlay,
} from './rea_overlay.js';

function createSkyDomeTexture() {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 512;
  const ctx = cv.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.0, '#1C6CD6');
  g.addColorStop(0.45, '#59A8F5');
  g.addColorStop(0.72, '#B6E0FF');
  g.addColorStop(0.84, '#F5E8CE');
  g.addColorStop(1.0, '#8A9BB0');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Nuvens estilizadas deterministicas
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  const clouds = [
    [95, 165, 58, 22], [135, 160, 42, 18], [360, 140, 74, 24],
    [405, 146, 48, 19], [235, 210, 62, 20], [45, 225, 44, 16],
  ];
  for (let i = 0; i < clouds.length; i++) {
    const [cx, cy, rx, ry] = clouds[i];
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(cv);
  if ('colorSpace' in tex && THREE.SRGBColorSpace !== undefined) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  return tex;
}

/**
 * Personagem palito 2D-em-3D deterministico (molde Zeca/ref01): cabeca branca #FCF9F5,
 * contorno #060501, tronco com inclinacao (bodyLean), poses assimetricas e expressoes vivas.
 */
class DefaultStickActor {
  constructor(accentColor = '#E63946') {
    this.accentColor = accentColor;
    this.canvas = document.createElement('canvas');
    this.canvas.width = 512;
    this.canvas.height = 768;
    this.ctx = this.canvas.getContext('2d');
    this.texture = new THREE.CanvasTexture(this.canvas);
    if ('colorSpace' in this.texture && THREE.SRGBColorSpace !== undefined) {
      this.texture.colorSpace = THREE.SRGBColorSpace;
    }
    const geo = new THREE.PlaneGeometry(1.75, 2.62);
    geo.translate(0, 1.31, 0);
    const mat = new THREE.MeshBasicMaterial({
      map: this.texture,
      transparent: true,
      alphaTest: 0.42,
      side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: this.texture,
      alphaTest: 0.42,
    });
    this.lastKey = '';
    this.drawPose(0);
  }

  drawPose(t) {
    const step = Math.floor(t * 15);
    const expr = Math.floor(t / 0.45) % 4;
    const key = `${step}_${expr}`;
    if (key === this.lastKey) return;
    this.lastKey = key;

    const ctx = this.ctx;
    const W = 512;
    const H = 768;
    ctx.clearRect(0, 0, W, H);

    const lean = Math.sin(t * 3.4) * 18;
    const bob = Math.abs(Math.sin(t * 5.2)) * 12;
    const armL = Math.sin(t * 4.4) * 0.55 - 0.35;
    const armR = Math.cos(t * 4.8) * 0.65 + 0.55;
    const legSwing = Math.sin(t * 5.2) * 26;

    const hipX = W * 0.5 + lean * 0.35;
    const hipY = 500 - bob;
    const shX = W * 0.5 + lean;
    const shY = 305 - bob;
    const headX = shX + lean * 0.3;
    const headY = 185 - bob;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Pernas com passo assimetrico
    ctx.strokeStyle = '#060501';
    ctx.lineWidth = 24;
    ctx.beginPath();
    ctx.moveTo(hipX - 18, hipY);
    ctx.lineTo(hipX - 42 - legSwing, 610);
    ctx.lineTo(hipX - 54 - legSwing * 1.1, 725);
    ctx.moveTo(hipX + 18, hipY);
    ctx.lineTo(hipX + 46 + legSwing, 610);
    ctx.lineTo(hipX + 58 + legSwing * 1.1, 725);
    ctx.stroke();

    // Bracos assimetricos
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(shX - 24, shY + 18);
    ctx.lineTo(shX - 105 + Math.cos(armL) * 26, shY + 92 + Math.sin(armL) * 44);
    ctx.moveTo(shX + 24, shY + 18);
    ctx.lineTo(shX + 115 + Math.cos(armR) * 32, shY - 12 - Math.sin(armR) * 58);
    ctx.stroke();

    // Tronco estilizado (jaqueta com contorno grosso)
    ctx.fillStyle = this.accentColor;
    ctx.strokeStyle = '#060501';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(shX - 56, shY);
    ctx.lineTo(shX + 56, shY);
    ctx.lineTo(hipX + 44, hipY + 14);
    ctx.lineTo(hipX - 44, hipY + 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cabeca branca #FCF9F5 com contorno #060501
    ctx.fillStyle = '#FCF9F5';
    ctx.strokeStyle = '#060501';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(headX, headY, 82, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Topete expressivo do Zeca
    ctx.fillStyle = '#060501';
    ctx.beginPath();
    ctx.moveTo(headX - 36, headY - 76);
    ctx.quadraticCurveTo(headX - 4, headY - 126, headX + 34, headY - 82);
    ctx.quadraticCurveTo(headX + 58, headY - 114, headX + 66, headY - 62);
    ctx.lineTo(headX - 36, headY - 66);
    ctx.closePath();
    ctx.fill();

    // Olhos e boca variando a cada 0.45s
    const eyeY = headY - 6;
    ctx.fillStyle = '#060501';
    const eyeR = expr === 2 ? 12 : 9;
    ctx.beginPath();
    ctx.arc(headX - 24, eyeY, eyeR, 0, Math.PI * 2);
    ctx.arc(headX + 26, eyeY, eyeR, 0, Math.PI * 2);
    ctx.fill();

    // Sobrancelhas expressivas
    ctx.strokeStyle = '#060501';
    ctx.lineWidth = 8;
    ctx.beginPath();
    if (expr === 1) {
      ctx.moveTo(headX - 40, eyeY - 26);
      ctx.lineTo(headX - 10, eyeY - 16);
      ctx.moveTo(headX + 10, eyeY - 16);
      ctx.lineTo(headX + 42, eyeY - 26);
    } else {
      ctx.moveTo(headX - 40, eyeY - 22);
      ctx.lineTo(headX - 10, eyeY - 26);
      ctx.moveTo(headX + 10, eyeY - 26);
      ctx.lineTo(headX + 42, eyeY - 22);
    }
    ctx.stroke();

    // Boca expressiva
    ctx.lineWidth = 9;
    ctx.beginPath();
    if (expr === 2) {
      ctx.fillStyle = '#060501';
      ctx.ellipse(headX + 2, headY + 34, 18, 22, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (expr === 3) {
      ctx.arc(headX + 2, headY + 24, 24, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    } else {
      ctx.moveTo(headX - 20, headY + 32);
      ctx.quadraticCurveTo(headX + 4, headY + 46, headX + 26, headY + 28);
      ctx.stroke();
    }

    this.texture.needsUpdate = true;
  }

  faceCamera(camera) {
    this.mesh.lookAt(camera.position.x, this.mesh.position.y + 1.2, camera.position.z);
  }
}

function buildPostProcessing(W, H, camera) {
  const rtMain = new THREE.WebGLRenderTarget(W, H, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
  });
  rtMain.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType);

  const rtPrev = new THREE.WebGLRenderTarget(W, H, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
  });

  const postScene = new THREE.Scene();
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const uniforms = {
    tColor: { value: rtMain.texture },
    tDepth: { value: rtMain.depthTexture },
    tPrev: { value: rtPrev.texture },
    uRes: { value: new THREE.Vector2(W, H) },
    uNear: { value: camera.near },
    uFar: { value: camera.far },
    uFocusDist: { value: 6.5 },
    uFocusBand: { value: 1.8 },
    uFocusFalloff: { value: 4.5 },
    uDofStrength: { value: 0.0 },
    uBlurDir: { value: new THREE.Vector2(0, 0) },
    uBlurAmt: { value: 0.0 },
    uRadialBlur: { value: 0.0 },
    uDissolve: { value: 0.0 },
    uVignette: { value: 0.07 },
    uThermal: { value: 0.0 },
    uXray: { value: 0.0 },
    uTime: { value: 0.0 },
  };

  const postMat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec2 vUv;
      uniform sampler2D tColor;
      uniform sampler2D tDepth;
      uniform sampler2D tPrev;
      uniform vec2 uRes;
      uniform float uNear;
      uniform float uFar;
      uniform float uFocusDist;
      uniform float uFocusBand;
      uniform float uFocusFalloff;
      uniform float uDofStrength;
      uniform vec2 uBlurDir;
      uniform float uBlurAmt;
      uniform float uRadialBlur;
      uniform float uDissolve;
      uniform float uVignette;
      uniform float uThermal;
      uniform float uXray;
      uniform float uTime;

      float linearDepth(float d) {
        float z = d * 2.0 - 1.0;
        return (2.0 * uNear * uFar) / max(0.0001, (uFar + uNear - z * (uFar - uNear)));
      }

      vec3 ironbowPalette(float x) {
        float v = clamp(x, 0.0, 1.0);
        vec3 c0 = vec3(0.031, 0.047, 0.180);
        vec3 c1 = vec3(0.357, 0.071, 0.490);
        vec3 c2 = vec3(0.851, 0.169, 0.227);
        vec3 c3 = vec3(0.957, 0.718, 0.196);
        vec3 c4 = vec3(1.000, 0.992, 0.910);
        if (v < 0.25) return mix(c0, c1, v / 0.25);
        if (v < 0.52) return mix(c1, c2, (v - 0.25) / 0.27);
        if (v < 0.80) return mix(c2, c3, (v - 0.52) / 0.28);
        return mix(c3, c4, (v - 0.80) / 0.20);
      }

      vec3 sampleDof(vec2 uv) {
        vec3 base = texture2D(tColor, uv).rgb;
        if (uDofStrength < 0.001) return base;
        float depth = linearDepth(texture2D(tDepth, uv).r);
        float coc = clamp((abs(depth - uFocusDist) - uFocusBand) / max(0.01, uFocusFalloff), 0.0, 1.0);
        if (coc < 0.02) return base;
        vec2 px = (1.0 / uRes) * coc * uDofStrength * 14.0;
        vec3 acc = base;
        float wSum = 1.0;
        const int TAPS = 12;
        for (int i = 0; i < TAPS; i++) {
          float fi = float(i) + 0.5;
          float r = sqrt(fi / float(TAPS));
          float a = fi * 2.39996323;
          vec2 off = vec2(cos(a), sin(a)) * r * px;
          vec2 suv = clamp(uv + off, 0.001, 0.999);
          float sd = linearDepth(texture2D(tDepth, suv).r);
          float scoc = clamp((abs(sd - uFocusDist) - uFocusBand) / max(0.01, uFocusFalloff), 0.0, 1.0);
          float w = 0.25 + 0.75 * scoc;
          acc += texture2D(tColor, suv).rgb * w;
          wSum += w;
        }
        return acc / wSum;
      }

      void main() {
        vec3 col = sampleDof(vUv);

        if (uDissolve > 0.001) {
          vec3 prev = texture2D(tPrev, vUv).rgb;
          col = mix(prev, col, uDissolve);
        }

        if (uBlurAmt > 0.001) {
          vec3 acc = vec3(0.0);
          const int BTAPS = 13;
          for (int i = 0; i < BTAPS; i++) {
            float k = (float(i) / float(BTAPS - 1)) - 0.5;
            vec2 suv = clamp(vUv + uBlurDir * k * uBlurAmt, 0.001, 0.999);
            acc += texture2D(tColor, suv).rgb;
          }
          col = acc / float(BTAPS);
        }

        if (uRadialBlur > 0.001) {
          vec2 dir = vUv - vec2(0.5, 0.42);
          vec3 acc = vec3(0.0);
          const int RTAPS = 9;
          for (int i = 0; i < RTAPS; i++) {
            float k = float(i) / float(RTAPS - 1);
            vec2 suv = clamp(vUv - dir * k * uRadialBlur, 0.001, 0.999);
            acc += texture2D(tColor, suv).rgb;
          }
          col = acc / float(RTAPS);
        }

        float luma = dot(col, vec3(0.299, 0.587, 0.114));
        col = mix(vec3(luma), col, 1.05);

        if (uThermal > 0.005) {
          float linD = linearDepth(texture2D(tDepth, vUv).r);
          float prox = 1.0 - clamp((linD - 2.0) / 30.0, 0.0, 1.0);
          float heat = clamp(luma * 0.62 + prox * 0.48, 0.0, 1.0);
          vec3 therm = ironbowPalette(heat);
          float iso = smoothstep(0.94, 1.0, abs(sin(heat * 28.0)));
          therm += vec3(0.14, 0.12, 0.06) * iso;
          col = mix(col, therm, clamp(uThermal, 0.0, 1.0));
        }

        if (uXray > 0.005) {
          vec2 texel = 1.5 / uRes;
          float dC = linearDepth(texture2D(tDepth, vUv).r);
          float dL = linearDepth(texture2D(tDepth, clamp(vUv - vec2(texel.x, 0.0), 0.001, 0.999)).r);
          float dR = linearDepth(texture2D(tDepth, clamp(vUv + vec2(texel.x, 0.0), 0.001, 0.999)).r);
          float dU = linearDepth(texture2D(tDepth, clamp(vUv + vec2(0.0, texel.y), 0.001, 0.999)).r);
          float dD = linearDepth(texture2D(tDepth, clamp(vUv - vec2(0.0, texel.y), 0.001, 0.999)).r);
          float edge = clamp((abs(dR - dL) + abs(dU - dD)) * 0.55, 0.0, 1.0);
          float invLuma = clamp(1.0 - luma * 0.72, 0.0, 1.0);
          float scan = 0.92 + 0.08 * sin(vUv.y * 360.0 + uTime * 12.0);
          vec3 xrayCol = mix(vec3(0.015, 0.075, 0.14), vec3(0.12, 0.68, 0.88), invLuma * 0.7);
          xrayCol += vec3(0.75, 0.96, 1.0) * edge * 1.15;
          xrayCol *= scan;
          col = mix(col, xrayCol, clamp(uXray, 0.0, 1.0));
        }

        vec2 vc = (vUv - 0.5) * vec2(1.0, 1.12);
        float vig = 1.0 - smoothstep(0.52, 0.96, length(vc)) * uVignette;
        col *= vig;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    depthTest: false,
    depthWrite: false,
  });

  postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat));
  return { rtMain, rtPrev, postScene, postCam, uniforms };
}

function buildDefaultScene(scene, cc0Bundle, config) {
  // Ceu diurno brilhante garantido ja no Frame 0 (zero tela preta)
  const skyGeo = new THREE.SphereGeometry(120, 24, 16);
  const skyMat = new THREE.MeshBasicMaterial({ map: createSkyDomeTexture(), side: THREE.BackSide });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  scene.add(sky);

  const hemi = new THREE.HemisphereLight(0xd9ecff, 0x5c5548, 0.85);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff5de, 2.3);
  sun.position.set(10, 18, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 55;
  sun.shadow.camera.left = -14;
  sun.shadow.camera.right = 14;
  sun.shadow.camera.top = 14;
  sun.shadow.camera.bottom = -14;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  // Seleciona materiais PBR CC0 se carregados, ou fallback limpo
  const pbrMap = (cc0Bundle && cc0Bundle.pbr) || {};
  const pbrIds = Object.keys(pbrMap);
  const cc0Cfg = (config && config.cc0) || {};
  const pbrSlots = cc0Cfg.pbr_slots || {};

  const groundMat =
    (pbrSlots.ground && pbrMap[pbrSlots.ground]) ||
    pbrMap.asfalto_rua ||
    (pbrIds[0] && pbrMap[pbrIds[0]]) ||
    new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.88, metalness: 0.06 });

  const wallMat =
    (pbrSlots.wall && pbrMap[pbrSlots.wall]) ||
    pbrMap.tijolo_fachada ||
    pbrMap.reboco_parede ||
    (pbrIds[1] && pbrMap[pbrIds[1]]) ||
    new THREE.MeshStandardMaterial({ color: 0xc97b54, roughness: 0.82, metalness: 0.04 });

  // Rua / chao
  const road = new THREE.Mesh(new THREE.PlaneGeometry(44, 44), groundMat);
  road.rotation.x = -Math.PI / 2;
  road.receiveShadow = true;
  scene.add(road);

  // Calcada elevada
  const sidewalk = new THREE.Mesh(
    new THREE.BoxGeometry(22, 0.22, 5.4),
    new THREE.MeshStandardMaterial({ color: 0xb9b4a8, roughness: 0.9, metalness: 0.02 })
  );
  sidewalk.position.set(0, 0.11, -4.2);
  sidewalk.receiveShadow = true;
  scene.add(sidewalk);

  // Fachada urbana do predio do Zeca
  const building = new THREE.Mesh(new THREE.BoxGeometry(10.5, 13.0, 5.2), wallMat);
  building.position.set(-1.6, 6.5, -8.2);
  building.castShadow = true;
  building.receiveShadow = true;
  scene.add(building);

  // Janelas luminosas com moldura limpa
  const winMat = new THREE.MeshStandardMaterial({ color: 0x26486b, roughness: 0.25, metalness: 0.35 });
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.8, 0.15), winMat);
      win.position.set(-4.6 + col * 3.0, 3.0 + row * 3.2, -5.56);
      scene.add(win);
    }
  }

  // Heroi 2D-em-3D animado
  const hero = new DefaultStickActor('#E63946');
  hero.mesh.position.set(-0.35, 0.02, 0.6);
  scene.add(hero.mesh);

  // Objeto heroi 3D (esfera/anel metalico de alta legibilidade, zero caixa translucida)
  const propGroup = new THREE.Group();
  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 28, 20),
    new THREE.MeshStandardMaterial({ color: 0xf4b732, roughness: 0.26, metalness: 0.85 })
  );
  sphere.castShadow = true;
  sphere.receiveShadow = true;
  propGroup.add(sphere);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.08, 14, 36),
    new THREE.MeshStandardMaterial({ color: 0x1e2838, roughness: 0.35, metalness: 0.78 })
  );
  ring.castShadow = true;
  propGroup.add(ring);
  propGroup.position.set(1.25, 1.55, 0.4);
  scene.add(propGroup);

  // Props GLB CC0 carregados (posicionados no chao y = 0 sem colisao)
  const glbMap = (cc0Bundle && cc0Bundle.glb) || {};
  const glbIds = Object.keys(glbMap);
  glbIds.forEach((id, idx) => {
    const obj = glbMap[id];
    if (!obj || (obj.userData && obj.userData.cc0Fallback)) return;
    obj.position.set(2.4 + idx * 1.6, 0.0, -1.8);
    scene.add(obj);
  });

  const planos = Array.isArray(config && config.planos) && config.planos.length > 0
    ? config.planos
    : [
        {
          t0: 0.0,
          t1: 1.5,
          pos: [0.3, 2.2, 6.4],
          look: [0.1, 1.5, 0.2],
          fov: 48,
        },
        {
          t0: 1.5,
          t1: 999.0,
          pos: [-1.4, 2.0, 5.2],
          look: [0.3, 1.55, 0.4],
          fov: 44,
        },
      ];

  return {
    actors: [hero],
    update(f, t) {
      hero.drawPose(t);
      hero.mesh.position.x = -0.35 + Math.sin(t * 1.6) * 0.22;
      propGroup.position.y = 1.55 + Math.sin(t * 4.2) * 0.26;
      propGroup.rotation.y = t * 2.2;
      propGroup.rotation.x = Math.sin(t * 1.8) * 0.35;
    },
    getCamera(f, t) {
      let cur = planos[0];
      for (let i = 0; i < planos.length; i++) {
        if (t >= Number(planos[i].t0 || 0) && t < Number(planos[i].t1 || 9999)) {
          cur = planos[i];
          break;
        }
      }
      const p = cur.pos || [0.3, 2.2, 6.4];
      const l = cur.look || [0.1, 1.5, 0.2];
      const swayX = Math.sin(t * 1.4) * 0.14;
      const swayY = Math.cos(t * 1.1) * 0.06;
      return {
        fov: Number(cur.fov || 48),
        pos: new THREE.Vector3(p[0] + swayX, p[1] + swayY, p[2]),
        look: new THREE.Vector3(l[0], l[1], l[2]),
        dof: Number(cur.dof || 0),
        focusDist: Number(cur.focusDist || 6.0),
        blurAmt: Number(cur.blurAmt || 0),
        blurDir: cur.blurDir || [1, 0],
        radialBlur: Number(cur.radialBlur || 0),
        dissolve: Number(cur.dissolve || 0),
        speedlines: Number(cur.speedlines || 0),
      };
    },
  };
}

/**
 * Inicializa o motor 3D REA no DOM de fabrica_v2/engine/player.html.
 */
export async function bootEngine3D({ epBase, width, height, timestampsData }) {
  const W = Number(width || 1080);
  const H = Number(height || 1920);
  const errors = [];
  window.__errors = errors;

  const stage = document.getElementById('stage3d');
  const legacyCanvas = document.getElementById('c');
  if (legacyCanvas) legacyCanvas.style.display = 'none';
  stage.style.display = 'block';
  stage.style.width = `${W}px`;
  stage.style.height = `${H}px`;

  const webglCanvas = document.getElementById('webgl');
  webglCanvas.width = W;
  webglCanvas.height = H;
  webglCanvas.style.width = `${W}px`;
  webglCanvas.style.height = `${H}px`;

  const overlayCanvas = document.getElementById('overlay');
  overlayCanvas.width = W;
  overlayCanvas.height = H;
  overlayCanvas.style.width = `${W}px`;
  overlayCanvas.style.height = `${H}px`;
  const octx = overlayCanvas.getContext('2d');

  // Carrega timestamps.json se ainda nao foi carregado pelo bootstrap
  let tsData = timestampsData || null;
  if (!tsData) {
    const rTs = await fetch(`${epBase}/timestamps.json`, { cache: 'no-store' });
    if (!rTs.ok) throw new Error(`HTTP ${rTs.status} ao carregar ${epBase}/timestamps.json`);
    tsData = await rTs.json();
  }

  // Carrega episodio.json quando indicado em timestamps ou quando mode=3d espera config
  let epConfig = {};
  const hasEpisodioJson = tsData.episodio_config !== false;
  if (hasEpisodioJson) {
    const cfgName = typeof tsData.episodio_config === 'string' ? tsData.episodio_config : 'episodio.json';
    try {
      const rCfg = await fetch(`${epBase}/${cfgName}`, { cache: 'no-store' });
      if (rCfg.ok) {
        epConfig = await rCfg.json();
      }
    } catch (_) {
      epConfig = {};
    }
  }

  if (epConfig.titulo || tsData.titulo) {
    document.title = epConfig.titulo || tsData.titulo;
  }

  // Garante fontes Poppins carregadas
  await Promise.all([
    document.fonts.load('700 72px Poppins', 'Você ÁÉÍÓÚÃÕÇ 0123456789'),
    document.fonts.load('800 72px Poppins', 'Você ÁÉÍÓÚÃÕÇ 0123456789'),
  ]);
  await document.fonts.ready;
  const fontsLoaded = document.fonts.check('800 72px Poppins');

  const FPS = Number(epConfig.fps || tsData.fps || 30);
  const durFromTs = Number(tsData.duracao_s || tsData.duracao || 0);
  const totalFrames = Number(
    epConfig.total_frames ||
      tsData.total_frames ||
      tsData.total_quadros ||
      Math.max(1, Math.round((Number(epConfig.duracao_s || durFromTs || 3.0)) * FPS))
  );
  const DUR = Number((totalFrames / FPS).toFixed(4));

  // Renderer Three.js deterministico (compativel SwiftShader headless)
  const renderer = new THREE.WebGLRenderer({
    canvas: webglCanvas,
    antialias: false,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = Number(epConfig.exposure || 1.06);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(Number(epConfig.fov || 48), W / H, 0.2, 240);

  // Carregamento opcional de assets CC0 com fallback limpo offline (zero console.error)
  let cc0Bundle = {
    ok: false,
    fallback: true,
    manifest: null,
    hdri: {},
    pbr: {},
    glb: {},
    errors: [],
    summary: { hdriLoaded: 0, pbrLoaded: 0, glbLoaded: 0, fallbacks: 0 },
  };

  const cc0Cfg = epConfig.cc0 || tsData.cc0 || null;
  if (cc0Cfg && cc0Cfg.manifest) {
    const manifestUrl = /^(https?:|\/)/.test(cc0Cfg.manifest)
      ? cc0Cfg.manifest
      : `${epBase}/${cc0Cfg.manifest.replace(/^\.\//, '')}`;
    cc0Bundle = await preloadEpisodeCC0Assets(manifestUrl, {
      THREE,
      renderer,
      scene,
      RGBELoader,
      GLTFLoader,
      RoomEnvironment,
      baseUrl: `${epBase}/`,
      offline: Boolean(cc0Cfg.offline),
      silent: true,
      pbrOptions: { repeat: cc0Cfg.pbr_repeat || [4, 4] },
      pbrOptionsById: cc0Cfg.pbr_options_by_id || {},
      glbOptionsById: cc0Cfg.glb_options_by_id || {},
    });
  }

  // Garante ambiente IBL se nenhum HDRI foi aplicado pelo manifesto CC0
  if (!scene.environment) {
    await loadHDRIEnvironment(renderer, scene, '', {
      THREE,
      RoomEnvironment,
      offline: true,
      silent: true,
      fallbackEnvIntensity: 0.52,
    });
  }

  const post = buildPostProcessing(W, H, camera);

  // Carrega scene_module customizado se declarado em episodio.json; senao usa cena 3D padrao
  let sceneController = null;
  if (epConfig.scene_module) {
    const modPath = /^(https?:|\/)/.test(epConfig.scene_module)
      ? epConfig.scene_module
      : `${epBase}/${epConfig.scene_module.replace(/^\.\//, '')}`;
    const mod = await import(modPath);
    if (typeof mod.buildScene !== 'function') {
      throw new Error(`scene_module ${modPath} nao exporta buildScene(ctx)`);
    }
    sceneController = await mod.buildScene({
      THREE,
      scene,
      camera,
      renderer,
      cc0: cc0Bundle,
      config: epConfig,
      timestamps: tsData,
      helpers: { loadHDRIEnvironment, loadPBRMaterial, loadNormalizedGLB, preloadEpisodeCC0Assets },
      width: W,
      height: H,
      fps: FPS,
      totalFrames,
    });
  } else {
    sceneController = buildDefaultScene(scene, cc0Bundle, epConfig);
  }

  const destaques = []
    .concat(Array.isArray(epConfig.destaques) ? epConfig.destaques : [])
    .concat(Array.isArray(tsData.destaques) ? tsData.destaques : []);
  const blocks = buildReaCaptionBlocks(tsData, { fps: FPS, destaques });
  const cues = []
    .concat(Array.isArray(epConfig.cues) ? epConfig.cues : [])
    .concat(Array.isArray(tsData.cues_rea) ? tsData.cues_rea : [])
    .concat(Array.isArray(tsData.cues) ? tsData.cues : []);

  const compCanvas = document.createElement('canvas');
  compCanvas.width = W;
  compCanvas.height = H;
  const compCtx = compCanvas.getContext('2d');

  let lastFrameInfo = null;

  function renderFrame(frameIdx) {
    const f = clamp(Math.floor(Number(frameIdx || 0)), 0, Math.max(0, totalFrames - 1));
    const t = f / FPS;

    if (sceneController && typeof sceneController.update === 'function') {
      sceneController.update(f, t, { totalFrames, fps: FPS });
    }

    const shot = (sceneController && typeof sceneController.getCamera === 'function')
      ? sceneController.getCamera(f, t, { totalFrames, fps: FPS })
      : { fov: 48, pos: new THREE.Vector3(0, 2, 6), look: new THREE.Vector3(0, 1.5, 0) };

    const activeCues = resolveActiveCues(cues, f, FPS);

    if (shot.dissolve > 0.001 && shot.prevCam) {
      camera.fov = shot.prevCam.fov;
      camera.position.copy(shot.prevCam.pos);
      camera.lookAt(shot.prevCam.look);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      if (sceneController && Array.isArray(sceneController.actors)) {
        for (let i = 0; i < sceneController.actors.length; i++) {
          if (typeof sceneController.actors[i].faceCamera === 'function') {
            sceneController.actors[i].faceCamera(camera);
          }
        }
      }
      renderer.setRenderTarget(post.rtPrev);
      renderer.render(scene, camera);
    }

    camera.fov = Number(shot.fov || 48);
    camera.position.copy(shot.pos);
    camera.lookAt(shot.look);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    if (sceneController && Array.isArray(sceneController.actors)) {
      for (let i = 0; i < sceneController.actors.length; i++) {
        if (typeof sceneController.actors[i].faceCamera === 'function') {
          sceneController.actors[i].faceCamera(camera);
        }
      }
    }

    renderer.setRenderTarget(post.rtMain);
    renderer.render(scene, camera);

    post.uniforms.uFocusDist.value = Number(shot.focusDist || 6.5);
    post.uniforms.uFocusBand.value = Number(shot.focusBand || 1.8);
    post.uniforms.uFocusFalloff.value = Number(shot.focusFalloff || 4.5);
    post.uniforms.uDofStrength.value = Number(shot.dof || 0.0);
    const bdir = shot.blurDir || [0, 0];
    post.uniforms.uBlurDir.value.set(Number(bdir[0] || 0), Number(bdir[1] || 0));
    post.uniforms.uBlurAmt.value = Number(shot.blurAmt || 0.0);
    post.uniforms.uRadialBlur.value = Number(shot.radialBlur || 0.0);
    post.uniforms.uDissolve.value = Number(shot.dissolve || 0.0);
    post.uniforms.uThermal.value = activeCues.thermalStrength;
    post.uniforms.uXray.value = activeCues.xrayStrength;
    post.uniforms.uTime.value = t;

    renderer.setRenderTarget(null);
    renderer.render(post.postScene, post.postCam);

    const overlayInfo = renderReaOverlay(octx, {
      f,
      fps: FPS,
      W,
      H,
      blocks,
      cues,
      extraSpeedlines: Number(shot.speedlines || 0),
    });

    lastFrameInfo = Object.assign({}, overlayInfo, {
      frame0Poster: true,
      mode: '3d',
      cc0Summary: cc0Bundle.summary,
    });
    return lastFrameInfo;
  }

  function captureFrame(frameIdx, quality = 0.94) {
    renderFrame(frameIdx);
    compCtx.clearRect(0, 0, W, H);
    compCtx.drawImage(webglCanvas, 0, 0);
    compCtx.drawImage(overlayCanvas, 0, 0);
    if (!quality) {
      return compCanvas.toDataURL('image/png').split(',')[1];
    }
    return compCanvas.toDataURL('image/jpeg', quality).split(',')[1];
  }

  function renderAt(t) {
    const f = clamp(Math.round(Number(t || 0) * FPS), 0, Math.max(0, totalFrames - 1));
    return renderFrame(f);
  }

  // Renderiza Frame 0 poster imediatamente (zero tela preta)
  renderFrame(0);

  window.renderFrame = renderFrame;
  window.captureFrame = captureFrame;
  window.renderAt = renderAt;
  window.getTotalFrames = () => totalFrames;
  window.getDuration = () => DUR;
  window.getFrameInfo = (f) => (f === undefined ? lastFrameInfo : renderFrame(f));
  window.__snap = (t, q) => captureFrame(Math.round(Number(t || 0) * FPS), q);
  window.__META__ = {
    mode: '3d',
    width: W,
    height: H,
    fps: FPS,
    totalFrames,
    duracao: DUR,
    fontsLoaded,
    frame0Poster: true,
    captionBlocks: blocks.length,
    cuesCount: cues.length,
    cc0Summary: cc0Bundle.summary,
  };
  window.__ready = true;
  window.__READY__ = true;

  const statusEl = document.getElementById('status');
  if (statusEl) {
    statusEl.textContent = `pronto-3d: ${totalFrames}q (${DUR.toFixed(2)}s), cues=${cues.length}`;
  }
  return window.__META__;
}
