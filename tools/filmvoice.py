"""
Voices every scene of the genre films in src/data/films/*.json, each film in its own
narrator voice, pace and audio treatment (the film's "voice" block), using the same
engine, pronunciation and caption timing as tools/voiceover.py.

  python tools/filmvoice.py                 # every film
  python tools/filmvoice.py --only udhaar   # one film

Writes public/voice/films/<film>/<scene>.mp3 and public/voice/films/<film>.json
(url with a version stamp, duration, and one cue per sentence for the captions).
"""
import argparse, glob, hashlib, json, os, subprocess, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402
import voiceover as vo  # noqa: E402


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--films", default="src/data/films")
    ap.add_argument("--out", default="public/voice/films")
    ap.add_argument("--cache", default=os.path.expanduser("~/.cache/takes-voice"))
    ap.add_argument("--only", default="")
    ap.add_argument("--scenes", default="", help="only these scene ids, comma separated")
    ap.add_argument("--missing", action="store_true", help="only lines that have no voice yet")
    a = ap.parse_args()
    vo.load_pron(os.path.join(os.path.dirname(os.path.abspath(__file__)), "pronounce.json"))
    only = {x for x in a.only.split(",") if x}
    want = {x for x in a.scenes.split(",") if x}
    for path in sorted(glob.glob(os.path.join(a.films, "*.json"))):
        film = json.load(open(path, encoding="utf-8"))
        if only and film["id"] not in only: continue
        v = film.get("voice", {})
        voice, speed, fx = v.get("name", "am_michael"), float(v.get("speed", 0.95)), v.get("fx", "")
        pipes = vo.load("onnx", voice, "hm_omega", a.cache)
        out_dir = os.path.join(a.out, film["id"]); os.makedirs(out_dir, exist_ok=True)
        pack_path = os.path.join(a.out, f"{film['id']}.json")
        pack = json.load(open(pack_path)) if os.path.exists(pack_path) else {}
        print(f"{film['title']}: {voice} at {speed}")
        trailer = [{"id": f"tr{i}", "text": t} for i, t in enumerate(film.get("trailer", []))]
        for scene in film["scenes"] + ([film["stinger"]] if film.get("stinger") else []) + trailer:
            text = (scene.get("text") or "").strip()
            if not text or (want and scene["id"] not in want): continue
            if a.missing and scene["id"] in pack: continue
            lines = vo.sentences(text)
            audio, cues, t = [], [], 0.0
            gap = np.zeros(int(vo.SR * vo.GAP), dtype=np.float32)
            for line in lines:
                cues.append(round(t, 2))
                clip = vo.say(pipes, line, speed).astype(np.float32)
                audio += [clip, gap]; t += len(clip) / vo.SR + vo.GAP
            full = np.concatenate(audio)
            base = os.path.join(out_dir, scene["id"])
            import soundfile as sf
            sf.write(base + ".wav", full, vo.SR)
            cmd = ["ffmpeg", "-y", "-loglevel", "error", "-i", base + ".wav"] + (["-af", fx] if fx else []) + ["-ac", "1", "-codec:a", "libmp3lame", "-b:a", "96k", base + ".mp3"]
            subprocess.run(cmd, check=True); os.remove(base + ".wav")
            ver = hashlib.sha1(open(base + ".mp3", "rb").read()).hexdigest()[:8]
            pack[scene["id"]] = {"url": f"/voice/films/{film['id']}/{scene['id']}.mp3?v={ver}", "duration": round(len(full) / vo.SR, 2), "cues": cues, "voice": voice}
            json.dump(pack, open(pack_path, "w"), indent=1)
            print(f"  {scene['id']}  {len(lines):>2} lines  {len(full) / vo.SR:5.1f}s")
        json.dump(pack, open(pack_path, "w"), indent=1)


if __name__ == "__main__":
    main()
