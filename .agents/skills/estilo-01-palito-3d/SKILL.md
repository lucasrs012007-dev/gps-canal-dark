---
name: estilo-01-palito-3d
description: Produz episodios completos prontos para postar (Shorts/Reels/TikTok 9:16 em 1080x1920 @ 30 fps) no estilo boneco palito 2D em cenario 3D (molde campeao ref01 + camada cientifica cirurgica ref02/Vox + ancora Ricks Clips), 100% em codigo deterministico (Three.js + assets CC0 + Canvas 2D + Gemini 3.8 Flash TTS Orus / fallback Yuri + Playwright headless + FFmpeg + Turbo 6 shards). Regra fixa SEM DEMO DESCARTAVEL. Use sempre que for criar, adaptar ou revisar um episodio nesse estilo.
---

# Skill: Estilo 01 - Boneco Palito 2D em Cenario 3D

> **Versao 2.0** (apos REA de video e audio do Lote 01 e upgrade do motor em `fabrica_v2/`). Fonte unica de verdade: `refs/GUIA.md`. Em caso de conflito, `refs/GUIA.md` vence esta skill.

---

## 0. Regra Fixa Inviolavel: SEM DEMO DESCARTAVEL

- Todo projeto novo ja nasce como **episodio completo pronto para postar**: `24..35 s` fechado com loop invisivel, ou `45..75 s` completo/seriado no molde `ref01`.
- A unica validacao intermediaria permitida e a previa `540x960` + `fabrica_v2/auditor_visual_rea.py` + revisao do Agente Critico Visual, antes do render final `1080x1920` no workflow Turbo (`.github/workflows/render_zeca_3d_turbo.yml`, 6 shards).
- Proibido gastar ciclos em demos curtas descartaveis de 10 a 15 s.

---

## 1. Arquivos-Ancora Obrigatorios (ler antes de gerar codigo)

1. **Guia mestre:** `refs/GUIA.md` (Secoes 1 a 15 + `## Lote 01 - Engenharia REA`, subsecoes `a)` a `f)`).
2. **Dados REA medidos:** `refs/dados/rea_audio_lote01.json`, `refs/dados/cortes_*.json`, `refs/dados/transcricao_*.json`, `refs/dados/indice_refs.json`.
3. **Ancoras visuais:**
   - `refs/quadros/ref01_rmhkaiser_tiranossauro_p5/` (12 quadros-chave do campeao, `446,1k` views).
   - `refs/quadros/demo_01_palito_3d/` (12 quadros reais Ricks Clips: medio, aberto, chicote, placa, close, estrada, carro, letreiro).
   - `refs/folhas/` (folhas de contato `2 fps` dos 5 videos do Lote 01).
4. **Modulos oficiais reutilizaveis em `fabrica_v2/`:**

| Modulo | Funcao |
|---|---|
| `fabrica_v2/motor_audio_rea.py` | Voz titular Gemini 3.8 Flash TTS (`gemini-3.8-flash-tts`, speaker `Orus`; `--lite` usa `gemini-3.8-flash-lite-tts`), fallback ElevenLabs `Yuri` (`WSBwiRQRmi2mEG7BfKwS`, so com `--allow-paid-fallback`), `timestamps.json` via `faster-whisper` local, masterizacao FFmpeg 2 passadas (`-14,2..-14,7 LUFS`, `LRA <= 3,2 LU`, `TP <= -1,0 dBTP`, dual-mono `S-M <= -42 dB`, room tone continuo), ducking sub-70Hz e camada SFX (`47..55` eventos/min). |
| `fabrica_v2/assets_cc0.py` + `fabrica_v2/catalogo_cc0.json` | Download sob demanda de assets CC0 1K da Poly Haven API (5 HDRIs, 8 texturas PBR, 5 modelos GLTF) ou URL `.glb` direta, com MD5, cache idempotente (VM e GitHub Actions), modo `--offline-ok` e geracao automatica de `CREDITOS.md` + `assets_cc0/manifest_assets.json`. |
| `fabrica_v2/threejs_helpers_cc0.js` | `loadHDRIEnvironment`, `loadPBRMaterial`, `loadNormalizedGLB`, `preloadEpisodeCC0Assets`, todos com fallback offline limpo (`RoomEnvironment`/`HemisphereLight`, cor solida, `THREE.Group` com `userData.cc0Fallback = true`). |
| `fabrica_v2/auditor_visual_rea.py` | Folha `folha_comparativa_ref01.jpg` lado a lado com `ref01`, 6 checks tecnicos (`auditoria_visual_rea.json`), `CHECKLIST_CRITICO.md` com 4 blocos criticos e gate `--verificar-aprovacao` (exit `0` libera o Turbo, exit `2` bloqueia). |

5. **Motor 3D de referencia (copiar/estender em pasta isolada por episodio, nunca editar o original):** `testes_threejs/mundo_zeca_ep02_ima/` e `testes_threejs/demo_01_palito_3d/` (`textures.js`, `characters.js`, `scene3d.js`, `player.html`, `render.py`, `auditar_secao13.py`).

---

## 2. Molde Campeao: `ref01` + Camada Cientifica Cirurgica `ref02`/Vox

Numeros medidos no Lote 01 (detalhe em `refs/GUIA.md`, subsecoes `a)` a `e)`):

1. **Frame 0 poster de choque:** zero fade-in preto, zero vinheta; placa, personagem e gancho 100% visiveis.
2. **Regra universal em `<= 2..3 s`:** `~10..11` palavras nos `0..3 s` (`3,0..3,7 pal/s`), inteligivel para publico frio.
3. **Promessa entregue cedo:** antes de `17%..25%` da duracao (no `ref01`, aos `13,0 s`).
4. **1 micro-virada a cada `6..9 s`** (no `ref01`, 1 a cada `~6,9 s`), nunca mais de `12 s` no mesmo ambiente.
5. **Cadencia visual real de `1,75..2,41 s` por plano** (alvo `1,7..2,0 s`), 4 tipos de transicao alternados: corte seco, chicote `6..8 q`, zoom seco `6 q` + speedlines `15 q`, fusao `5 q`.
6. **Camada `ref02`/Vox (cirurgica, 1 por episodio):** mini-diagrama cientifico 2D de `2..4 s` no `#overlay` com numeros grandes no terco superior (`12%..56%`), opcional shader termico/raio-X e impact frame de `2..4` quadros na virada.
7. **Legenda:** `1..3` palavras por bloco, base fixa em `71,6%`, zona morta `66%..78%`, Poppins Bold/ExtraBold `74..76 px`, texto normal pt-BR (zero ALL CAPS), 1 palavra-chave por bloco em amarelo-ouro `#F4B732`.
8. **Fechamento:** cliffhanger seco no apice (seriado `45..75 s`, selo `PARTE N+1`) ou loop invisivel pixel a pixel (`24..35 s`). Zero explicacao depois do pico (erro do `ref05`).

---

## 3. Fluxo Obrigatorio Ponta a Ponta

### Etapa 1: Premissa e fato real conferido
- Premissa "E se...?" ou acao absurda no universo do Zeca, com ciencia real + analogia popular brasileira.
- Fatos reais com 2 a 4 fontes em `FONTE_FATO.md` e `roteiro.json` (`fontes_conferidas`).

### Etapa 2: Roteiro completo em 4 atos (nunca demo)
1. Gancho poster + regra universal.
2. Entrega da promessa + ciencia real visual (mini-diagrama 2D).
3. Escalada com micro-viradas + camada `ref02`/Vox.
4. Climax ascendente + cliffhanger ou loop invisivel.
- Volume de fala: `175..205 ppm` no modo `ref01`; `24..35 s` = `70..115` palavras; `45..75 s` = `140..250` palavras.

### Etapa 3: Audio oficial com `fabrica_v2/motor_audio_rea.py`
```bash
# Validacao sem gasto (payloads Gemini Orus + Yuri)
python3 fabrica_v2/motor_audio_rea.py --roteiro-json <ep>/roteiro.json --out-dir <ep>/audio --dry-run
# Producao (Gemini Orus titular; fallback Yuri so com autorizacao explicita)
python3 fabrica_v2/motor_audio_rea.py --roteiro-json <ep>/roteiro.json --out-dir <ep>/audio --provider auto --speaker Orus --estilo ref01 --cama-wav <cama.wav> --sfx-json <sfx.json>
```
- Exige `GEMINI_API_KEY` no `.env` (lida so em memoria). Sem a chave, o titular nao roda; o fallback `Yuri` so roda com `--allow-paid-fallback`.
- Metas: `-14,2..-14,7 LUFS`, `LRA <= 3,2 LU`, `TP <= -1,0 dBTP`, dual-mono `S-M <= -42 dB`, pausas internas `<= 180 ms`, silencio digital zero `< 0,5%`, `47..55` SFX/min, `timestamps.json` com blocos de 1 a 3 palavras e bloco 0 em `t0 = 0.0`.
- Nunca misturar dois provedores de voz no mesmo episodio. `Nikolas` fica reservado a episodios cartoon juvenis corrigidos (ver `refs/GUIA.md` 11.2 e `### e)`).

### Etapa 4: Assets CC0 + cena 3D + personagens 2D
```bash
python3 fabrica_v2/assets_cc0.py --listar
python3 fabrica_v2/assets_cc0.py --episodio-dir <ep> --hdri dia_claro_puresky --pbr asfalto_rua tijolo_fachada --glb poste_rua --offline-ok
```
- Nao modelar nem texturizar tudo do zero em codigo: ceu/iluminacao por HDRI, chao e fachadas por PBR, props leves por GLTF/GLB, carregados com `fabrica_v2/threejs_helpers_cc0.js`.
- `CREDITOS.md` e `assets_cc0/manifest_assets.json` sao obrigatorios na pasta do episodio quando houver assets CC0.
- Episodio em pasta isolada (`testes_threejs/<novo_ep>/` ou `fabrica_v2/episodios/<novo_ep>/`), sem editar episodios antigos.

### Etapa 5: Previa `540x960` + auditor tecnico
```bash
python3 render.py --mode compare --workers 2
python3 fabrica_v2/auditor_visual_rea.py --episodio-dir <ep> --frames-dir <ep>/out/frames_compare --audio <ep>/audio/mix_final.wav --mostrar-zona-legenda
```
- Gera `folha_comparativa_ref01.jpg`, `auditoria_visual_rea.json` e `CHECKLIST_CRITICO.md` em `<ep>/out/`.
- Checks: resolucao `540x960`/`1080x1920`, Frame 0 sem fade-in (`luma >= 28`, `std >= 14`), legenda na zona `66%..78%`, destaque `#F4B732`, `ebur128` Lote 01, `CREDITOS.md`.

### Etapa 6: Agente Critico Visual (segundo agente obrigatorio)
- Usa as skills `watch`, `shot-director` e `webapp-testing` sobre a folha e os quadros.
- Inspeciona os 4 blocos de `CHECKLIST_CRITICO.md`: movimento vivo (zero boneco rigido), colisao e fisica 3D limpa, clareza do mini-diagrama 2D + `#F4B732`, corte no apice vs `ref01`.
- Corrige, re-renderiza a previa e repete ate zerar falhas criticas. Liberacao:
```bash
python3 fabrica_v2/auditor_visual_rea.py --episodio-dir <ep> --verificar-aprovacao   # exit 0 obrigatorio
```

### Etapa 7: Render final `1080x1920`
- Padrao: GitHub Actions Turbo (`.github/workflows/render_zeca_3d_turbo.yml`, 6 shards).
- Plano B local retomavel: `python3 render.py --mode final --workers 2 --resume --max-frames 60 --keep-frames`.
- Fechar com `python3 auditar_secao13.py` em `ALL PASS` e inspecao das folhas finais.

---

## 4. Licoes Aprendidas e Regras Anti-Bug v2 (inviolaveis)

1. **Zero primitivas cruas para heroi 3D, veiculos ou animais:** use `LatheGeometry`, `ExtrudeGeometry` com `bevelEnabled: true`, tubos de raio variavel em `CatmullRomCurve3`, GLTF CC0 normalizado e textura PBR/pintada em toda superficie principal.
2. **Placa com face unica:** uma unica chapa com 6 materiais (`[metal, metal, metal, metal, faceEsmaltada, versoMetalico]`), nunca `plaqueBack` duplicada; postes atras da tabua.
3. **Ceu diurno natural e asfalto legivel:** HDRI CC0 ou `SkyDome` `#e2ebf3 -> #b5d2ec -> #447bbd`, asfalto `#686e78` (nunca `#1a1d22`), vinheta `<= 0.08`.
4. **Poses assimetricas com `bodyLean`:** joelhos com transferencia de peso, bracos assimetricos longe do rosto, sombreamento 2D sutil, troca de pose/expressao a cada `0,3..0,6 s`, piscada de `4..5 q`.
5. **Zona morta `66%..78%`:** pes acima de `63%` em planos medios, objeto heroi em `24%..52%` no detalhe, HUD/diagramas em `12%..56%`, placas em `10%..26%`.
6. **Coreografia explicita de veiculos e props por plano:** nunca modulo `%` cego no tempo.
7. **Efeitos 2D ancorados via `mesh.localToWorld(...)`** apos `faceCamera(camera)`; zero tubos/cones translucidos ao redor de objetos.
8. **Determinismo:** zero `Math.random()` sem semente (use `mulberry32`), zero `Date.now()`, estado de cada quadro e funcao pura de `t = f / 30`.
9. **Clamp de curvas:** toda chamada `getPointAt(u)`/`getPoint(u)` com `u` limitado a `[0, 1]` e protecao contra `NaN`.
10. **Trava anti-degradacao:** compare sempre contra `refs/quadros/` e `refs/folhas/`, nunca apenas contra o ultimo render gerado por IA.
11. **Identidade oficial do Zeca:** moletom `#E8322A`, capuz `#B01E19`, cordoes `#F5F2EA`, cabelo 7 pontas `#3A2416`, tenis brancos com faixa vermelha.

---

## 5. Checklist de Saida Antes do Commit

- [ ] Episodio completo pronto para postar (zero demo descartavel).
- [ ] Audio gerado por `fabrica_v2/motor_audio_rea.py` dentro das metas Lote 01 e `timestamps.json` valido.
- [ ] `CREDITOS.md` + `assets_cc0/manifest_assets.json` presentes quando houver assets CC0.
- [ ] `fabrica_v2/auditor_visual_rea.py --verificar-aprovacao` retornou exit `0` (6 checks PASS + 4/4 blocos criticos `[x]`).
- [ ] `auditar_secao13.py` em `ALL PASS` e `ffprobe` confirmando `1080x1920`, `30/1 fps`, duracao exata, AAC 48 kHz.
- [ ] Higiene: zero emojis, zero travessoes longos, zero `Math.random()`, zero `Date.now()`.
- [ ] Zero chaves de API, zero `.env`, zero `.mp4` de `refs/videos/` e zero binarios pesados de cache CC0 no Git.
