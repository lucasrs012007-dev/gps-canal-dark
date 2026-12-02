#!/usr/bin/env python3
"""Reusable YouTube Shorts & Video Outlier Miner CLI (Operacao Dezembro 2026).

Features:
- Multi-query, multi-language YouTube search via yt-dlp
- Per-channel baseline calculation (median & mean views of the last 10-20 videos/Shorts)
- Strict outlier scoring: outlier_score = views / mediana_views (threshold default >= 3.0x)
- Exact metadata enrichment (upload_date, duracao_seg, channel_follower_count)
- Exports clean JSON + CSV sorted by outlier_score descending
- Subtitle mode (--subs <video_url> or --subs-batch <json>) parsing VTT/SRT for word count,
  WPM, words/sec, and literal 0s-2s hook extraction.
"""
from __future__ import annotations

import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
import csv
from datetime import datetime, timezone
import html
import json
from pathlib import Path
import re
import statistics
import subprocess
import sys
import tempfile
from typing import Any
import urllib.parse

# Strip emojis and em/en dashes from scraped text fields to guarantee strict repo hygiene
EMOJI_RE = re.compile(
    "["
    "\U0001F1E0-\U0001F1FF"
    "\U0001F300-\U0001FAFF"
    "\U00002600-\U000027BF"
    "\U0000FE00-\U0000FE0F"
    "\U0000200D"
    "]+",
    flags=re.UNICODE,
)


def clean_text(raw: str | None) -> str:
    """Remove emojis and em/en dashes without altering ASCII identifiers or URLs."""
    if not raw:
        return ""
    s = html.unescape(str(raw))
    s = s.replace("\u2014", " - ").replace("\u2013", " - ")
    s = EMOJI_RE.sub("", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


def canonical_video_url(video_id: str, is_short: bool) -> str:
    if is_short:
        return f"https://www.youtube.com/shorts/{video_id}"
    return f"https://www.youtube.com/watch?v={video_id}"


def run_ytdlp_json_lines(args: list[str], timeout: int = 45) -> list[dict[str, Any]]:
    cmd = ["yt-dlp", "--no-warnings", "--ignore-errors", "--js-runtimes", "node", *args]
    try:
        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout, check=False)
    except subprocess.TimeoutExpired:
        return []
    items: list[dict[str, Any]] = []
    for line in proc.stdout.splitlines():
        line = line.strip()
        if not line.startswith("{"):
            continue
        try:
            items.append(json.loads(line))
        except json.JSONDecodeError:
            continue
    return items


def search_query(query: str, lang: str, max_results: int, shorts_only: bool, recent_filter: bool) -> list[dict[str, Any]]:
    """Search YouTube via yt-dlp using Shorts/recency URL filters or ytsearch."""
    entries: list[dict[str, Any]] = []
    q_clean = query.strip()
    if shorts_only:
        q_enc = urllib.parse.quote_plus(q_clean)
        # sp=EgQQARgB -> Upload date: This month + Short (<4 min)
        # sp=EgIYAQ%3D%3D -> Short (<4 min)
        sp = "EgQQARgB" if recent_filter else "EgIYAQ%3D%3D"
        url = f"https://www.youtube.com/results?search_query={q_enc}&sp={sp}"
        entries = run_ytdlp_json_lines(
            ["--flat-playlist", "--playlist-end", str(max_results), "--dump-json", url],
            timeout=50,
        )
    if len(entries) < max(3, max_results // 3):
        fallback = run_ytdlp_json_lines(
            ["--flat-playlist", "--dump-json", f"ytsearch{max_results}:{q_clean}"],
            timeout=50,
        )
        seen = {e.get("id") for e in entries}
        for item in fallback:
            if item.get("id") and item.get("id") not in seen:
                entries.append(item)
                seen.add(item.get("id"))

    out: list[dict[str, Any]] = []
    for e in entries:
        vid = e.get("id")
        if not vid or len(str(vid)) != 11:
            continue
        dur = e.get("duration")
        raw_url = str(e.get("url") or e.get("webpage_url") or "")
        is_short = ("/shorts/" in raw_url) or (isinstance(dur, (int, float)) and 0 < dur <= 65)
        if shorts_only and isinstance(dur, (int, float)) and dur > 68:
            continue
        ch_id = e.get("channel_id") or ""
        ch_url = e.get("channel_url") or (f"https://www.youtube.com/channel/{ch_id}" if ch_id else "")
        views = e.get("view_count")
        out.append({
            "video_id": str(vid),
            "title": clean_text(e.get("title")),
            "video_url": canonical_video_url(str(vid), is_short),
            "channel": clean_text(e.get("channel") or e.get("uploader")),
            "channel_id": str(ch_id),
            "channel_url": str(ch_url),
            "lang": lang,
            "query": clean_text(q_clean),
            "views": int(views) if isinstance(views, (int, float)) else 0,
            "duracao_seg": float(dur) if isinstance(dur, (int, float)) else None,
            "upload_date": e.get("upload_date"),
            "is_short": bool(is_short),
        })
    return out


def fetch_channel_baseline(channel_url: str, sample_size: int = 15, prefer_shorts: bool = True) -> dict[str, Any]:
    """Fetch last 10-20 Shorts (or videos fallback) of a channel to compute median & mean views."""
    base = channel_url.rstrip("/")
    tabs = [f"{base}/shorts", f"{base}/videos"] if prefer_shorts else [f"{base}/videos", f"{base}/shorts"]
    items: list[dict[str, Any]] = []
    tab_used = ""
    for tab in tabs:
        items = run_ytdlp_json_lines(
            ["--flat-playlist", "--playlist-end", str(sample_size), "--dump-json", tab],
            timeout=45,
        )
        valid = [x for x in items if isinstance(x.get("view_count"), (int, float))]
        if len(valid) >= 3:
            items = valid
            tab_used = tab
            break
    views_list = [int(x["view_count"]) for x in items if isinstance(x.get("view_count"), (int, float)) and x["view_count"] >= 0]
    med = float(statistics.median(views_list)) if views_list else 0.0
    avg = float(statistics.mean(views_list)) if views_list else 0.0
    sample_videos = []
    for x in items[:sample_size]:
        vid = x.get("id")
        if not vid or len(str(vid)) != 11:
            continue
        raw_url = str(x.get("url") or "")
        is_sh = "/shorts/" in raw_url or "/shorts" in tab_used
        sample_videos.append({
            "video_id": str(vid),
            "title": clean_text(x.get("title")),
            "video_url": canonical_video_url(str(vid), is_sh),
            "views": int(x.get("view_count") or 0),
            "duracao_seg": float(x["duration"]) if isinstance(x.get("duration"), (int, float)) else None,
            "is_short": is_sh,
        })
    return {
        "channel_url": channel_url,
        "tab_used": tab_used,
        "channel_sample_size": len(views_list),
        "mediana_views": round(med, 2),
        "media_views": round(avg, 2),
        "min_views": min(views_list) if views_list else 0,
        "max_views": max(views_list) if views_list else 0,
        "sample_videos": sample_videos,
    }


def enrich_video_metadata(video_url: str) -> dict[str, Any]:
    """Fetch exact upload_date, duration, view_count, likes, comments, subscribers for a video."""
    items = run_ytdlp_json_lines(
        ["--extractor-args", "youtube:skip=dash,hls", "--dump-json", "--no-playlist", video_url],
        timeout=35,
    )
    if not items:
        return {}
    d = items[0]
    return {
        "upload_date": d.get("upload_date"),
        "duracao_seg": float(d["duration"]) if isinstance(d.get("duration"), (int, float)) else None,
        "views": int(d["view_count"]) if isinstance(d.get("view_count"), (int, float)) else None,
        "like_count": int(d["like_count"]) if isinstance(d.get("like_count"), (int, float)) else None,
        "comment_count": int(d["comment_count"]) if isinstance(d.get("comment_count"), (int, float)) else None,
        "channel_follower_count": int(d["channel_follower_count"]) if isinstance(d.get("channel_follower_count"), (int, float)) else None,
        "channel": clean_text(d.get("channel") or d.get("uploader")),
        "channel_id": d.get("channel_id"),
        "channel_url": d.get("channel_url"),
        "title": clean_text(d.get("title")),
    }


def parse_timestamp_sec(ts: str) -> float:
    ts = ts.strip().replace(",", ".")
    parts = ts.split(":")
    try:
        if len(parts) == 3:
            return int(parts[0]) * 3600 + int(parts[1]) * 60 + float(parts[2])
        if len(parts) == 2:
            return int(parts[0]) * 60 + float(parts[1])
    except ValueError:
        return 0.0
    return 0.0


def parse_vtt_or_srt(raw_text: str) -> tuple[str, str]:
    """Clean VTT/SRT subtitles, deduplicate rolling YouTube auto-captions, and extract 0s-2.5s hook."""
    lines_out: list[str] = []
    hook_chunks: list[str] = []
    current_start = 0.0
    ts_re = re.compile(r"(\d{2}:\d{2}:\d{2}[\.,]\d{3}|\d{2}:\d{2}[\.,]\d{3})\s*-->\s*(\d{2}:\d{2}:\d{2}[\.,]\d{3}|\d{2}:\d{2}[\.,]\d{3})")

    for raw_line in raw_text.splitlines():
        line = raw_line.strip()
        if not line:
            continue
        if line.startswith("WEBVTT") or line.startswith("Kind:") or line.startswith("Language:") or line.startswith("NOTE"):
            continue
        if line.isdigit():
            continue
        m = ts_re.search(line)
        if m:
            current_start = parse_timestamp_sec(m.group(1))
            continue
        # Strip VTT inline tags like <00:00:01.200><c>word</c>
        cleaned = re.sub(r"<[^>]+>", "", line)
        cleaned = clean_text(cleaned)
        if not cleaned or cleaned in ("[Music]", "[Applause]", "[Laughter]", "[Musica]"):
            continue
        # Deduplicate rolling caption overlap
        if lines_out and (cleaned == lines_out[-1] or cleaned in lines_out[-1]):
            continue
        if lines_out and lines_out[-1] in cleaned:
            lines_out[-1] = cleaned
        else:
            lines_out.append(cleaned)
        if current_start <= 2.6:
            if not hook_chunks or cleaned != hook_chunks[-1]:
                if hook_chunks and hook_chunks[-1] in cleaned:
                    hook_chunks[-1] = cleaned
                else:
                    hook_chunks.append(cleaned)

    # Secondary adjacent word-overlap stitch for rolling auto-captions
    words_all: list[str] = []
    for seg in lines_out:
        seg_words = seg.split()
        if not seg_words:
            continue
        overlap = 0
        max_ov = min(len(words_all), len(seg_words), 8)
        for k in range(max_ov, 0, -1):
            if [w.lower() for w in words_all[-k:]] == [w.lower() for w in seg_words[:k]]:
                overlap = k
                break
        words_all.extend(seg_words[overlap:])

    full_text = " ".join(words_all).strip()
    hook_text = " ".join(hook_chunks).strip()
    if not hook_text and words_all:
        hook_text = " ".join(words_all[:10])
    return full_text, hook_text


def extract_subtitles_metrics(video_url: str, sub_langs: str = "pt,pt-BR,en,en-US,es,de,fr") -> dict[str, Any]:
    """Download VTT/SRT subtitles via yt-dlp and compute word count, WPM, WPS, and 0s-2s hook."""
    meta = enrich_video_metadata(video_url)
    dur = meta.get("duracao_seg") or 0.0
    with tempfile.TemporaryDirectory(prefix="yt_subs_") as tmpdir:
        out_tpl = str(Path(tmpdir) / "%(id)s.%(ext)s")
        cmd = [
            "yt-dlp",
            "--no-warnings",
            "--ignore-errors",
            "--js-runtimes",
            "node",
            "--skip-download",
            "--write-subs",
            "--write-auto-subs",
            "--sub-langs",
            sub_langs,
            "--sub-format",
            "vtt/srt/best",
            "-o",
            out_tpl,
            video_url,
        ]
        try:
            subprocess.run(cmd, capture_output=True, text=True, timeout=45, check=False)
        except subprocess.TimeoutExpired:
            pass

        sub_files = sorted(
            [p for p in Path(tmpdir).iterdir() if p.suffix.lower() in (".vtt", ".srt")],
            key=lambda p: (0 if p.suffix.lower() == ".vtt" else 1, len(p.name)),
        )
        if not sub_files:
            return {
                "video_url": video_url,
                "title": meta.get("title", ""),
                "duracao_seg": dur,
                "subtitles_found": False,
                "sub_file": None,
                "word_count": 0,
                "wpm": 0.0,
                "words_per_sec": 0.0,
                "hook_0_2s": "",
                "transcript": "",
            }

        chosen = sub_files[0]
        raw_sub = chosen.read_text(encoding="utf-8", errors="ignore")
        transcript, hook_text = parse_vtt_or_srt(raw_sub)
        words = [w for w in re.findall(r"[A-Za-zÀ-ÿ0-9'-]+", transcript) if w]
        wc = len(words)
        wpm = round((wc / dur) * 60.0, 1) if dur > 0 else 0.0
        wps = round(wc / dur, 2) if dur > 0 else 0.0
        return {
            "video_url": video_url,
            "title": meta.get("title", ""),
            "channel": meta.get("channel", ""),
            "views": meta.get("views"),
            "upload_date": meta.get("upload_date"),
            "duracao_seg": dur,
            "subtitles_found": True,
            "sub_file": chosen.name,
            "word_count": wc,
            "wpm": wpm,
            "words_per_sec": wps,
            "hook_0_2s": hook_text,
            "transcript": transcript,
        }


def age_days_from_yyyymmdd(date_str: str | None, ref_dt: datetime) -> int | None:
    if not date_str or len(str(date_str)) != 8 or not str(date_str).isdigit():
        return None
    try:
        dt = datetime.strptime(str(date_str), "%Y%m%d").replace(tzinfo=timezone.utc)
        return max(0, (ref_dt - dt).days)
    except ValueError:
        return None


def export_csv(rows: list[dict[str, Any]], csv_path: Path) -> None:
    fields = [
        "outlier_score",
        "is_outlier",
        "lang",
        "views",
        "mediana_views",
        "media_views",
        "channel_sample_size",
        "duracao_seg",
        "upload_date",
        "is_short",
        "title",
        "channel",
        "video_url",
        "channel_url",
        "query",
    ]
    with csv_path.open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fields, extrasaction="ignore")
        writer.writeheader()
        for r in rows:
            writer.writerow(r)


def main() -> None:
    ap = argparse.ArgumentParser(description="YouTube Shorts & Video Outlier Miner CLI")
    ap.add_argument("--queries", type=str, default="", help="Queries separadas por | ou ,")
    ap.add_argument("--langs", type=str, default="pt", help="Codigos de idioma separados por virgula (ex: pt,en,es,de,fr)")
    ap.add_argument("--max-results", type=int, default=12, help="Maximo de resultados por query (default 12)")
    ap.add_argument("--channel-sample", type=int, default=15, help="Amostra de videos recentes por canal (10-20, default 15)")
    ap.add_argument("--min-score", type=float, default=3.0, help="Score minimo de outlier real (default 3.0)")
    ap.add_argument("--max-age-days", type=int, default=130, help="Idade maxima em dias para recorte recente (default 130)")
    ap.add_argument("--shorts-only", action="store_true", help="Filtrar apenas Shorts (<= 65s ou /shorts/)")
    ap.add_argument("--recent-filter", action="store_true", help="Usar filtro de upload recente do YouTube na busca")
    ap.add_argument("--expand-channels", action="store_true", help="Incluir tambem os melhores Shorts da amostra de cada canal")
    ap.add_argument("--enrich-top", type=int, default=45, help="Quantos candidatos enriquecer com upload_date exato")
    ap.add_argument("--workers", type=int, default=6, help="Threads paralelas para chamadas yt-dlp")
    ap.add_argument("--out", type=str, default="operacao_dezembro_2026/data/outliers_zeca.json", help="Arquivo JSON de saida")
    ap.add_argument("--subs", type=str, default="", help="Modo legenda: URL unica de video para baixar VTT/SRT e medir WPM")
    ap.add_argument("--subs-batch", type=str, default="", help="Modo legenda em lote: JSON de entrada de outliers")
    ap.add_argument("--top-n", type=int, default=10, help="Quantidade de videos no modo --subs-batch")
    ap.add_argument("--subs-out", type=str, default="", help="JSON de saida para modo --subs ou --subs-batch")
    args = ap.parse_args()

    if args.subs:
        res = extract_subtitles_metrics(args.subs)
        if args.subs_out:
            out_p = Path(args.subs_out)
            out_p.parent.mkdir(parents=True, exist_ok=True)
            out_p.write_text(json.dumps(res, indent=2, ensure_ascii=False), encoding="utf-8")
        print(json.dumps(res, indent=2, ensure_ascii=False))
        return

    if args.subs_batch:
        src = json.loads(Path(args.subs_batch).read_text(encoding="utf-8"))
        vids = src.get("outliers", src.get("videos", []))[: args.top_n]
        urls = [v["video_url"] for v in vids if v.get("video_url")]
        print(f"[subs-batch] Extracting subtitles for {len(urls)} videos...", file=sys.stderr)
        results: list[dict[str, Any]] = []
        with ThreadPoolExecutor(max_workers=min(4, max(1, args.workers))) as ex:
            fut_map = {ex.submit(extract_subtitles_metrics, u): u for u in urls}
            for fut in as_completed(fut_map):
                results.append(fut.result())
        # Preserve original order
        order = {u: i for i, u in enumerate(urls)}
        results.sort(key=lambda r: order.get(r["video_url"], 999))
        payload = {
            "generated_at_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "total_analyzed": len(results),
            "with_subtitles": sum(1 for r in results if r["subtitles_found"]),
            "transcripts": results,
        }
        if args.subs_out:
            out_p = Path(args.subs_out)
            out_p.parent.mkdir(parents=True, exist_ok=True)
            out_p.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
            print(f"[subs-batch] Saved {out_p} ({payload['with_subtitles']}/{len(results)} with subtitles)", file=sys.stderr)
        else:
            print(json.dumps(payload, indent=2, ensure_ascii=False))
        return

    if not args.queries.strip():
        ap.error("Informe --queries ou --subs / --subs-batch")

    sep = "|" if "|" in args.queries else ","
    raw_queries = [q.strip() for q in args.queries.split(sep) if q.strip()]
    langs = [l.strip().lower() for l in args.langs.split(",") if l.strip()]

    # Support explicit lang:query syntax or zip/cycle with --langs
    query_pairs: list[tuple[str, str]] = []
    for idx, q in enumerate(raw_queries):
        if ":" in q and len(q.split(":", 1)[0].strip()) in (2, 5) and q.split(":", 1)[0].strip().isalpha():
            lg, q_txt = q.split(":", 1)
            query_pairs.append((lg.strip().lower(), q_txt.strip()))
        else:
            lg = langs[idx % len(langs)] if langs else "pt"
            query_pairs.append((lg, q))

    print(f"[miner] Running {len(query_pairs)} queries (max_results={args.max_results}, shorts_only={args.shorts_only})...", file=sys.stderr)
    discovered: dict[str, dict[str, Any]] = {}
    with ThreadPoolExecutor(max_workers=min(len(query_pairs), max(1, args.workers))) as ex:
        futs = {
            ex.submit(search_query, q, lg, args.max_results, args.shorts_only, args.recent_filter): (lg, q)
            for lg, q in query_pairs
        }
        for fut in as_completed(futs):
            lg, q = futs[fut]
            rows = fut.result()
            print(f"  [query:{lg}] '{q}' -> {len(rows)} items", file=sys.stderr)
            for r in rows:
                vid = r["video_id"]
                if vid not in discovered or r["views"] > discovered[vid]["views"]:
                    discovered[vid] = r

    # Fetch channel medians in parallel
    channel_urls = sorted({v["channel_url"] for v in discovered.values() if v.get("channel_url")})
    print(f"[miner] Computing median/mean baseline for {len(channel_urls)} unique channels (sample={args.channel_sample})...", file=sys.stderr)
    channel_stats: dict[str, dict[str, Any]] = {}
    with ThreadPoolExecutor(max_workers=max(1, args.workers)) as ex:
        futs = {ex.submit(fetch_channel_baseline, cu, args.channel_sample, True): cu for cu in channel_urls}
        for fut in as_completed(futs):
            cu = futs[fut]
            channel_stats[cu] = fut.result()

    # Optionally expand dataset with high-outlier Shorts found inside those channels' recent Shorts tabs
    if args.expand_channels:
        ch_lang_map = {}
        ch_name_map = {}
        ch_id_map = {}
        for v in discovered.values():
            if v.get("channel_url"):
                ch_lang_map.setdefault(v["channel_url"], v["lang"])
                ch_name_map.setdefault(v["channel_url"], v["channel"])
                ch_id_map.setdefault(v["channel_url"], v["channel_id"])
        for cu, st in channel_stats.items():
            med = st["mediana_views"]
            if med <= 0:
                continue
            for sv in st.get("sample_videos", []):
                vid = sv["video_id"]
                if vid in discovered:
                    continue
                if sv["views"] / med >= args.min_score:
                    discovered[vid] = {
                        "video_id": vid,
                        "title": sv["title"],
                        "video_url": sv["video_url"],
                        "channel": ch_name_map.get(cu, ""),
                        "channel_id": ch_id_map.get(cu, ""),
                        "channel_url": cu,
                        "lang": ch_lang_map.get(cu, "pt"),
                        "query": "channel_expansion",
                        "views": sv["views"],
                        "duracao_seg": sv.get("duracao_seg"),
                        "upload_date": None,
                        "is_short": sv.get("is_short", True),
                    }

    # Score every video deterministically
    scored: list[dict[str, Any]] = []
    for v in discovered.values():
        st = channel_stats.get(v.get("channel_url", ""), {})
        med = float(st.get("mediana_views") or 0.0)
        avg = float(st.get("media_views") or 0.0)
        samp = int(st.get("channel_sample_size") or 0)
        views = int(v.get("views") or 0)
        score = round(views / med, 2) if med > 0 else 0.0
        rec = {
            **v,
            "mediana_views": round(med, 2),
            "media_views": round(avg, 2),
            "channel_sample_size": samp,
            "outlier_score": score,
            "is_outlier": bool(samp >= 3 and med > 0 and score >= args.min_score),
        }
        scored.append(rec)

    scored.sort(key=lambda r: (r["outlier_score"], r["views"]), reverse=True)

    # Enrich top candidates with exact upload_date, duration, likes, comments, subscribers
    to_enrich = [r for r in scored if not r.get("upload_date") or r.get("duracao_seg") is None][: args.enrich_top]
    if to_enrich:
        print(f"[miner] Enriching exact upload_date/duration for top {len(to_enrich)} candidates...", file=sys.stderr)
        with ThreadPoolExecutor(max_workers=max(1, args.workers)) as ex:
            futs = {ex.submit(enrich_video_metadata, r["video_url"]): r for r in to_enrich}
            for fut in as_completed(futs):
                r = futs[fut]
                meta = fut.result()
                if not meta:
                    continue
                if meta.get("upload_date"):
                    r["upload_date"] = meta["upload_date"]
                if meta.get("duracao_seg") is not None:
                    r["duracao_seg"] = meta["duracao_seg"]
                    r["is_short"] = bool(r["duracao_seg"] <= 65 or "/shorts/" in r["video_url"])
                if meta.get("views") is not None and meta["views"] > 0:
                    r["views"] = meta["views"]
                    if r["mediana_views"] > 0:
                        r["outlier_score"] = round(r["views"] / r["mediana_views"], 2)
                        r["is_outlier"] = bool(r["channel_sample_size"] >= 3 and r["outlier_score"] >= args.min_score)
                if meta.get("like_count") is not None:
                    r["like_count"] = meta["like_count"]
                if meta.get("comment_count") is not None:
                    r["comment_count"] = meta["comment_count"]
                if meta.get("channel_follower_count") is not None:
                    r["channel_follower_count"] = meta["channel_follower_count"]
                if meta.get("title"):
                    r["title"] = meta["title"]
                if meta.get("channel"):
                    r["channel"] = meta["channel"]

    ref_now = datetime.now(timezone.utc)
    for r in scored:
        r["age_days"] = age_days_from_yyyymmdd(r.get("upload_date"), ref_now)
        r["within_recent_window"] = bool(r["age_days"] is not None and r["age_days"] <= args.max_age_days)

    scored.sort(key=lambda r: (r["is_outlier"], r["outlier_score"], r["views"]), reverse=True)
    outliers = [r for r in scored if r["is_outlier"]]

    out_path = Path(args.out)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    csv_path = out_path.with_suffix(".csv")

    payload = {
        "generated_at_utc": ref_now.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "config": {
            "queries": [f"{lg}:{q}" for lg, q in query_pairs],
            "langs": sorted({lg for lg, _ in query_pairs}),
            "max_results_per_query": args.max_results,
            "channel_sample": args.channel_sample,
            "min_score": args.min_score,
            "max_age_days": args.max_age_days,
            "shorts_only": args.shorts_only,
        },
        "summary": {
            "total_videos_collected": len(scored),
            "unique_channels": len(channel_stats),
            "outliers_count": len(outliers),
            "outliers_recent_count": sum(1 for r in outliers if r["within_recent_window"]),
            "by_lang": {
                lg: sum(1 for r in scored if r["lang"] == lg)
                for lg in sorted({r["lang"] for r in scored})
            },
        },
        "channels": {
            cu: {k: v for k, v in st.items() if k != "sample_videos"}
            for cu, st in channel_stats.items()
        },
        "outliers": outliers,
        "videos": scored,
    }

    out_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
    export_csv(scored, csv_path)
    print(
        f"[miner] Done! Collected={len(scored)} | Channels={len(channel_stats)} | "
        f"Outliers(>={args.min_score}x)={len(outliers)} | JSON={out_path} | CSV={csv_path}",
        file=sys.stderr,
    )


if __name__ == "__main__":
    main()
