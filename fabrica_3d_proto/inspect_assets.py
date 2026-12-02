#!/usr/bin/env python3
"""Inspect binary GLB models and Radiance HDR environment maps in fabrica_3d_proto/assets/.

Parses the GLB header, JSON chunk, and BIN chunk directly using the Python standard
library to extract exact file size, mesh/primitive/triangle counts, skeleton joints,
morph targets, glTF extensions, and exact animation clip durations from binary
keyframe timestamp accessors. Also validates Radiance .hdr headers and dimensions.

Outputs structured metadata to fabrica_3d_proto/assets/MANIFEST.json.
"""

from __future__ import annotations

import hashlib
import json
import os
import re
import struct
import sys
from pathlib import Path
from typing import Any


GLB_MAGIC = b"glTF"
CHUNK_TYPE_JSON = 0x4E4F534A  # b"JSON"
CHUNK_TYPE_BIN = 0x004E4942   # b"BIN\x00"

COMPONENT_TYPE_FORMATS: dict[int, tuple[str, int]] = {
    5120: ("<b", 1),  # BYTE
    5121: ("<B", 1),  # UNSIGNED_BYTE
    5122: ("<h", 2),  # SHORT
    5123: ("<H", 2),  # UNSIGNED_SHORT
    5125: ("<I", 4),  # UNSIGNED_INT
    5126: ("<f", 4),  # FLOAT
}

TYPE_COMPONENT_COUNTS: dict[str, int] = {
    "SCALAR": 1,
    "VEC2": 2,
    "VEC3": 3,
    "VEC4": 4,
    "MAT2": 4,
    "MAT3": 9,
    "MAT4": 16,
}

# Provenance and license catalog for downloaded PoC assets.
ASSET_CATALOG: dict[str, dict[str, str]] = {
    "RobotExpressive.glb": {
        "role": "character",
        "source": "mrdoob/three.js examples/models/gltf/RobotExpressive/RobotExpressive.glb",
        "url": "https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/RobotExpressive/RobotExpressive.glb",
        "author": "Tomas Laulhe (Quaternius), modified by Don McCurdy",
        "license": "CC0 1.0",
        "notes": "Stylized robot with skeleton, 14 embedded animations, and 3 facial expression morph targets.",
    },
    "Xbot.glb": {
        "role": "character",
        "source": "mrdoob/three.js examples/models/gltf/Xbot.glb",
        "url": "https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/Xbot.glb",
        "author": "Mixamo / three.js examples",
        "license": "three.js example asset (Mixamo)",
        "notes": "Articulated humanoid character with skeleton and locomotion/gesture animations.",
    },
    "Soldier.glb": {
        "role": "character",
        "source": "mrdoob/three.js examples/models/gltf/Soldier.glb",
        "url": "https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/Soldier.glb",
        "author": "Mixamo / three.js examples",
        "license": "three.js example asset (Mixamo)",
        "notes": "Humanoid character with skeleton and Idle/Walk/Run/TPose animations.",
    },
    "Fox.glb": {
        "role": "character",
        "source": "KhronosGroup/glTF-Sample-Assets Models/Fox/glTF-Binary/Fox.glb",
        "url": "https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/Fox/glTF-Binary/Fox.glb",
        "author": "tomkranis, converted by AsoboStudio and scurest",
        "license": "CC-BY-4.0",
        "notes": "Low-poly stylized animated fox character with skeleton and Survey/Walk/Run clips.",
    },
    "KayKit_Rogue_Hooded.glb": {
        "role": "character",
        "source": "KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0 Characters/gltf/Rogue_Hooded.glb",
        "url": "https://raw.githubusercontent.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0/main/addons/kaykit_character_pack_adventures/Characters/gltf/Rogue_Hooded.glb",
        "author": "Kay Lousberg (KayKit)",
        "license": "CC0 1.0",
        "notes": "Stylized hooded CC0 character with 41-bone skeleton (head, handslot.r, handslot.l) and 76 embedded animations, used as Zeca 3D modular base rig.",
    },
    "CesiumMilkTruck.glb": {
        "role": "prop",
        "source": "KhronosGroup/glTF-Sample-Assets Models/CesiumMilkTruck/glTF-Binary/CesiumMilkTruck.glb",
        "url": "https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/CesiumMilkTruck/glTF-Binary/CesiumMilkTruck.glb",
        "author": "Cesium",
        "license": "CC-BY-4.0",
        "notes": "Stylized vehicle prop with clean silhouette for PBR and Clay shaders and wheel rotation clip.",
    },
    "DamagedHelmet.glb": {
        "role": "prop",
        "source": "KhronosGroup/glTF-Sample-Assets Models/DamagedHelmet/glTF-Binary/DamagedHelmet.glb",
        "url": "https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/DamagedHelmet/glTF-Binary/DamagedHelmet.glb",
        "author": "theblueturtle_ and ctxwing",
        "license": "CC-BY-NC-4.0 (Khronos sample asset)",
        "notes": "High-detail PBR showcase sci-fi helmet prop with albedo, metal-roughness, normal, AO, and emissive maps.",
    },
    "studio.hdr": {
        "role": "hdri",
        "source": "Poly Haven API (slug: studio_small_09, 1k hdr)",
        "slug": "studio_small_09",
        "polyhaven_name": "Studio Small 09",
        "url": "https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/studio_small_09_1k.hdr",
        "author": "Sergej Majboroda (Poly Haven)",
        "license": "CC0 1.0",
        "notes": "Real 1k Radiance studio environment map (medium contrast, 18 EVs, softbox and umbrella lighting).",
    },
}


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def parse_glb_chunks(path: Path) -> tuple[dict[str, Any], bytes, int]:
    raw = path.read_bytes()
    if len(raw) < 12:
        raise ValueError(f"{path.name}: file too small to be a GLB ({len(raw)} bytes)")

    magic, version, total_length = struct.unpack_from("<4sII", raw, 0)
    if magic != GLB_MAGIC:
        raise ValueError(f"{path.name}: invalid GLB magic {magic!r}")
    if version != 2:
        raise ValueError(f"{path.name}: unsupported GLB version {version}")
    if total_length != len(raw):
        raise ValueError(
            f"{path.name}: header length {total_length} does not match file size {len(raw)}"
        )

    offset = 12
    gltf_json: dict[str, Any] | None = None
    bin_chunk = b""

    while offset < len(raw):
        if offset + 8 > len(raw):
            raise ValueError(f"{path.name}: truncated chunk header at offset {offset}")
        chunk_len, chunk_type = struct.unpack_from("<II", raw, offset)
        offset += 8
        if offset + chunk_len > len(raw):
            raise ValueError(f"{path.name}: truncated chunk body at offset {offset}")
        chunk_data = raw[offset : offset + chunk_len]
        offset += chunk_len

        if chunk_type == CHUNK_TYPE_JSON:
            gltf_json = json.loads(chunk_data.decode("utf-8"))
        elif chunk_type == CHUNK_TYPE_BIN:
            bin_chunk = chunk_data

    if gltf_json is None:
        raise ValueError(f"{path.name}: missing JSON chunk")

    return gltf_json, bin_chunk, len(raw)


def read_scalar_accessor(
    gltf: dict[str, Any], bin_chunk: bytes, accessor_index: int
) -> list[float]:
    accessors = gltf.get("accessors", [])
    buffer_views = gltf.get("bufferViews", [])
    accessor = accessors[accessor_index]

    comp_type = accessor["componentType"]
    acc_type = accessor["type"]
    count = accessor["count"]

    if acc_type != "SCALAR":
        raise ValueError(f"Expected SCALAR accessor, got {acc_type}")
    if comp_type not in COMPONENT_TYPE_FORMATS:
        raise ValueError(f"Unsupported componentType {comp_type}")

    fmt, elem_size = COMPONENT_TYPE_FORMATS[comp_type]

    if "bufferView" not in accessor:
        # Sparse or zero-initialized accessor fallback
        return [0.0] * count

    bv = buffer_views[accessor["bufferView"]]
    base_offset = bv.get("byteOffset", 0) + accessor.get("byteOffset", 0)
    stride = bv.get("byteStride") or elem_size

    values: list[float] = []
    for i in range(count):
        pos = base_offset + i * stride
        if pos + elem_size > len(bin_chunk):
            raise ValueError(
                f"Accessor {accessor_index} reads past BIN chunk ({pos + elem_size} > {len(bin_chunk)})"
            )
        val = struct.unpack_from(fmt, bin_chunk, pos)[0]
        values.append(float(val))
    return values


def count_primitive_triangles(gltf: dict[str, Any], prim: dict[str, Any]) -> int:
    accessors = gltf.get("accessors", [])
    mode = prim.get("mode", 4)  # glTF default is 4 (TRIANGLES)

    if "indices" in prim:
        elem_count = int(accessors[prim["indices"]]["count"])
    elif "POSITION" in prim.get("attributes", {}):
        elem_count = int(accessors[prim["attributes"]["POSITION"]]["count"])
    else:
        return 0

    if mode == 4:  # TRIANGLES
        return elem_count // 3
    if mode in (5, 6):  # TRIANGLE_STRIP / TRIANGLE_FAN
        return max(0, elem_count - 2)
    return 0


def inspect_glb(path: Path) -> dict[str, Any]:
    gltf, bin_chunk, size_bytes = parse_glb_chunks(path)
    meshes = gltf.get("meshes", [])
    nodes = gltf.get("nodes", [])
    skins = gltf.get("skins", [])
    animations = gltf.get("animations", [])
    materials = gltf.get("materials", [])
    textures = gltf.get("textures", [])
    images = gltf.get("images", [])

    total_primitives = 0
    unique_mesh_triangles = 0
    mesh_tri_counts: list[int] = []
    morph_target_names: list[str] = []

    for mesh in meshes:
        prims = mesh.get("primitives", [])
        total_primitives += len(prims)
        m_tris = sum(count_primitive_triangles(gltf, p) for p in prims)
        mesh_tri_counts.append(m_tris)
        unique_mesh_triangles += m_tris

        extras = mesh.get("extras") or {}
        target_names = extras.get("targetNames")
        if isinstance(target_names, list):
            for tn in target_names:
                if isinstance(tn, str) and tn not in morph_target_names:
                    morph_target_names.append(tn)

    # Also compute instanced triangles across nodes referencing meshes
    instanced_triangles = 0
    for node in nodes:
        if "mesh" in node:
            mesh_idx = node["mesh"]
            if 0 <= mesh_idx < len(mesh_tri_counts):
                instanced_triangles += mesh_tri_counts[mesh_idx]

    # Skeleton / joints inspection
    unique_joint_nodes: set[int] = set()
    skins_detail: list[dict[str, Any]] = []
    for idx, skin in enumerate(skins):
        joints = skin.get("joints", [])
        unique_joint_nodes.update(joints)
        skel_root_idx = skin.get("skeleton")
        skel_root_name = (
            nodes[skel_root_idx].get("name")
            if isinstance(skel_root_idx, int) and 0 <= skel_root_idx < len(nodes)
            else None
        )
        skins_detail.append(
            {
                "index": idx,
                "name": skin.get("name") or f"skin_{idx}",
                "joints_count": len(joints),
                "skeleton_root": skel_root_name,
            }
        )

    # Exact animation duration inspection from binary timestamp accessors
    animations_detail: list[dict[str, Any]] = []
    for idx, anim in enumerate(animations):
        name = anim.get("name") or f"animation_{idx}"
        samplers = anim.get("samplers", [])
        channels = anim.get("channels", [])

        seen_inputs: set[int] = set()
        min_time: float | None = None
        max_time: float | None = None
        total_keyframes = 0

        for sampler in samplers:
            inp_idx = sampler["input"]
            if inp_idx in seen_inputs:
                continue
            seen_inputs.add(inp_idx)
            timestamps = read_scalar_accessor(gltf, bin_chunk, inp_idx)
            if not timestamps:
                continue
            total_keyframes += len(timestamps)
            s_min = min(timestamps)
            s_max = max(timestamps)
            min_time = s_min if min_time is None else min(min_time, s_min)
            max_time = s_max if max_time is None else max(max_time, s_max)

        if min_time is None or max_time is None:
            min_time = 0.0
            max_time = 0.0

        animations_detail.append(
            {
                "index": idx,
                "name": name,
                "duration_sec": round(max_time, 4),
                "min_time_sec": round(min_time, 4),
                "max_time_sec": round(max_time, 4),
                "span_sec": round(max_time - min_time, 4),
                "channels": len(channels),
                "samplers": len(samplers),
                "unique_input_accessors": len(seen_inputs),
                "keyframes_read": total_keyframes,
            }
        )

    catalog = ASSET_CATALOG.get(path.name, {})
    return {
        "file": path.name,
        "format": "glb",
        "role": catalog.get("role", "unknown"),
        "size_bytes": size_bytes,
        "size_mb": round(size_bytes / (1024 * 1024), 4),
        "within_6mb_limit": size_bytes <= 6 * 1024 * 1024,
        "sha256": sha256_file(path),
        "gltf_version": gltf.get("asset", {}).get("version"),
        "generator": gltf.get("asset", {}).get("generator"),
        "copyright": gltf.get("asset", {}).get("copyright"),
        "extensions_used": gltf.get("extensionsUsed", []),
        "extensions_required": gltf.get("extensionsRequired", []),
        "meshes_count": len(meshes),
        "primitives_count": total_primitives,
        "triangles_unique_meshes": unique_mesh_triangles,
        "triangles_instanced_scene": instanced_triangles,
        "nodes_count": len(nodes),
        "materials_count": len(materials),
        "textures_count": len(textures),
        "images_count": len(images),
        "skins_count": len(skins),
        "joints_count": len(unique_joint_nodes),
        "skins": skins_detail,
        "morph_target_names": morph_target_names,
        "animations_count": len(animations_detail),
        "animations": animations_detail,
        "provenance": catalog,
    }


def inspect_hdr(path: Path) -> dict[str, Any]:
    raw = path.read_bytes()
    size_bytes = len(raw)

    # Radiance RGBE header ends at the first blank line (\n\n), followed by resolution line.
    header_end = raw.find(b"\n\n")
    if header_end == -1:
        raise ValueError(f"{path.name}: invalid Radiance HDR header (no blank line delimiter)")

    header_text = raw[:header_end].decode("ascii", errors="replace")
    rest = raw[header_end + 2 :]
    res_line_end = rest.find(b"\n")
    if res_line_end == -1:
        raise ValueError(f"{path.name}: missing Radiance resolution line")
    res_line = rest[:res_line_end].decode("ascii", errors="replace").strip()

    header_lines = [line.strip() for line in header_text.splitlines() if line.strip()]
    magic = header_lines[0] if header_lines else ""
    if not magic.startswith("#?RADIANCE") and not magic.startswith("#?RGBE"):
        raise ValueError(f"{path.name}: unexpected Radiance magic {magic!r}")

    hdr_format = None
    exposure = None
    for line in header_lines[1:]:
        if line.startswith("FORMAT="):
            hdr_format = line.split("=", 1)[1].strip()
        elif line.startswith("EXPOSURE="):
            try:
                exposure = float(line.split("=", 1)[1].strip())
            except ValueError:
                exposure = None

    m = re.search(r"[-+]Y\s+(\d+)\s+[-+]X\s+(\d+)", res_line)
    height = int(m.group(1)) if m else None
    width = int(m.group(2)) if m else None

    catalog = ASSET_CATALOG.get(path.name, {})
    return {
        "file": path.name,
        "format": "hdr",
        "role": catalog.get("role", "hdri"),
        "size_bytes": size_bytes,
        "size_mb": round(size_bytes / (1024 * 1024), 4),
        "within_3mb_limit": size_bytes <= 3 * 1024 * 1024,
        "within_6mb_limit": size_bytes <= 6 * 1024 * 1024,
        "sha256": sha256_file(path),
        "radiance_magic": magic,
        "radiance_format": hdr_format,
        "exposure": exposure,
        "resolution_line": res_line,
        "width": width,
        "height": height,
        "provenance": catalog,
    }


def main() -> int:
    script_dir = Path(__file__).resolve().parent
    assets_dir = script_dir / "assets"
    if not assets_dir.is_dir():
        print(f"ERROR: assets directory not found: {assets_dir}", file=sys.stderr)
        return 1

    glb_files = sorted(assets_dir.glob("*.glb"))
    hdr_files = sorted(assets_dir.glob("*.hdr"))

    characters: list[dict[str, Any]] = []
    props: list[dict[str, Any]] = []
    other_glbs: list[dict[str, Any]] = []
    hdris: list[dict[str, Any]] = []

    for glb_path in glb_files:
        info = inspect_glb(glb_path)
        if info["role"] == "character":
            characters.append(info)
        elif info["role"] == "prop":
            props.append(info)
        else:
            other_glbs.append(info)

    for hdr_path in hdr_files:
        hdris.append(inspect_hdr(hdr_path))

    all_assets = characters + props + other_glbs + hdris
    total_bytes = sum(item["size_bytes"] for item in all_assets)
    all_within_6mb = all(item["within_6mb_limit"] for item in all_assets)

    manifest: dict[str, Any] = {
        "schema_version": "1.0",
        "assets_dir": str(assets_dir),
        "summary": {
            "total_files": len(all_assets),
            "characters_count": len(characters),
            "props_count": len(props),
            "hdris_count": len(hdris),
            "total_size_bytes": total_bytes,
            "total_size_mb": round(total_bytes / (1024 * 1024), 4),
            "all_within_6mb_limit": all_within_6mb,
        },
        "characters": characters,
        "props": props,
        "hdris": hdris,
    }
    if other_glbs:
        manifest["other_glbs"] = other_glbs

    manifest_path = assets_dir / "MANIFEST.json"
    manifest_path.write_text(
        json.dumps(manifest, indent=2, ensure_ascii=True) + "\n",
        encoding="utf-8",
    )

    # Print human-readable audit table
    print(f"Wrote manifest: {manifest_path}")
    print(
        f"Total assets: {len(all_assets)} "
        f"({len(characters)} characters, {len(props)} props, {len(hdris)} HDRIs), "
        f"total size: {manifest['summary']['total_size_mb']:.3f} MB, "
        f"all <= 6 MB: {all_within_6mb}"
    )
    print("")
    for item in characters + props + other_glbs:
        print(
            f"[GLB/{item['role'].upper()}] {item['file']} | "
            f"{item['size_mb']:.3f} MB | "
            f"meshes={item['meshes_count']} prims={item['primitives_count']} "
            f"tris(unique={item['triangles_unique_meshes']}, scene={item['triangles_instanced_scene']}) | "
            f"skins={item['skins_count']} joints={item['joints_count']} | "
            f"anims={item['animations_count']} | "
            f"exts={item['extensions_used']}"
        )
        if item["morph_target_names"]:
            print(f"  morph_targets: {', '.join(item['morph_target_names'])}")
        for anim in item["animations"]:
            print(
                f"  - {anim['name']}: {anim['duration_sec']:.4f}s "
                f"(min={anim['min_time_sec']:.4f}s, max={anim['max_time_sec']:.4f}s, "
                f"channels={anim['channels']}, keyframes={anim['keyframes_read']})"
            )
    for item in hdris:
        print(
            f"[HDRI] {item['file']} | {item['size_mb']:.3f} MB | "
            f"{item['width']}x{item['height']} | format={item['radiance_format']} | "
            f"slug={item['provenance'].get('slug')} | license={item['provenance'].get('license')}"
        )

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
