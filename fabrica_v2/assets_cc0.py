#!/usr/bin/env python3
"""
Gerenciador e downloader deterministico de assets 3D gratuitos CC0 (HDRI, PBR e GLB/GLTF)
para episodios 2D-em-3D do canal.

Recursos principais:
- Consulta dinamica na API oficial do Poly Haven (https://api.polyhaven.com/)
  com cache local idempotente de metadados e binarios + validacao MD5.
- Suporte a modelos 3D tanto via Poly Haven (gltf + arquivos include com MD5)
  quanto via URL direta .glb/.gltf verificada.
- Copia ou link sob demanda do cache para <episodio_dir>/assets_cc0/.
- Geracao automatica e idempotente de:
  - <episodio_dir>/assets_cc0/pbr/<id>/manifest_pbr.json
  - <episodio_dir>/assets_cc0/glb/<id>/manifest_glb.json
  - <episodio_dir>/assets_cc0/manifest_assets.json
  - <episodio_dir>/CREDITOS.md
- Suporte a --offline-ok para degradacao limpa sem falha fatal quando offline.

Exemplos de uso:
  python3 fabrica_v2/assets_cc0.py --listar
  python3 fabrica_v2/assets_cc0.py --episodio-dir testes_threejs/meu_ep \\
      --hdri dia_claro_puresky --pbr asfalto_rua concreto_calcada --glb placa_piso_molhado
"""
from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import json
import os
import pathlib
import re
import shutil
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Any

USER_AGENT = "gps-canal-dark-cc0-loader/1.0"
DEFAULT_API_BASE = "https://api.polyhaven.com"
DEFAULT_CACHE_DIR = pathlib.Path.home() / ".cache" / "gps_canal_dark_cc0"
DEFAULT_CATALOG_PATH = pathlib.Path(__file__).resolve().parent / "catalogo_cc0.json"
DEFAULT_LICENSE = "CC0 1.0 Universal"

REQUEST_TIMEOUT_S = 30
RETRY_ATTEMPTS = 3
RETRY_BACKOFF_BASE_S = 1.0

PBR_MAP_SPECS: list[tuple[str, tuple[str, ...]]] = [
    ("diffuse", ("Diffuse", "diffuse", "col", "albedo")),
    ("roughness", ("Rough", "rough", "arm", "rough_ao")),
    ("normal", ("nor_gl", "Normal", "normal", "nor_dx")),
    ("bump", ("Bump", "bump", "Displacement", "displacement", "disp")),
    ("metalness", ("Metal", "metal", "metalness")),
]

PBR_FORMAT_PRIORITY = ("jpg", "png")


class CC0AssetError(RuntimeError):
    """Erro operacional ao resolver ou baixar um asset CC0."""


class CC0NetworkError(CC0AssetError):
    """Erro de rede ou HTTP ao acessar a API ou CDN de assets CC0."""


def _utc_now_iso() -> str:
    return dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def _sanitize_id(raw: str) -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9._-]+", "_", raw.strip())
    cleaned = cleaned.strip("._-")
    return cleaned or "asset_cc0"


def _expand_cli_items(values: list[str] | None) -> list[str]:
    if not values:
        return []
    out: list[str] = []
    for item in values:
        for part in item.split(","):
            s = part.strip()
            if s and s not in out:
                out.append(s)
    return out


def resolve_cache_dir(cache_dir: str | pathlib.Path | None = None) -> pathlib.Path:
    if cache_dir:
        return pathlib.Path(cache_dir).expanduser().resolve()
    env_dir = os.environ.get("CC0_CACHE_DIR", "").strip()
    if env_dir:
        return pathlib.Path(env_dir).expanduser().resolve()
    return DEFAULT_CACHE_DIR.expanduser().resolve()


def compute_md5(path: pathlib.Path) -> str:
    h = hashlib.md5()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1024 * 256), b""):
            h.update(chunk)
    return h.hexdigest()


def load_catalog(catalog_path: str | pathlib.Path | None = None) -> dict[str, Any]:
    path = pathlib.Path(catalog_path) if catalog_path else DEFAULT_CATALOG_PATH
    with path.open("r", encoding="utf-8") as fh:
        return json.load(fh)


def _catalog_entries_by_type(catalog: dict[str, Any], tipo: str) -> list[dict[str, Any]]:
    key_map = {
        "hdri": "hdris",
        "pbr": "texturas_pbr",
        "glb": "modelos_glb",
    }
    return list(catalog.get(key_map[tipo], []))


def find_catalog_entry(catalog: dict[str, Any], tipo: str, query: str) -> dict[str, Any] | None:
    q_lower = query.strip().lower()
    for entry in _catalog_entries_by_type(catalog, tipo):
        if entry.get("id", "").lower() == q_lower:
            return entry
        if entry.get("slug_polyhaven", "").lower() == q_lower:
            return entry
    return None


def _api_base() -> str:
    return os.environ.get("CC0_API_BASE", DEFAULT_API_BASE).rstrip("/")


def _http_get_bytes(url: str, timeout: int = REQUEST_TIMEOUT_S) -> bytes:
    last_exc: Exception | None = None
    for attempt in range(1, RETRY_ATTEMPTS + 1):
        req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return resp.read()
        except urllib.error.HTTPError as exc:
            last_exc = exc
            if exc.code in (429, 500, 502, 503, 504) and attempt < RETRY_ATTEMPTS:
                time.sleep(RETRY_BACKOFF_BASE_S * (2 ** (attempt - 1)))
                continue
            raise CC0NetworkError(f"HTTP {exc.code} ao acessar {url}: {exc.reason}") from exc
        except (urllib.error.URLError, TimeoutError, OSError) as exc:
            last_exc = exc
            if attempt < RETRY_ATTEMPTS:
                time.sleep(RETRY_BACKOFF_BASE_S * (2 ** (attempt - 1)))
                continue
            raise CC0NetworkError(f"Falha de rede ao acessar {url}: {exc}") from exc
    raise CC0NetworkError(f"Falha de rede ao acessar {url}: {last_exc}")


def _fetch_polyhaven_json(
    endpoint: str,
    slug: str,
    cache_dir: pathlib.Path,
    *,
    force_refresh: bool = False,
    cache_only: bool = False,
) -> dict[str, Any]:
    meta_dir = cache_dir / "meta"
    meta_dir.mkdir(parents=True, exist_ok=True)
    safe_slug = _sanitize_id(slug)
    meta_file = meta_dir / f"{safe_slug}_{endpoint}.json"

    if not force_refresh and meta_file.is_file() and meta_file.stat().st_size > 0:
        try:
            with meta_file.open("r", encoding="utf-8") as fh:
                return json.load(fh)
        except (OSError, json.JSONDecodeError):
            pass

    if cache_only:
        raise CC0NetworkError(
            f"Metadados '{endpoint}/{slug}' ausentes no cache local em modo somente-cache."
        )

    url = f"{_api_base()}/{endpoint}/{urllib.parse.quote(slug, safe='')}"
    raw = _http_get_bytes(url)
    try:
        parsed = json.loads(raw.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise CC0AssetError(f"Resposta JSON invalida de {url}: {exc}") from exc

    if not isinstance(parsed, dict) or not parsed:
        raise CC0AssetError(f"Asset '{slug}' nao retornou metadados validos em {url}.")

    tmp = meta_file.with_suffix(".json.tmp")
    with tmp.open("w", encoding="utf-8") as fh:
        json.dump(parsed, fh, ensure_ascii=False, indent=2)
    os.replace(tmp, meta_file)
    return parsed


def _download_cached_file(
    url: str,
    cache_path: pathlib.Path,
    stats: dict[str, int],
    *,
    expected_md5: str | None = None,
    cache_only: bool = False,
) -> tuple[pathlib.Path, str, int, bool]:
    """
    Garante o arquivo no cache com validacao MD5 (quando informada pela API).
    Retorna (cache_path, actual_md5, size_bytes, from_cache).
    """
    cache_path.parent.mkdir(parents=True, exist_ok=True)
    if cache_path.is_file() and cache_path.stat().st_size > 0:
        actual_md5 = compute_md5(cache_path)
        if not expected_md5 or actual_md5.lower() == expected_md5.lower():
            stats["hits_cache"] += 1
            return cache_path, actual_md5, cache_path.stat().st_size, True

    if cache_only:
        raise CC0NetworkError(
            f"Arquivo ausente no cache local (modo somente-cache): {cache_path.name}"
        )

    last_exc: Exception | None = None
    tmp_path = cache_path.with_name(cache_path.name + ".tmp")

    for attempt in range(1, RETRY_ATTEMPTS + 1):
        req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
        try:
            h = hashlib.md5()
            total = 0
            with urllib.request.urlopen(req, timeout=REQUEST_TIMEOUT_S) as resp:
                with tmp_path.open("wb") as out_fh:
                    while True:
                        chunk = resp.read(1024 * 256)
                        if not chunk:
                            break
                        out_fh.write(chunk)
                        h.update(chunk)
                        total += len(chunk)

            if total <= 0:
                raise CC0AssetError(f"Download retornou 0 bytes: {url}")

            actual_md5 = h.hexdigest()
            if expected_md5 and actual_md5.lower() != expected_md5.lower():
                raise CC0AssetError(
                    f"MD5 divergente para {url}: esperado {expected_md5}, obtido {actual_md5}"
                )

            os.replace(tmp_path, cache_path)
            stats["downloads_rede"] += 1
            return cache_path, actual_md5, total, False

        except urllib.error.HTTPError as exc:
            last_exc = exc
            if tmp_path.exists():
                tmp_path.unlink(missing_ok=True)
            if exc.code in (429, 500, 502, 503, 504) and attempt < RETRY_ATTEMPTS:
                time.sleep(RETRY_BACKOFF_BASE_S * (2 ** (attempt - 1)))
                continue
            raise CC0NetworkError(f"HTTP {exc.code} ao baixar {url}: {exc.reason}") from exc
        except (urllib.error.URLError, TimeoutError, OSError) as exc:
            last_exc = exc
            if tmp_path.exists():
                tmp_path.unlink(missing_ok=True)
            if attempt < RETRY_ATTEMPTS:
                time.sleep(RETRY_BACKOFF_BASE_S * (2 ** (attempt - 1)))
                continue
            raise CC0NetworkError(f"Falha de rede ao baixar {url}: {exc}") from exc
        except Exception:
            if tmp_path.exists():
                tmp_path.unlink(missing_ok=True)
            raise

    raise CC0NetworkError(f"Falha ao baixar {url}: {last_exc}")


def _sync_to_episode(
    src_cache: pathlib.Path,
    dst_episode: pathlib.Path,
    *,
    expected_md5: str | None = None,
    link_mode: str = "copy",
) -> pathlib.Path:
    dst_episode.parent.mkdir(parents=True, exist_ok=True)

    if link_mode == "symlink":
        if dst_episode.is_symlink() and dst_episode.resolve() == src_cache.resolve():
            return dst_episode
        if dst_episode.exists() or dst_episode.is_symlink():
            dst_episode.unlink()
        os.symlink(src_cache, dst_episode)
        return dst_episode

    if dst_episode.is_file() and not dst_episode.is_symlink():
        if dst_episode.stat().st_size == src_cache.stat().st_size:
            if not expected_md5 or compute_md5(dst_episode).lower() == expected_md5.lower():
                return dst_episode

    if dst_episode.exists() or dst_episode.is_symlink():
        dst_episode.unlink()

    if link_mode == "hardlink":
        try:
            os.link(src_cache, dst_episode)
            return dst_episode
        except OSError:
            pass

    shutil.copy2(src_cache, dst_episode)
    return dst_episode


def _safe_subpath(base_dir: pathlib.Path, rel_path: str) -> pathlib.Path:
    cleaned = rel_path.replace("\\", "/").lstrip("/")
    candidate = (base_dir / cleaned).resolve()
    base_resolved = base_dir.resolve()
    if base_resolved != candidate and base_resolved not in candidate.parents:
        raise CC0AssetError(f"Caminho relativo inseguro bloqueado: {rel_path}")
    return candidate


def _extract_authors(info: dict[str, Any], catalog_entry: dict[str, Any] | None) -> str:
    authors_obj = info.get("authors")
    if isinstance(authors_obj, dict) and authors_obj:
        return ", ".join(str(name).strip() for name in authors_obj.keys() if str(name).strip())
    if isinstance(authors_obj, list) and authors_obj:
        return ", ".join(str(name).strip() for name in authors_obj if str(name).strip())
    if catalog_entry and catalog_entry.get("autor"):
        return str(catalog_entry["autor"])
    return "Poly Haven Community"


def _resolution_order(requested: str, extras: tuple[str, ...]) -> list[str]:
    order: list[str] = []
    for item in (requested, *extras):
        if item and item not in order:
            order.append(item)
    return order


def _url_filename(url: str, fallback_name: str) -> str:
    parsed = urllib.parse.urlparse(url)
    name = pathlib.PurePosixPath(parsed.path).name
    return name or fallback_name


def fetch_hdri(
    spec: str,
    episodio_dir: pathlib.Path,
    cache_dir: pathlib.Path,
    catalog: dict[str, Any],
    stats: dict[str, int],
    *,
    resolucao: str = "1k",
    link_mode: str = "copy",
    force_refresh: bool = False,
    cache_only: bool = False,
) -> dict[str, Any]:
    entry = find_catalog_entry(catalog, "hdri", spec)
    asset_id = _sanitize_id(entry["id"] if entry else spec)
    slug = entry["slug_polyhaven"] if entry else spec.strip()
    url_origem = entry["url_origem"] if entry else f"https://polyhaven.com/a/{slug}"
    licenca = entry.get("licenca", DEFAULT_LICENSE) if entry else DEFAULT_LICENSE

    info = _fetch_polyhaven_json(
        "info", slug, cache_dir, force_refresh=force_refresh, cache_only=cache_only
    )
    files = _fetch_polyhaven_json(
        "files", slug, cache_dir, force_refresh=force_refresh, cache_only=cache_only
    )

    hdri_tree = files.get("hdri")
    if not isinstance(hdri_tree, dict):
        raise CC0AssetError(f"Asset '{slug}' nao possui secao 'hdri' na Poly Haven API.")

    chosen_res = None
    chosen_obj = None
    for res in _resolution_order(resolucao, ("1k", "2k", "4k")):
        res_block = hdri_tree.get(res)
        if isinstance(res_block, dict) and isinstance(res_block.get("hdr"), dict):
            chosen_res = res
            chosen_obj = res_block["hdr"]
            break

    if not chosen_obj or not chosen_obj.get("url"):
        raise CC0AssetError(f"HDRI '{slug}' sem arquivo .hdr disponivel em 1k/2k/4k.")

    url = str(chosen_obj["url"])
    expected_md5 = chosen_obj.get("md5")
    filename = _url_filename(url, f"{slug}_{chosen_res}.hdr")

    cache_path = cache_dir / "hdri" / _sanitize_id(slug) / chosen_res / filename
    _, actual_md5, size_bytes, from_cache = _download_cached_file(
        url,
        cache_path,
        stats,
        expected_md5=expected_md5,
        cache_only=cache_only,
    )

    ep_rel = pathlib.PurePosixPath("assets_cc0") / "hdri" / asset_id / filename
    dst_path = episodio_dir / ep_rel
    _sync_to_episode(cache_path, dst_path, expected_md5=actual_md5, link_mode=link_mode)

    autor = _extract_authors(info, entry)
    return {
        "id": asset_id,
        "tipo": "hdri",
        "slug": slug,
        "nome": str(info.get("name") or asset_id),
        "resolucao": chosen_res,
        "arquivo": ep_rel.as_posix(),
        "arquivos": [ep_rel.as_posix()],
        "bytes": size_bytes,
        "md5": actual_md5,
        "md5_verificado": bool(expected_md5),
        "origem_cache": from_cache,
        "disponivel": True,
        "status": "ok",
        "autor": autor,
        "licenca": licenca,
        "url_origem": url_origem,
    }


def fetch_pbr(
    spec: str,
    episodio_dir: pathlib.Path,
    cache_dir: pathlib.Path,
    catalog: dict[str, Any],
    stats: dict[str, int],
    *,
    resolucao: str = "1k",
    link_mode: str = "copy",
    force_refresh: bool = False,
    cache_only: bool = False,
) -> dict[str, Any]:
    entry = find_catalog_entry(catalog, "pbr", spec)
    asset_id = _sanitize_id(entry["id"] if entry else spec)
    slug = entry["slug_polyhaven"] if entry else spec.strip()
    url_origem = entry["url_origem"] if entry else f"https://polyhaven.com/a/{slug}"
    licenca = entry.get("licenca", DEFAULT_LICENSE) if entry else DEFAULT_LICENSE

    info = _fetch_polyhaven_json(
        "info", slug, cache_dir, force_refresh=force_refresh, cache_only=cache_only
    )
    files = _fetch_polyhaven_json(
        "files", slug, cache_dir, force_refresh=force_refresh, cache_only=cache_only
    )

    res_candidates = _resolution_order(resolucao, ("1k", "2k"))
    ep_tex_dir = episodio_dir / "assets_cc0" / "pbr" / asset_id
    ep_tex_dir.mkdir(parents=True, exist_ok=True)

    manifest_maps: dict[str, str | None] = {
        "diffuse": None,
        "roughness": None,
        "normal": None,
        "bump": None,
        "metalness": None,
    }
    source_keys: dict[str, str] = {}
    md5_map: dict[str, str] = {}
    ep_files_rel: list[str] = []
    total_bytes = 0
    all_from_cache = True
    resolved_res = resolucao
    roughness_is_arm = False
    normal_space = "gl"

    for slot, api_keys in PBR_MAP_SPECS:
        selected_key = None
        selected_res = None
        selected_obj = None

        for api_key in api_keys:
            map_block = files.get(api_key)
            if not isinstance(map_block, dict):
                continue
            for res in res_candidates:
                res_block = map_block.get(res)
                if not isinstance(res_block, dict):
                    continue
                for fmt in PBR_FORMAT_PRIORITY:
                    fmt_obj = res_block.get(fmt)
                    if isinstance(fmt_obj, dict) and fmt_obj.get("url"):
                        selected_key = api_key
                        selected_res = res
                        selected_obj = fmt_obj
                        break
                if selected_obj:
                    break
            if selected_obj:
                break

        if not selected_obj:
            continue

        url = str(selected_obj["url"])
        expected_md5 = selected_obj.get("md5")
        filename = _url_filename(url, f"{slug}_{slot}_{selected_res}.jpg")
        cache_path = cache_dir / "pbr" / _sanitize_id(slug) / str(selected_res) / filename

        _, actual_md5, size_bytes, from_cache = _download_cached_file(
            url,
            cache_path,
            stats,
            expected_md5=expected_md5,
            cache_only=cache_only,
        )
        all_from_cache = all_from_cache and from_cache
        total_bytes += size_bytes
        resolved_res = str(selected_res)

        dst_path = ep_tex_dir / filename
        _sync_to_episode(cache_path, dst_path, expected_md5=actual_md5, link_mode=link_mode)

        manifest_maps[slot] = filename
        source_keys[slot] = str(selected_key)
        md5_map[filename] = actual_md5
        ep_files_rel.append(
            (pathlib.PurePosixPath("assets_cc0") / "pbr" / asset_id / filename).as_posix()
        )

        if slot == "roughness" and str(selected_key).lower() == "arm":
            roughness_is_arm = True
        if slot == "normal" and str(selected_key).lower() == "nor_dx":
            normal_space = "dx"

    if not manifest_maps["diffuse"]:
        raise CC0AssetError(f"Textura PBR '{slug}' nao possui mapa Diffuse em JPEG/PNG.")

    autor = _extract_authors(info, entry)
    manifest_pbr = {
        "versao": "1.0",
        "id": asset_id,
        "slug": slug,
        "nome": str(info.get("name") or asset_id),
        "resolucao": resolved_res,
        "diffuse": manifest_maps["diffuse"],
        "roughness": manifest_maps["roughness"],
        "normal": manifest_maps["normal"],
        "bump": manifest_maps["bump"],
        "metalness": manifest_maps["metalness"],
        "roughness_is_arm": roughness_is_arm,
        "normal_space": normal_space,
        "mapas_origem": source_keys,
        "md5": md5_map,
        "autor": autor,
        "licenca": licenca,
        "url_origem": url_origem,
    }
    manifest_pbr_path = ep_tex_dir / "manifest_pbr.json"
    with manifest_pbr_path.open("w", encoding="utf-8") as fh:
        json.dump(manifest_pbr, fh, ensure_ascii=False, indent=2)

    ep_dir_rel = (pathlib.PurePosixPath("assets_cc0") / "pbr" / asset_id).as_posix()
    manifest_rel = (
        pathlib.PurePosixPath("assets_cc0") / "pbr" / asset_id / "manifest_pbr.json"
    ).as_posix()

    return {
        "id": asset_id,
        "tipo": "pbr",
        "slug": slug,
        "nome": str(info.get("name") or asset_id),
        "resolucao": resolved_res,
        "diretorio": ep_dir_rel,
        "manifest_pbr": manifest_rel,
        "mapas": manifest_maps,
        "arquivos": ep_files_rel,
        "bytes": total_bytes,
        "md5": md5_map,
        "md5_verificado": True,
        "origem_cache": all_from_cache,
        "disponivel": True,
        "status": "ok",
        "autor": autor,
        "licenca": licenca,
        "url_origem": url_origem,
    }


def _fetch_glb_direct_url(
    url: str,
    asset_id: str,
    episodio_dir: pathlib.Path,
    cache_dir: pathlib.Path,
    stats: dict[str, int],
    *,
    expected_md5: str | None = None,
    autor: str = "Autor informado na origem CC0",
    licenca: str = DEFAULT_LICENSE,
    url_origem: str | None = None,
    link_mode: str = "copy",
    cache_only: bool = False,
) -> dict[str, Any]:
    filename = _url_filename(url, f"{asset_id}.glb")
    url_hash = hashlib.md5(url.encode("utf-8")).hexdigest()[:10]
    cache_path = cache_dir / "direct" / f"{url_hash}_{filename}"

    _, actual_md5, size_bytes, from_cache = _download_cached_file(
        url,
        cache_path,
        stats,
        expected_md5=expected_md5,
        cache_only=cache_only,
    )

    ep_mod_dir = episodio_dir / "assets_cc0" / "glb" / asset_id
    dst_path = ep_mod_dir / filename
    _sync_to_episode(cache_path, dst_path, expected_md5=actual_md5, link_mode=link_mode)

    ep_file_rel = (pathlib.PurePosixPath("assets_cc0") / "glb" / asset_id / filename).as_posix()
    manifest_glb = {
        "versao": "1.0",
        "id": asset_id,
        "formato": "glb_direto",
        "entrada": filename,
        "arquivos": [filename],
        "md5": {filename: actual_md5},
        "autor": autor,
        "licenca": licenca,
        "url_origem": url_origem or url,
    }
    with (ep_mod_dir / "manifest_glb.json").open("w", encoding="utf-8") as fh:
        json.dump(manifest_glb, fh, ensure_ascii=False, indent=2)

    return {
        "id": asset_id,
        "tipo": "glb",
        "slug": asset_id,
        "nome": asset_id,
        "resolucao": "direto",
        "formato": "glb",
        "diretorio": (pathlib.PurePosixPath("assets_cc0") / "glb" / asset_id).as_posix(),
        "arquivo": ep_file_rel,
        "arquivos": [ep_file_rel],
        "bytes": size_bytes,
        "md5": {filename: actual_md5},
        "md5_verificado": bool(expected_md5),
        "origem_cache": from_cache,
        "disponivel": True,
        "status": "ok",
        "autor": autor,
        "licenca": licenca,
        "url_origem": url_origem or url,
    }


def fetch_glb(
    spec: str,
    episodio_dir: pathlib.Path,
    cache_dir: pathlib.Path,
    catalog: dict[str, Any],
    stats: dict[str, int],
    *,
    resolucao: str = "1k",
    link_mode: str = "copy",
    force_refresh: bool = False,
    cache_only: bool = False,
) -> dict[str, Any]:
    if spec.startswith(("http://", "https://")):
        stem = pathlib.PurePosixPath(urllib.parse.urlparse(spec).path).stem
        asset_id = _sanitize_id(stem or "modelo_glb")
        return _fetch_glb_direct_url(
            spec,
            asset_id,
            episodio_dir,
            cache_dir,
            stats,
            link_mode=link_mode,
            cache_only=cache_only,
        )

    entry = find_catalog_entry(catalog, "glb", spec)
    asset_id = _sanitize_id(entry["id"] if entry else spec)

    if entry and entry.get("url_direta"):
        return _fetch_glb_direct_url(
            str(entry["url_direta"]),
            asset_id,
            episodio_dir,
            cache_dir,
            stats,
            expected_md5=entry.get("md5"),
            autor=str(entry.get("autor") or "CC0 Author"),
            licenca=str(entry.get("licenca") or DEFAULT_LICENSE),
            url_origem=str(entry.get("url_origem") or entry["url_direta"]),
            link_mode=link_mode,
            cache_only=cache_only,
        )

    slug = entry["slug_polyhaven"] if entry else spec.strip()
    url_origem = entry["url_origem"] if entry else f"https://polyhaven.com/a/{slug}"
    licenca = entry.get("licenca", DEFAULT_LICENSE) if entry else DEFAULT_LICENSE

    info = _fetch_polyhaven_json(
        "info", slug, cache_dir, force_refresh=force_refresh, cache_only=cache_only
    )
    files = _fetch_polyhaven_json(
        "files", slug, cache_dir, force_refresh=force_refresh, cache_only=cache_only
    )

    res_candidates = _resolution_order(resolucao, ("1k", "2k"))
    selected_fmt = None
    selected_res = None
    selected_obj = None

    for fmt_key in ("glb", "gltf"):
        tree = files.get(fmt_key)
        if not isinstance(tree, dict):
            continue
        for res in res_candidates:
            res_block = tree.get(res)
            if not isinstance(res_block, dict):
                continue
            obj = res_block.get(fmt_key)
            if isinstance(obj, dict) and obj.get("url"):
                selected_fmt = fmt_key
                selected_res = res
                selected_obj = obj
                break
        if selected_obj:
            break

    if not selected_obj or not selected_fmt or not selected_res:
        raise CC0AssetError(f"Modelo '{slug}' sem arquivo glb/gltf disponivel em 1k/2k.")

    main_url = str(selected_obj["url"])
    main_md5 = selected_obj.get("md5")
    main_filename = _url_filename(main_url, f"{slug}_{selected_res}.{selected_fmt}")

    cache_mod_dir = cache_dir / "glb" / _sanitize_id(slug) / selected_res
    ep_mod_dir = episodio_dir / "assets_cc0" / "glb" / asset_id
    ep_mod_dir.mkdir(parents=True, exist_ok=True)

    main_cache_path = cache_mod_dir / main_filename
    _, actual_main_md5, main_size, from_cache = _download_cached_file(
        main_url,
        main_cache_path,
        stats,
        expected_md5=main_md5,
        cache_only=cache_only,
    )
    _sync_to_episode(
        main_cache_path,
        ep_mod_dir / main_filename,
        expected_md5=actual_main_md5,
        link_mode=link_mode,
    )

    total_bytes = main_size
    all_from_cache = from_cache
    md5_map: dict[str, str] = {main_filename: actual_main_md5}
    rel_inside_model: list[str] = [main_filename]
    ep_files_rel: list[str] = [
        (pathlib.PurePosixPath("assets_cc0") / "glb" / asset_id / main_filename).as_posix()
    ]

    includes = selected_obj.get("include")
    if isinstance(includes, dict):
        for rel_inc, inc_info in sorted(includes.items()):
            if not isinstance(inc_info, dict) or not inc_info.get("url"):
                continue
            inc_url = str(inc_info["url"])
            inc_expected_md5 = inc_info.get("md5")
            inc_cache_path = _safe_subpath(cache_mod_dir, rel_inc)
            inc_ep_path = _safe_subpath(ep_mod_dir, rel_inc)

            _, inc_md5, inc_size, inc_from_cache = _download_cached_file(
                inc_url,
                inc_cache_path,
                stats,
                expected_md5=inc_expected_md5,
                cache_only=cache_only,
            )
            _sync_to_episode(
                inc_cache_path,
                inc_ep_path,
                expected_md5=inc_md5,
                link_mode=link_mode,
            )
            total_bytes += inc_size
            all_from_cache = all_from_cache and inc_from_cache
            norm_rel = rel_inc.replace("\\", "/").lstrip("/")
            md5_map[norm_rel] = inc_md5
            rel_inside_model.append(norm_rel)
            ep_files_rel.append(
                (pathlib.PurePosixPath("assets_cc0") / "glb" / asset_id / norm_rel).as_posix()
            )

    autor = _extract_authors(info, entry)
    manifest_glb = {
        "versao": "1.0",
        "id": asset_id,
        "slug": slug,
        "nome": str(info.get("name") or asset_id),
        "resolucao": selected_res,
        "formato": selected_fmt,
        "entrada": main_filename,
        "arquivos": rel_inside_model,
        "md5": md5_map,
        "autor": autor,
        "licenca": licenca,
        "url_origem": url_origem,
    }
    with (ep_mod_dir / "manifest_glb.json").open("w", encoding="utf-8") as fh:
        json.dump(manifest_glb, fh, ensure_ascii=False, indent=2)

    return {
        "id": asset_id,
        "tipo": "glb",
        "slug": slug,
        "nome": str(info.get("name") or asset_id),
        "resolucao": selected_res,
        "formato": selected_fmt,
        "diretorio": (pathlib.PurePosixPath("assets_cc0") / "glb" / asset_id).as_posix(),
        "manifest_glb": (
            pathlib.PurePosixPath("assets_cc0") / "glb" / asset_id / "manifest_glb.json"
        ).as_posix(),
        "arquivo": ep_files_rel[0],
        "arquivos": ep_files_rel,
        "bytes": total_bytes,
        "md5": md5_map,
        "md5_verificado": True,
        "origem_cache": all_from_cache,
        "disponivel": True,
        "status": "ok",
        "autor": autor,
        "licenca": licenca,
        "url_origem": url_origem,
    }


def _offline_fallback_record(
    tipo: str,
    spec: str,
    catalog: dict[str, Any],
    resolucao: str,
    reason: str,
) -> dict[str, Any]:
    entry = find_catalog_entry(catalog, tipo, spec)
    asset_id = _sanitize_id(entry["id"] if entry else spec)
    slug = entry["slug_polyhaven"] if entry and entry.get("slug_polyhaven") else spec.strip()
    url_origem = (
        entry["url_origem"]
        if entry and entry.get("url_origem")
        else (spec if spec.startswith(("http://", "https://")) else f"https://polyhaven.com/a/{slug}")
    )
    return {
        "id": asset_id,
        "tipo": tipo,
        "slug": slug,
        "resolucao": resolucao,
        "arquivo": None,
        "arquivos": [],
        "bytes": 0,
        "md5": None,
        "md5_verificado": False,
        "origem_cache": False,
        "disponivel": False,
        "status": "offline_fallback",
        "motivo_fallback": reason,
        "autor": str(entry.get("autor")) if entry and entry.get("autor") else "N/A (offline)",
        "licenca": str(entry.get("licenca", DEFAULT_LICENSE)) if entry else DEFAULT_LICENSE,
        "url_origem": url_origem,
    }


def update_manifest_assets(
    episodio_dir: pathlib.Path,
    records: list[dict[str, Any]],
    stats: dict[str, int],
) -> tuple[pathlib.Path, dict[str, Any]]:
    assets_root = episodio_dir / "assets_cc0"
    assets_root.mkdir(parents=True, exist_ok=True)
    manifest_path = assets_root / "manifest_assets.json"

    existing: dict[str, Any] = {}
    if manifest_path.is_file():
        try:
            with manifest_path.open("r", encoding="utf-8") as fh:
                existing = json.load(fh)
        except (OSError, json.JSONDecodeError):
            existing = {}

    merged: dict[str, Any] = {
        "versao_schema": "1.0",
        "atualizado_em": _utc_now_iso(),
        "hdri": dict(existing.get("hdri", {})) if isinstance(existing.get("hdri"), dict) else {},
        "pbr": dict(existing.get("pbr", {})) if isinstance(existing.get("pbr"), dict) else {},
        "glb": dict(existing.get("glb", {})) if isinstance(existing.get("glb"), dict) else {},
        "estatisticas_execucao": dict(stats),
    }

    for rec in records:
        tipo = rec["tipo"]
        aid = rec["id"]
        # Evita sobrescrever um asset ja baixado localmente por um fallback offline vazio.
        prev = merged[tipo].get(aid)
        if (
            prev
            and prev.get("disponivel") is True
            and rec.get("disponivel") is False
            and rec.get("status") == "offline_fallback"
        ):
            continue
        merged[tipo][aid] = rec

    # Ordena chaves para garantir saida deterministica e idempotente.
    for bucket in ("hdri", "pbr", "glb"):
        merged[bucket] = dict(sorted(merged[bucket].items(), key=lambda kv: kv[0]))

    tmp = manifest_path.with_suffix(".json.tmp")
    with tmp.open("w", encoding="utf-8") as fh:
        json.dump(merged, fh, ensure_ascii=False, indent=2)
    os.replace(tmp, manifest_path)
    return manifest_path, merged


def _md_escape(text: str) -> str:
    return text.replace("|", "\\|").replace("\n", " ").strip()


def update_credits_md(episodio_dir: pathlib.Path, manifest: dict[str, Any]) -> pathlib.Path:
    credits_path = episodio_dir / "CREDITOS.md"
    rows: list[tuple[str, str, str, str, str, str]] = []

    type_labels = (("hdri", "HDRI"), ("pbr", "PBR"), ("glb", "GLB/GLTF"))
    for bucket, label in type_labels:
        items = manifest.get(bucket, {})
        if not isinstance(items, dict):
            continue
        for asset_id in sorted(items.keys()):
            rec = items[asset_id]
            if not isinstance(rec, dict):
                continue
            autor = _md_escape(str(rec.get("autor") or "Desconhecido"))
            licenca = _md_escape(str(rec.get("licenca") or DEFAULT_LICENSE))
            resolucao = _md_escape(str(rec.get("resolucao") or "1k"))
            url_origem = _md_escape(str(rec.get("url_origem") or ""))

            arquivos = rec.get("arquivos") or []
            if rec.get("disponivel") and arquivos:
                if len(arquivos) == 1:
                    loc_info = f"{resolucao}: `{arquivos[0]}`"
                else:
                    base_dir = rec.get("diretorio") or f"assets_cc0/{bucket}/{asset_id}"
                    loc_info = f"{resolucao}: `{base_dir}/` ({len(arquivos)} arquivos)"
            else:
                loc_info = f"{resolucao}: fallback offline (nao baixado)"

            rows.append(
                (
                    _md_escape(asset_id),
                    label,
                    autor,
                    licenca,
                    _md_escape(loc_info),
                    url_origem,
                )
            )

    lines = [
        "# Creditos de Assets 3D CC0",
        "",
        "Arquivo gerado automaticamente por `fabrica_v2/assets_cc0.py`.",
        "Todos os assets abaixo utilizam licenca CC0 1.0 Universal (dominio publico).",
        "Os arquivos binarios permanecem fora do versionamento Git e sao sincronizados sob demanda a partir do cache local.",
        "",
        "| Asset ID | Tipo | Autor(es) | Licenca | Resolucao / Arquivos Locais | URL de Origem |",
        "| --- | --- | --- | --- | --- | --- |",
    ]
    if rows:
        for aid, label, autor, licenca, loc_info, url_origem in rows:
            lines.append(
                f"| `{aid}` | {label} | {autor} | {licenca} | {loc_info} | {url_origem} |"
            )
    else:
        lines.append("| (nenhum) | - | - | - | Nenhum asset CC0 configurado | - |")
    lines.append("")

    content = "\n".join(lines)
    tmp = credits_path.with_suffix(".md.tmp")
    tmp.write_text(content, encoding="utf-8")
    os.replace(tmp, credits_path)
    return credits_path


def prepare_episode_assets(
    episodio_dir: str | pathlib.Path,
    *,
    hdris: list[str] | None = None,
    pbrs: list[str] | None = None,
    glbs: list[str] | None = None,
    resolucao: str = "1k",
    cache_dir: str | pathlib.Path | None = None,
    catalog_path: str | pathlib.Path | None = None,
    offline_ok: bool = False,
    cache_only: bool = False,
    link_mode: str = "copy",
    force_refresh: bool = False,
) -> dict[str, Any]:
    ep_path = pathlib.Path(episodio_dir).expanduser().resolve()
    ep_path.mkdir(parents=True, exist_ok=True)
    cache_path = resolve_cache_dir(cache_dir)
    cache_path.mkdir(parents=True, exist_ok=True)
    catalog = load_catalog(catalog_path)

    stats = {
        "downloads_rede": 0,
        "hits_cache": 0,
        "fallbacks_offline": 0,
    }
    records: list[dict[str, Any]] = []

    jobs: list[tuple[str, str, Any]] = []
    for spec in _expand_cli_items(hdris):
        jobs.append(("hdri", spec, fetch_hdri))
    for spec in _expand_cli_items(pbrs):
        jobs.append(("pbr", spec, fetch_pbr))
    for spec in _expand_cli_items(glbs):
        jobs.append(("glb", spec, fetch_glb))

    for tipo, spec, fn in jobs:
        try:
            rec = fn(
                spec,
                ep_path,
                cache_path,
                catalog,
                stats,
                resolucao=resolucao,
                link_mode=link_mode,
                force_refresh=force_refresh,
                cache_only=cache_only,
            )
            records.append(rec)
        except (CC0AssetError, OSError) as exc:
            if not offline_ok:
                raise
            stats["fallbacks_offline"] += 1
            records.append(_offline_fallback_record(tipo, spec, catalog, resolucao, str(exc)))

    manifest_path, manifest = update_manifest_assets(ep_path, records, stats)
    credits_path = update_credits_md(ep_path, manifest)

    return {
        "episodio_dir": str(ep_path),
        "cache_dir": str(cache_path),
        "manifest_path": str(manifest_path),
        "credits_path": str(credits_path),
        "estatisticas": stats,
        "manifest": manifest,
    }


def list_catalog(
    catalog_path: str | pathlib.Path | None = None,
    tipo_filtro: str | None = None,
) -> str:
    catalog = load_catalog(catalog_path)
    sections = [
        ("hdri", "HDRIs (iluminacao e ceu)", catalog.get("hdris", [])),
        ("pbr", "Texturas PBR (materiais de superficie)", catalog.get("texturas_pbr", [])),
        ("glb", "Modelos 3D GLB/GLTF (props leves)", catalog.get("modelos_glb", [])),
    ]
    lines: list[str] = [
        f"Catalogo CC0 v{catalog.get('versao_schema', '1.0')} | Fonte: {catalog.get('fonte_principal', '')}",
        "",
    ]
    for code, title, items in sections:
        if tipo_filtro and tipo_filtro != code:
            continue
        lines.append(f"[{title}] ({len(items)} itens)")
        for item in items:
            slug = item.get("slug_polyhaven") or item.get("url_direta") or "-"
            lines.append(
                f"  - {item['id']} | slug={slug} | res={item.get('resolucao_padrao', '1k')} "
                f"| cat={item.get('categoria_cena', '-')} | autor={item.get('autor', '-')}"
            )
        lines.append("")
    return "\n".join(lines).rstrip() + "\n"


def build_arg_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Downloader e gerenciador de assets 3D gratuitos CC0 (Poly Haven API + cache local)."
    )
    parser.add_argument(
        "--listar",
        action="store_true",
        help="Lista os assets curados disponiveis em fabrica_v2/catalogo_cc0.json.",
    )
    parser.add_argument(
        "--tipo",
        choices=("hdri", "pbr", "glb"),
        default=None,
        help="Filtra o tipo ao usar --listar.",
    )
    parser.add_argument(
        "--episodio-dir",
        type=str,
        default=None,
        help="Diretorio do episodio onde serao criados assets_cc0/ e CREDITOS.md.",
    )
    parser.add_argument(
        "--hdri",
        nargs="+",
        action="extend",
        default=None,
        help="ID(s) do catalogo ou slug(s) Poly Haven de HDRI (aceita multiplos ou separados por virgula).",
    )
    parser.add_argument(
        "--pbr",
        nargs="+",
        action="extend",
        default=None,
        help="ID(s) do catalogo ou slug(s) Poly Haven de textura PBR.",
    )
    parser.add_argument(
        "--glb",
        nargs="+",
        action="extend",
        default=None,
        help="ID(s) do catalogo, slug(s) Poly Haven de modelo 3D ou URL direta .glb/.gltf.",
    )
    parser.add_argument(
        "--resolucao",
        type=str,
        default="1k",
        help="Resolucao desejada na Poly Haven API (padrao: 1k).",
    )
    parser.add_argument(
        "--cache-dir",
        type=str,
        default=None,
        help="Diretorio de cache local (padrao: CC0_CACHE_DIR ou ~/.cache/gps_canal_dark_cc0).",
    )
    parser.add_argument(
        "--catalogo",
        type=str,
        default=None,
        help="Caminho alternativo para catalogo_cc0.json.",
    )
    parser.add_argument(
        "--link-mode",
        choices=("copy", "hardlink", "symlink"),
        default="copy",
        help="Modo de materializacao do cache para o episodio (padrao: copy).",
    )
    parser.add_argument(
        "--offline-ok",
        action="store_true",
        help="Nao falha com erro fatal quando offline; grava fallback offline no manifesto.",
    )
    parser.add_argument(
        "--somente-cache",
        action="store_true",
        help="Nao acessa a rede; usa apenas arquivos ja presentes no cache local.",
    )
    parser.add_argument(
        "--forcar-atualizacao",
        action="store_true",
        help="Ignora JSONs de metadados em cache e reconsulta a Poly Haven API.",
    )
    parser.add_argument(
        "--json",
        action="store_true",
        help="Imprime resumo final em JSON no stdout.",
    )
    return parser


def main(argv: list[str] | None = None) -> int:
    parser = build_arg_parser()
    args = parser.parse_args(argv)

    if args.listar:
        sys.stdout.write(list_catalog(args.catalogo, tipo_filtro=args.tipo))
        return 0

    if not args.episodio_dir:
        parser.error("Informe --episodio-dir (ou use --listar para ver o catalogo).")

    if not (args.hdri or args.pbr or args.glb):
        parser.error("Informe pelo menos um asset via --hdri, --pbr ou --glb.")

    try:
        result = prepare_episode_assets(
            args.episodio_dir,
            hdris=args.hdri,
            pbrs=args.pbr,
            glbs=args.glb,
            resolucao=args.resolucao,
            cache_dir=args.cache_dir,
            catalog_path=args.catalogo,
            offline_ok=args.offline_ok,
            cache_only=args.somente_cache,
            link_mode=args.link_mode,
            force_refresh=args.forcar_atualizacao,
        )
    except CC0AssetError as exc:
        sys.stderr.write(f"[ERRO assets_cc0] {exc}\n")
        return 1

    if args.json:
        sys.stdout.write(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
    else:
        st = result["estatisticas"]
        print(
            f"[OK assets_cc0] episodio={result['episodio_dir']} | "
            f"downloads_rede={st['downloads_rede']} | hits_cache={st['hits_cache']} | "
            f"fallbacks_offline={st['fallbacks_offline']}"
        )
        print(f"  manifest: {result['manifest_path']}")
        print(f"  creditos: {result['credits_path']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
