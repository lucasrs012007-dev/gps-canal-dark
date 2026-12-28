# Biblioteca voxel P1

Módulos Three.js reutilizáveis, determinísticos (sem `Math.random`/`Date.now`), extraídos da v3 e estendidos na v4.

| Arquivo | O que traz |
|---|---|
| `vox.js` | voxels instanciados, texto e ícones voxel, casas, árvores, céu, rig do Zeca (`makeZeca`), colisão SAT |
| `cenarios.js` | `buildRua(g, o)`, `buildQuarto(g)`, `buildCafe(g, o)`, `buildEscadaria(g)`, `buildDeserto(g, o)`, `buildTrilha(g, o)` |
| `cenarios.js` | peças: `makePlaca`, `makeContador`, `makeBussola`, `makeSol`, `linhaReta`, `duna`, `burst`, `mkStars` |
| `formiga.js` | `makeFormiga()`: 6 patas em marcha de tripé, antenas, mandíbula, rosto |

Uso: `const g = new THREE.Group(); const partes = buildDeserto(g, { seed: 41, ninho: [0, 0] }); scene.add(g);`

O `build*` preenche o grupo `g` e devolve as peças animáveis. Exemplo completo: `../../episodios/demo_voxel_linha_reta_v4/scene.js`.
