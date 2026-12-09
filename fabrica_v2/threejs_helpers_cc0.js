/**
 * Helpers ESM puros para carregar assets 3D CC0 (HDRI, PBR e GLB/GLTF) no Three.js
 * de forma compativel com testes_threejs/star/player.html e pipelines headless (Playwright).
 *
 * Caracteristicas:
 * - Recebe THREE e loaders opcionais (RGBELoader, GLTFLoader, RoomEnvironment) via contexto
 *   ou importacao dinamica segura, sem depender de bundler.
 * - Nunca emite console.error em fallback offline (evita falha falsa no preflight Playwright).
 * - Libera memoria intermediaria (PMREMGenerator, textura equiretangular original, RoomEnvironment).
 * - Normaliza modelos GLB/GLTF por bounding box (targetSize, base apoiada em y = 0 e sombras).
 */

function warnSafe(options, message) {
  if (options && options.silent) {
    return;
  }
  if (typeof console !== 'undefined' && typeof console.warn === 'function') {
    console.warn('[cc0-helpers]', message);
  }
}

function getImportMapImports() {
  if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') {
    return null;
  }
  const merged = {};
  const scripts = document.querySelectorAll('script[type="importmap"]');
  for (const script of scripts) {
    try {
      const parsed = JSON.parse(script.textContent || '{}');
      if (parsed && typeof parsed.imports === 'object' && parsed.imports !== null) {
        Object.assign(merged, parsed.imports);
      }
    } catch (_) {
      // Ignora importmap malformado sem interromper o fluxo.
    }
  }
  return merged;
}

function hasImportMapPrefix(specifier) {
  const imports = getImportMapImports();
  if (!imports) {
    return false;
  }
  if (Object.prototype.hasOwnProperty.call(imports, specifier)) {
    return true;
  }
  for (const key of Object.keys(imports)) {
    if (key.endsWith('/') && specifier.startsWith(key)) {
      return true;
    }
  }
  return false;
}

async function safeDynamicImport(specifier, exportName) {
  if (!specifier || typeof specifier !== 'string') {
    return null;
  }
  const isUrlOrPath =
    specifier.startsWith('./') ||
    specifier.startsWith('../') ||
    specifier.startsWith('/') ||
    specifier.startsWith('http://') ||
    specifier.startsWith('https://');

  if (!isUrlOrPath && typeof document !== 'undefined' && !hasImportMapPrefix(specifier)) {
    return null;
  }

  try {
    const mod = await import(specifier);
    if (!mod) {
      return null;
    }
    if (exportName) {
      return mod[exportName] || mod.default || null;
    }
    return mod;
  } catch (_) {
    return null;
  }
}

async function resolveThreeNamespace(options = {}) {
  if (options.THREE) {
    return options.THREE;
  }
  if (typeof globalThis !== 'undefined' && globalThis.THREE) {
    return globalThis.THREE;
  }
  const mod = await safeDynamicImport('three', null);
  return mod || null;
}

async function resolveOptionalExport(directValue, explicitUrl, addonSpecifier, exportName) {
  if (directValue) {
    return directValue;
  }
  if (explicitUrl) {
    const loaded = await safeDynamicImport(explicitUrl, exportName);
    if (loaded) {
      return loaded;
    }
  }
  if (addonSpecifier) {
    const loaded = await safeDynamicImport(addonSpecifier, exportName);
    if (loaded) {
      return loaded;
    }
  }
  return null;
}

function instantiateLoader(loaderOrCtor) {
  if (!loaderOrCtor) {
    return null;
  }
  if (typeof loaderOrCtor === 'function') {
    return new loaderOrCtor();
  }
  if (typeof loaderOrCtor === 'object' && (loaderOrCtor.loadAsync || loaderOrCtor.load)) {
    return loaderOrCtor;
  }
  return null;
}

function loadWithLoader(loader, url, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    let settled = false;
    let timer = null;

    const finishOk = (value) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      resolve(value);
    };
    const finishErr = (err) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      reject(err instanceof Error ? err : new Error(String(err)));
    };

    if (timeoutMs > 0) {
      timer = setTimeout(() => {
        finishErr(new Error(`Timeout ao carregar asset (${timeoutMs} ms): ${url}`));
      }, timeoutMs);
    }

    try {
      if (typeof loader.loadAsync === 'function') {
        loader.loadAsync(url).then(finishOk, finishErr);
      } else if (typeof loader.load === 'function') {
        loader.load(url, finishOk, undefined, finishErr);
      } else {
        finishErr(new Error('Loader invalido: sem metodo load ou loadAsync.'));
      }
    } catch (err) {
      finishErr(err);
    }
  });
}

function normalizePair(value, defaultPair) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return [value, value];
  }
  if (Array.isArray(value) && value.length >= 2) {
    const x = Number(value[0]);
    const y = Number(value[1]);
    if (Number.isFinite(x) && Number.isFinite(y)) {
      return [x, y];
    }
  }
  return defaultPair;
}

function joinUrl(base, rel) {
  if (!rel) return '';
  if (/^(https?:|data:|blob:|\/)/i.test(rel)) {
    return rel;
  }
  if (!base || base === '.' || base === './') {
    return `./${rel.replace(/^\.\//, '')}`;
  }
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  return `${cleanBase}${rel.replace(/^\.\//, '')}`;
}

function stripFilename(url) {
  if (!url || typeof url !== 'string') return './';
  const clean = url.split(/[?#]/)[0];
  const idx = clean.lastIndexOf('/');
  if (idx < 0) return './';
  return clean.slice(0, idx + 1);
}

function deriveEpisodeBaseUrl(manifestUrl, explicitBaseUrl) {
  if (explicitBaseUrl) {
    return explicitBaseUrl.endsWith('/') ? explicitBaseUrl : `${explicitBaseUrl}/`;
  }
  if (typeof manifestUrl === 'string') {
    const clean = manifestUrl.split(/[?#]/)[0];
    const match = clean.match(/^(.*\/)?assets_cc0\/manifest_assets\.json$/);
    if (match) {
      return match[1] || './';
    }
    return stripFilename(clean);
  }
  return './';
}

function applyHemisphereFallback(THREE, scene, options, reason) {
  const skyColor = options.fallbackSkyColor !== undefined ? options.fallbackSkyColor : 0xdbeeff;
  const groundColor = options.fallbackGroundColor !== undefined ? options.fallbackGroundColor : 0x4a443c;
  const hemiIntensity =
    options.fallbackHemiIntensity !== undefined ? options.fallbackHemiIntensity : 0.75;

  let light = null;
  if (scene && Array.isArray(scene.children)) {
    light = scene.children.find((obj) => obj && obj.userData && obj.userData.cc0FallbackLight) || null;
  }
  if (!light && THREE && typeof THREE.HemisphereLight === 'function' && scene) {
    light = new THREE.HemisphereLight(skyColor, groundColor, hemiIntensity);
    light.name = 'cc0_fallback_hemisphere_light';
    light.userData.cc0FallbackLight = true;
    scene.add(light);
  } else if (light) {
    light.intensity = hemiIntensity;
  }

  return {
    ok: false,
    fallback: true,
    mode: 'hemisphere_light',
    reason,
    light,
    texture: null,
    renderTarget: null,
    dispose() {
      if (light && scene && typeof scene.remove === 'function') {
        scene.remove(light);
      }
    },
  };
}

/**
 * Carrega um HDRI equiretangular (.hdr) via RGBELoader + PMREMGenerator, aplica em
 * scene.environment / environmentIntensity e libera recursos intermediarios.
 * Se falhar, offline ou RGBELoader ausente, aplica RoomEnvironment ou HemisphereLight limpa.
 */
export async function loadHDRIEnvironment(renderer, scene, url, options = {}) {
  const THREE = await resolveThreeNamespace(options);
  const intensity =
    options.environmentIntensity !== undefined
      ? options.environmentIntensity
      : options.intensity !== undefined
        ? options.intensity
        : 0.85;
  const fallbackEnvIntensity =
    options.fallbackEnvIntensity !== undefined ? options.fallbackEnvIntensity : 0.48;
  const setBackground = Boolean(options.setBackground);
  const timeoutMs = options.timeoutMs !== undefined ? options.timeoutMs : 15000;

  let failureReason = '';

  if (options.offline) {
    failureReason = 'modo offline ativado';
  } else if (!url) {
    failureReason = 'URL de HDRI vazia';
  } else if (!renderer || !scene) {
    failureReason = 'renderer ou scene ausente';
  } else if (!THREE || typeof THREE.PMREMGenerator !== 'function') {
    failureReason = 'THREE.PMREMGenerator indisponivel';
  } else {
    const RGBELoaderRef = await resolveOptionalExport(
      options.RGBELoader || options.loader,
      options.rgbeLoaderUrl || options.loaderUrl,
      'three/addons/loaders/RGBELoader.js',
      'RGBELoader'
    );
    const loader = instantiateLoader(RGBELoaderRef);

    if (!loader) {
      failureReason = 'RGBELoader nao fornecido no contexto';
    } else {
      let pmrem = null;
      let hdrTexture = null;
      try {
        if (options.dataType && typeof loader.setDataType === 'function') {
          loader.setDataType(options.dataType);
        }
        pmrem = new THREE.PMREMGenerator(renderer);
        if (typeof pmrem.compileEquirectangularShader === 'function') {
          pmrem.compileEquirectangularShader();
        }
        hdrTexture = await loadWithLoader(loader, url, timeoutMs);
        const envRT = pmrem.fromEquirectangular(hdrTexture);

        scene.environment = envRT.texture;
        if ('environmentIntensity' in scene) {
          scene.environmentIntensity = intensity;
        }
        if (setBackground) {
          scene.background = envRT.texture;
          if (options.backgroundBlurriness !== undefined && 'backgroundBlurriness' in scene) {
            scene.backgroundBlurriness = options.backgroundBlurriness;
          }
          if (options.backgroundIntensity !== undefined && 'backgroundIntensity' in scene) {
            scene.backgroundIntensity = options.backgroundIntensity;
          }
        }

        if (hdrTexture && typeof hdrTexture.dispose === 'function') {
          hdrTexture.dispose();
        }
        pmrem.dispose();

        return {
          ok: true,
          fallback: false,
          mode: 'hdri',
          url,
          texture: envRT.texture,
          renderTarget: envRT,
          dispose() {
            if (scene.environment === envRT.texture) {
              scene.environment = null;
            }
            if (setBackground && scene.background === envRT.texture) {
              scene.background = null;
            }
            envRT.dispose();
          },
        };
      } catch (err) {
        if (hdrTexture && typeof hdrTexture.dispose === 'function') {
          hdrTexture.dispose();
        }
        if (pmrem && typeof pmrem.dispose === 'function') {
          pmrem.dispose();
        }
        failureReason = err instanceof Error ? err.message : String(err);
      }
    }
  }

  warnSafe(options, `HDRI fallback acionado (${failureReason}).`);

  // Fallback nivel 1: RoomEnvironment via PMREMGenerator
  if (renderer && scene && THREE && typeof THREE.PMREMGenerator === 'function') {
    const RoomEnvCtor = await resolveOptionalExport(
      options.RoomEnvironment,
      options.roomEnvironmentUrl,
      'three/addons/environments/RoomEnvironment.js',
      'RoomEnvironment'
    );
    if (typeof RoomEnvCtor === 'function') {
      let pmrem = null;
      let roomEnv = null;
      try {
        pmrem = new THREE.PMREMGenerator(renderer);
        roomEnv = new RoomEnvCtor();
        const envRT = pmrem.fromScene(roomEnv, 0.04);
        scene.environment = envRT.texture;
        if ('environmentIntensity' in scene) {
          scene.environmentIntensity = fallbackEnvIntensity;
        }
        if (typeof roomEnv.dispose === 'function') {
          roomEnv.dispose();
        }
        pmrem.dispose();
        return {
          ok: false,
          fallback: true,
          mode: 'room_environment',
          reason: failureReason,
          texture: envRT.texture,
          renderTarget: envRT,
          dispose() {
            if (scene.environment === envRT.texture) {
              scene.environment = null;
            }
            envRT.dispose();
          },
        };
      } catch (_) {
        if (roomEnv && typeof roomEnv.dispose === 'function') {
          roomEnv.dispose();
        }
        if (pmrem && typeof pmrem.dispose === 'function') {
          pmrem.dispose();
        }
      }
    }
  }

  // Fallback nivel 2: HemisphereLight limpa
  return applyHemisphereFallback(THREE, scene, options, failureReason);
}

function buildFallbackPBRMaterial(THREE, options, reason) {
  const mat = new THREE.MeshStandardMaterial({
    color: options.fallbackColor !== undefined ? options.fallbackColor : 0x8c8c8c,
    roughness: options.fallbackRoughness !== undefined ? options.fallbackRoughness : 0.82,
    metalness: options.fallbackMetalness !== undefined ? options.fallbackMetalness : 0.05,
    side: options.side !== undefined ? options.side : THREE.FrontSide,
  });
  mat.userData.cc0Fallback = true;
  mat.userData.cc0 = {
    ok: false,
    fallback: true,
    reason,
    loadedMaps: [],
    manifest: null,
  };
  mat.userData.disposeAllTextures = () => {
    mat.dispose();
  };
  return mat;
}

function configureTexture(THREE, texture, { repeat, offset, anisotropy, isSRGB }) {
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat[0], repeat[1]);
  texture.offset.set(offset[0], offset[1]);
  texture.anisotropy = anisotropy;

  if (isSRGB) {
    if ('colorSpace' in texture && THREE.SRGBColorSpace !== undefined) {
      texture.colorSpace = THREE.SRGBColorSpace;
    } else if ('encoding' in texture && THREE.sRGBEncoding !== undefined) {
      texture.encoding = THREE.sRGBEncoding;
    }
  } else if ('colorSpace' in texture && THREE.NoColorSpace !== undefined) {
    texture.colorSpace = THREE.NoColorSpace;
  }

  texture.needsUpdate = true;
  return texture;
}

/**
 * Carrega um material PBR a partir de um diretorio contendo manifest_pbr.json,
 * de uma URL direta para manifest_pbr.json ou de um objeto manifest ja carregado.
 * Aplica SRGBColorSpace no diffuse, RepeatWrapping + tiling repeat, roughnessMap,
 * normalMap/bumpMap e retorna MeshStandardMaterial (com fallback limpo se offline).
 */
export async function loadPBRMaterial(THREE, baseDirOrManifest, options = {}) {
  const threeNs = THREE || (await resolveThreeNamespace(options));
  if (!threeNs || typeof threeNs.MeshStandardMaterial !== 'function') {
    throw new Error('loadPBRMaterial requer o namespace THREE valido.');
  }

  if (options.offline || !baseDirOrManifest) {
    const reason = options.offline ? 'modo offline ativado' : 'origem PBR ausente';
    warnSafe(options, `PBR fallback acionado (${reason}).`);
    return buildFallbackPBRMaterial(threeNs, options, reason);
  }

  let manifest = null;
  let baseDir = options.baseDir || './';

  if (typeof baseDirOrManifest === 'string') {
    const cleanStr = baseDirOrManifest.trim();
    const manifestUrl = cleanStr.endsWith('.json')
      ? cleanStr
      : joinUrl(cleanStr, 'manifest_pbr.json');
    baseDir = stripFilename(manifestUrl);

    if (typeof fetch !== 'function') {
      warnSafe(options, 'fetch indisponivel para carregar manifest_pbr.json; usando fallback.');
      return buildFallbackPBRMaterial(threeNs, options, 'fetch indisponivel');
    }

    try {
      const resp = await fetch(manifestUrl);
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status} ao buscar ${manifestUrl}`);
      }
      manifest = await resp.json();
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      warnSafe(options, `Falha ao ler manifest PBR (${reason}); usando fallback.`);
      return buildFallbackPBRMaterial(threeNs, options, reason);
    }
  } else if (typeof baseDirOrManifest === 'object') {
    manifest = baseDirOrManifest;
    if (manifest.baseDir && !options.baseDir) {
      baseDir = manifest.baseDir;
    }
  }

  if (!manifest || typeof manifest !== 'object') {
    return buildFallbackPBRMaterial(threeNs, options, 'manifest PBR invalido');
  }

  const loader = options.textureLoader || new threeNs.TextureLoader();
  const timeoutMs = options.timeoutMs !== undefined ? options.timeoutMs : 15000;
  const repeat = normalizePair(options.repeat, [1, 1]);
  const offset = normalizePair(options.offset, [0, 0]);
  const normalScalePair = normalizePair(options.normalScale, [1, 1]);
  const maxAniso =
    options.renderer &&
    options.renderer.capabilities &&
    typeof options.renderer.capabilities.getMaxAnisotropy === 'function'
      ? options.renderer.capabilities.getMaxAnisotropy()
      : 16;
  const anisotropy = Math.min(options.anisotropy !== undefined ? options.anisotropy : 4, maxAniso);

  const textures = {};
  const loadedMaps = [];

  async function tryLoadMap(slot, relPath, isSRGB) {
    if (!relPath) return null;
    const fullUrl = joinUrl(baseDir, relPath);
    try {
      const tex = await loadWithLoader(loader, fullUrl, timeoutMs);
      configureTexture(threeNs, tex, { repeat, offset, anisotropy, isSRGB });
      textures[slot] = tex;
      loadedMaps.push(slot);
      return tex;
    } catch (err) {
      warnSafe(
        options,
        `Mapa PBR '${slot}' indisponivel (${fullUrl}): ${err instanceof Error ? err.message : String(err)}`
      );
      return null;
    }
  }

  const preferBump = Boolean(options.preferBump);
  const useBumpMap =
    options.useBumpMap !== undefined ? Boolean(options.useBumpMap) : !manifest.normal || preferBump;

  const jobs = [
    tryLoadMap('diffuse', manifest.diffuse, true),
    tryLoadMap('roughness', manifest.roughness, false),
  ];
  if (manifest.normal && !preferBump) {
    jobs.push(tryLoadMap('normal', manifest.normal, false));
  }
  if (manifest.bump && useBumpMap) {
    jobs.push(tryLoadMap('bump', manifest.bump, false));
  }
  if (manifest.metalness) {
    jobs.push(tryLoadMap('metalness', manifest.metalness, false));
  }

  await Promise.all(jobs);

  if (loadedMaps.length === 0) {
    warnSafe(options, 'Nenhum mapa PBR carregado; retornando material fallback.');
    return buildFallbackPBRMaterial(threeNs, options, 'nenhum mapa PBR carregado');
  }

  const matConfig = {
    color: options.color !== undefined ? options.color : 0xffffff,
    roughness:
      options.roughness !== undefined
        ? options.roughness
        : textures.roughness
          ? 1.0
          : options.fallbackRoughness !== undefined
            ? options.fallbackRoughness
            : 0.82,
    metalness:
      options.metalness !== undefined
        ? options.metalness
        : textures.metalness
          ? 1.0
          : options.fallbackMetalness !== undefined
            ? options.fallbackMetalness
            : 0.0,
    side: options.side !== undefined ? options.side : threeNs.FrontSide,
  };

  if (textures.diffuse) {
    matConfig.map = textures.diffuse;
  }
  if (textures.roughness) {
    matConfig.roughnessMap = textures.roughness;
  }
  if (textures.metalness) {
    matConfig.metalnessMap = textures.metalness;
  }
  if (textures.normal) {
    const ny = manifest.normal_space === 'dx' ? -normalScalePair[1] : normalScalePair[1];
    matConfig.normalMap = textures.normal;
    if (typeof threeNs.Vector2 === 'function') {
      matConfig.normalScale = new threeNs.Vector2(normalScalePair[0], ny);
    }
  }
  if (textures.bump) {
    matConfig.bumpMap = textures.bump;
    matConfig.bumpScale = options.bumpScale !== undefined ? options.bumpScale : 0.04;
  }

  const material = new threeNs.MeshStandardMaterial(matConfig);
  material.userData.cc0Fallback = false;
  material.userData.cc0 = {
    ok: true,
    fallback: false,
    loadedMaps,
    manifest,
    baseDir,
  };
  material.userData.disposeAllTextures = () => {
    for (const tex of Object.values(textures)) {
      if (tex && typeof tex.dispose === 'function') {
        tex.dispose();
      }
    }
    material.dispose();
  };

  return material;
}

function buildFallbackGLBGroup(THREE, options, url, reason) {
  if (typeof options.fallbackFactory === 'function') {
    try {
      const custom = options.fallbackFactory(THREE, reason);
      if (custom) {
        custom.userData = custom.userData || {};
        custom.userData.cc0Fallback = true;
        custom.userData.cc0 = { ok: false, fallback: true, url, reason };
        return custom;
      }
    } catch (err) {
      warnSafe(
        options,
        `fallbackFactory falhou: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }

  const group = THREE && typeof THREE.Group === 'function' ? new THREE.Group() : { userData: {} };
  if ('name' in group || (THREE && typeof THREE.Group === 'function')) {
    group.name = options.name || 'cc0_glb_fallback';
  }
  group.userData = group.userData || {};
  group.userData.cc0Fallback = true;
  group.userData.cc0 = { ok: false, fallback: true, url, reason };
  return group;
}

/**
 * Carrega um modelo GLB/GLTF via GLTFLoader, normaliza escala para targetSize,
 * apoia a base em y = 0 (e centraliza X/Z por padrao) e ativa castShadow/receiveShadow
 * em todas as Mesh. Em erro ou modo offline, chama fallbackFactory() ou retorna THREE.Group
 * marcado com userData.cc0Fallback = true.
 */
export async function loadNormalizedGLB(url, options = {}) {
  const THREE = await resolveThreeNamespace(options);
  const targetSize = options.targetSize !== undefined ? Number(options.targetSize) : 1.0;
  const scaleAxis = options.scaleAxis || 'max';
  const groundAtZero = options.groundAtZero !== false;
  const centerXZ = options.centerXZ !== false;
  const castShadow = options.castShadow !== false;
  const receiveShadow = options.receiveShadow !== false;
  const timeoutMs = options.timeoutMs !== undefined ? options.timeoutMs : 20000;

  let failureReason = '';

  if (options.offline) {
    failureReason = 'modo offline ativado';
  } else if (!url) {
    failureReason = 'URL do modelo GLB/GLTF vazia';
  } else if (!THREE || typeof THREE.Group !== 'function' || typeof THREE.Box3 !== 'function') {
    failureReason = 'THREE (Group/Box3) indisponivel';
  } else {
    const GLTFLoaderRef = await resolveOptionalExport(
      options.GLTFLoader || options.loader,
      options.gltfLoaderUrl || options.loaderUrl,
      'three/addons/loaders/GLTFLoader.js',
      'GLTFLoader'
    );
    const loader = instantiateLoader(GLTFLoaderRef);
    if (!loader) {
      failureReason = 'GLTFLoader nao fornecido no contexto';
    } else {
      try {
        const gltf = await loadWithLoader(loader, url, timeoutMs);
        const modelRoot = gltf && (gltf.scene || (Array.isArray(gltf.scenes) && gltf.scenes[0]));
        if (!modelRoot) {
          throw new Error('GLTF carregado sem scene raiz.');
        }

        const wrapper = new THREE.Group();
        wrapper.name = options.name || 'cc0_glb_model';
        wrapper.add(modelRoot);

        modelRoot.updateMatrixWorld(true);
        const initialBox = new THREE.Box3().setFromObject(modelRoot);
        const size = new THREE.Vector3();
        initialBox.getSize(size);

        let refDim = Math.max(size.x, size.y, size.z);
        if (scaleAxis === 'height') {
          refDim = size.y;
        }
        if (scaleAxis !== 'none' && Number.isFinite(targetSize) && targetSize > 0 && refDim > 1e-6) {
          const factor = targetSize / refDim;
          modelRoot.scale.multiplyScalar(factor);
          modelRoot.updateMatrixWorld(true);
        }

        const scaledBox = new THREE.Box3().setFromObject(modelRoot);
        const center = new THREE.Vector3();
        scaledBox.getCenter(center);

        if (centerXZ && Number.isFinite(center.x) && Number.isFinite(center.z)) {
          modelRoot.position.x -= center.x;
          modelRoot.position.z -= center.z;
        }
        if (groundAtZero && Number.isFinite(scaledBox.min.y)) {
          modelRoot.position.y -= scaledBox.min.y;
        }
        modelRoot.updateMatrixWorld(true);

        modelRoot.traverse((child) => {
          if (child && child.isMesh) {
            child.castShadow = castShadow;
            child.receiveShadow = receiveShadow;
          }
        });

        wrapper.userData.cc0Fallback = false;
        wrapper.userData.cc0 = {
          ok: true,
          fallback: false,
          url,
          targetSize,
          animations: (gltf && gltf.animations) || [],
        };
        return wrapper;
      } catch (err) {
        failureReason = err instanceof Error ? err.message : String(err);
      }
    }
  }

  warnSafe(options, `GLB fallback acionado (${failureReason}).`);
  return buildFallbackGLBGroup(THREE, options, url, failureReason);
}

/**
 * Pre-carrega todos os assets declarados em assets_cc0/manifest_assets.json
 * (HDRI primario, materiais PBR e modelos GLB/GLTF), respeitando entradas marcadas
 * como offline_fallback sem emitir erros fatais.
 */
export async function preloadEpisodeCC0Assets(manifestUrl, loaderCtx = {}) {
  const THREE = await resolveThreeNamespace(loaderCtx);
  const offlineGlobal = Boolean(loaderCtx.offline);
  const errors = [];

  let manifest = null;
  if (manifestUrl && typeof manifestUrl === 'object') {
    manifest = manifestUrl;
  } else if (typeof manifestUrl === 'string' && !offlineGlobal) {
    if (typeof fetch !== 'function') {
      errors.push('fetch indisponivel para carregar manifest_assets.json');
    } else {
      try {
        const resp = await fetch(manifestUrl);
        if (!resp.ok) {
          throw new Error(`HTTP ${resp.status} ao buscar ${manifestUrl}`);
        }
        manifest = await resp.json();
      } catch (err) {
        errors.push(err instanceof Error ? err.message : String(err));
      }
    }
  } else if (offlineGlobal) {
    errors.push('modo offline ativado no loaderCtx');
  }

  if (!manifest || typeof manifest !== 'object') {
    warnSafe(loaderCtx, `Manifesto de assets CC0 indisponivel (${errors.join('; ') || 'vazio'}).`);
    return {
      ok: false,
      fallback: true,
      manifest: null,
      hdri: {},
      pbr: {},
      glb: {},
      errors,
      summary: { hdriLoaded: 0, pbrLoaded: 0, glbLoaded: 0, fallbacks: 0 },
    };
  }

  const baseUrl = deriveEpisodeBaseUrl(
    typeof manifestUrl === 'string' ? manifestUrl : null,
    loaderCtx.baseUrl
  );

  const bundle = {
    ok: true,
    fallback: false,
    manifest,
    hdri: {},
    pbr: {},
    glb: {},
    errors,
    summary: { hdriLoaded: 0, pbrLoaded: 0, glbLoaded: 0, fallbacks: 0 },
  };

  // 1. HDRI primario (aplica na cena se renderer + scene forem fornecidos)
  const hdriEntries = manifest.hdri && typeof manifest.hdri === 'object' ? manifest.hdri : {};
  const hdriIds = Object.keys(hdriEntries);
  const applyPrimaryHdri = loaderCtx.applyPrimaryHdri !== false;
  const primaryHdriId =
    loaderCtx.primaryHdriId && hdriEntries[loaderCtx.primaryHdriId]
      ? loaderCtx.primaryHdriId
      : hdriIds[0] || null;

  for (const id of hdriIds) {
    const entry = hdriEntries[id];
    const relFile = entry && entry.arquivo ? joinUrl(baseUrl, entry.arquivo) : null;
    const entryOffline = offlineGlobal || !entry || entry.disponivel === false || !relFile;

    if (id === primaryHdriId && applyPrimaryHdri && loaderCtx.renderer && loaderCtx.scene) {
      const perOpt = Object.assign(
        {},
        loaderCtx.hdriOptions || {},
        (loaderCtx.hdriOptionsById && loaderCtx.hdriOptionsById[id]) || {},
        {
          THREE,
          RGBELoader: loaderCtx.RGBELoader,
          rgbeLoaderUrl: loaderCtx.rgbeLoaderUrl,
          RoomEnvironment: loaderCtx.RoomEnvironment,
          roomEnvironmentUrl: loaderCtx.roomEnvironmentUrl,
          offline: entryOffline,
          silent: loaderCtx.silent,
        }
      );
      const res = await loadHDRIEnvironment(loaderCtx.renderer, loaderCtx.scene, relFile, perOpt);
      bundle.hdri[id] = res;
      if (res.ok) {
        bundle.summary.hdriLoaded += 1;
      } else {
        bundle.summary.fallbacks += 1;
        bundle.fallback = true;
      }
    } else {
      bundle.hdri[id] = {
        ok: Boolean(entry && entry.disponivel),
        fallback: !entry || entry.disponivel === false,
        mode: 'deferred',
        url: relFile,
        entry,
      };
    }
  }

  // 2. Texturas PBR em paralelo
  const pbrEntries = manifest.pbr && typeof manifest.pbr === 'object' ? manifest.pbr : {};
  const sharedTexLoader =
    loaderCtx.textureLoader ||
    (THREE && typeof THREE.TextureLoader === 'function' ? new THREE.TextureLoader() : null);

  await Promise.all(
    Object.entries(pbrEntries).map(async ([id, entry]) => {
      const manifestRel =
        entry && entry.manifest_pbr
          ? joinUrl(baseUrl, entry.manifest_pbr)
          : entry && entry.diretorio
            ? joinUrl(baseUrl, `${entry.diretorio}/manifest_pbr.json`)
            : null;
      const entryOffline = offlineGlobal || !entry || entry.disponivel === false || !manifestRel;

      const perOpt = Object.assign(
        {},
        loaderCtx.pbrOptions || {},
        (loaderCtx.pbrOptionsById && loaderCtx.pbrOptionsById[id]) || {},
        {
          renderer: loaderCtx.renderer,
          textureLoader: sharedTexLoader,
          offline: entryOffline,
          silent: loaderCtx.silent,
        }
      );
      const mat = await loadPBRMaterial(THREE, manifestRel, perOpt);
      bundle.pbr[id] = mat;
      if (mat && mat.userData && mat.userData.cc0Fallback) {
        bundle.summary.fallbacks += 1;
        bundle.fallback = true;
      } else {
        bundle.summary.pbrLoaded += 1;
      }
    })
  );

  // 3. Modelos GLB/GLTF em paralelo
  const glbEntries = manifest.glb && typeof manifest.glb === 'object' ? manifest.glb : {};
  await Promise.all(
    Object.entries(glbEntries).map(async ([id, entry]) => {
      const modelUrl = entry && entry.arquivo ? joinUrl(baseUrl, entry.arquivo) : null;
      const entryOffline = offlineGlobal || !entry || entry.disponivel === false || !modelUrl;

      const perOpt = Object.assign(
        {},
        loaderCtx.glbOptions || {},
        (loaderCtx.glbOptionsById && loaderCtx.glbOptionsById[id]) || {},
        {
          THREE,
          GLTFLoader: loaderCtx.GLTFLoader,
          gltfLoaderUrl: loaderCtx.gltfLoaderUrl,
          name: id,
          offline: entryOffline,
          silent: loaderCtx.silent,
        }
      );
      const obj = await loadNormalizedGLB(modelUrl, perOpt);
      bundle.glb[id] = obj;
      if (obj && obj.userData && obj.userData.cc0Fallback) {
        bundle.summary.fallbacks += 1;
        bundle.fallback = true;
      } else {
        bundle.summary.glbLoaded += 1;
      }
    })
  );

  if (bundle.summary.fallbacks > 0) {
    bundle.ok = bundle.summary.hdriLoaded + bundle.summary.pbrLoaded + bundle.summary.glbLoaded > 0;
  }

  return bundle;
}
