"""
Takes voice-over generator. Free, runs on Google Colab's free GPU.

Three engines:
  onnx    (default) Kokoro-82M as ONNX, Apache 2.0. Runs on any CPU, no GPU and no
          Hugging Face account. The two model files download once from GitHub.
          pip install kokoro-onnx soundfile   (plus ffmpeg for MP3)
  kokoro  The same voices through PyTorch (the Colab notebook uses this one).
  goonj   Goonj-1-82M, a Kokoro finetune for Indian English, Hindi and Hinglish.
English is spoken by --voice, Hindi by --hindi-voice. tools/pronounce.json says how
to speak Hinglish phrases (in Devanagari, by the Hindi voice) and how to read
acronyms. Captions on the site are never changed by it.

It reads every visible chapter AND every visible project, speaks each one a
sentence at a time, and writes:
  public/voice/<id>.mp3            one file per chapter or project
  public/voice/voice-pack.json     { id: { url, duration, cues } }

Cues are the start time of every sentence, using the same sentence split as
the site, so captions change exactly when the voice does.

Projects speak their `narration`. A project without one gets the same auto
script the site writes (autoNarration below mirrors src/lib/narrate.js).

Easiest: open tools/goonj_voiceover.ipynb in Google Colab (free GPU), run all.
Locally (Python 3.10 to 3.12, plus espeak-ng and ffmpeg on your PATH):
  pip install "kokoro>=0.9.4" "misaki[en]" huggingface_hub soundfile numpy torch
  python tools/voiceover.py --content takes-content.json

--content      a backup JSON from /admin > Backup (or src/data/seed.json)
--engine       onnx (default), kokoro or goonj
--voice        kokoro male: am_michael (default) am_fenrir am_puck am_onyx am_eric am_adam
                            bm_george bm_fable bm_lewis bm_daniel  (am = American, bm = British)
               goonj:       en_kabir en_arjun en_dev en_aman en_sameer hi_atul hi_ravi ...
--hindi-voice  kokoro only, for Devanagari sentences: hm_omega (default) or hm_psi
--only         comma separated ids (ch-... or pj-...), to redo just a few
Then: commit public/voice and push (Vercel deploys it), and in /admin > Backup
choose "Import a voice pack" with public/voice/voice-pack.json.
"""
import argparse, hashlib, json, os, re, shutil, subprocess, sys, urllib.request
from datetime import date
from urllib.parse import urlparse

import numpy as np

SR = 24000
GAP = 0.28  # seconds of breath between sentences
GOONJ = "BH-Builds/goonj-1-82M"
KOKORO = "hexgrad/Kokoro-82M"
DEVANAGARI = re.compile(r"[ऀ-ॿ]")
# Same as sentences() in src/lib/sequence.js
SENT = re.compile(r"(?:[^.!?।]|[.!?।](?=\w))+(?:[.!?।]+|$)[\"'”’)\U0001F64F\s]*")
TOKEN = re.compile(r"\{(\w+)\}")
ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"]


def words(n):
    if n < 20: return ONES[n]
    if n < 100: return TENS[n // 10] + (" " + ONES[n % 10] if n % 10 else "")
    return str(n)


def sentences(text):
    out = [s.strip() for s in SENT.findall(text or "")]
    return [s for s in out if s] or ([text.strip()] if text and text.strip() else [])


def facts(c):
    p = c.get("profile", {})
    jobs = [j for j in c.get("experience", []) if j.get("visible", True)]
    job = next((j for j in jobs if not j.get("end")), jobs[0] if jobs else {})
    age = 0
    if p.get("born"):
        y, m, d = (int(x) for x in p["born"][:10].split("-"))
        t = date.today(); age = t.year - y - ((t.month, t.day) < (m, d))
    vis = lambda k: len([x for x in c.get(k, []) if x.get("visible", True)])
    f = {"name": p.get("name", ""), "firstName": p.get("name", "").split(" ")[0], "location": p.get("location", ""),
         "city": p.get("location", "").split(",")[0], "status": p.get("status", ""), "role": job.get("role", ""),
         "company": job.get("company", ""), "age": str(age), "years": str(age), "yearsWords": words(age)}
    for k in ("chapters", "projects"): f[k] = str(vis(k)); f[k + "Words"] = words(vis(k))
    f["edits"] = str(vis("sequences")); f["editsWords"] = words(vis("sequences"))
    for k in list(f):
        if k.endswith("Words"): f[k[0].upper() + k[1:]] = f[k].capitalize()
    return f


def fill(s, f):
    return TOKEN.sub(lambda m: f.get(m.group(1)) or m.group(0), s or "")


# ── Project narration. Mirrors src/lib/narrate.js, keep the two in step. ──
OPENERS = {
    "Personal": "{} started as a personal itch I had to scratch.",
    "College": "{} was built in college, somewhere between lectures and deadlines.",
    "Client": "{} was built for a client, with a real deadline and real users.",
    "Work": "{} was built on the job.",
}
CLOSERS = [
    "One more take for the reel.",
    "Built it, broke it, fixed it, shipped it.",
    "Every bug in it taught me something.",
    "Not perfect. But it runs, and that is the point.",
]


def _end(s):
    t = (s or "").strip()
    return "" if not t else t if re.search(r"[.!?।]$", t) else t + "."


def _host(u):
    try:
        h = urlparse(u or "").hostname or ""
        return re.sub(r"^www\.", "", h)
    except ValueError:
        return ""


def _list(items):
    a = [x for x in items if x]
    return a[0] if len(a) < 2 else ", ".join(a[:-1]) + " and " + a[-1]


def _hash(s):
    h = 0
    for ch in s: h = (h * 31 + ord(ch)) & 0xFFFFFFFF
    return h


def auto_narration(p):
    title = (p.get("title") or "This project").strip()
    out = [OPENERS.get(p.get("type"), "{}.").format(title)]
    if p.get("summary"): out.append(_end(p["summary"]))
    extra = re.findall(r"[^.!?]+[.!?]+", " ".join((p.get("description") or "").split("\n")))
    summ = p.get("summary") or ""
    add = next((x.strip() for x in extra if 30 < len(x.strip()) < 170 and x.strip()[:24] not in summ), None)
    if add: out.append(add)
    stack = (p.get("stack") or [])[:4]
    if stack: out.append(f"Under the hood: {_list(stack)}.")
    h = _host(p.get("liveUrl"))
    if p.get("status") == "In progress": out.append("It is still in progress. Abhi kaam chal raha hai.")
    elif p.get("status") == "Paused": out.append("It is paused for now. Paused, not abandoned.")
    else: out.append(f"It shipped, and it is live at {h}." if h else "It shipped.")
    out.append(CLOSERS[_hash(p.get("id") or title) % len(CLOSERS)])
    return " ".join(out)


def project_script(p):
    return (p.get("narration") or "").strip() or auto_narration(p)


PRON = {"hindi": {}, "english": {}}


def load_pron(path):
    global PRON
    if path and os.path.exists(path):
        d = json.load(open(path, encoding="utf-8"))
        PRON = {"hindi": d.get("hindi", {}), "english": d.get("english", {})}


def speakable(s):
    # Read emoji as silence, "&" as "and", web addresses the way people say them,
    # and acronyms the way pronounce.json spells them.
    s = s.replace("&", " and ").replace("…", ".")
    for k in sorted(PRON["english"], key=len, reverse=True):
        s = re.sub(r"(?<![\w.])" + re.escape(k) + r"(?![\w])", PRON["english"][k], s)
    s = re.sub(r"\b([a-z0-9-]+)\.(in|com|app|dev|io|me|ai|co)\b", r"\1 dot \2", s)
    return re.sub(r"[\U0001F000-\U0001FFFF☀-➿]", "", s).strip()


def segments(sentence):
    """Split a sentence into (text, is_hindi) runs: Hinglish phrases become Devanagari for the Hindi voice."""
    out = []
    text = sentence
    keys = sorted(PRON["hindi"], key=len, reverse=True)
    pat = re.compile(r"(?<!\w)(" + "|".join(re.escape(k) for k in keys) + r")(?!\w)", re.IGNORECASE) if keys else None
    pos = 0
    for m in (pat.finditer(text) if pat else []):
        if m.start() > pos: out.append([text[pos:m.start()], False])
        hit = next(v for k, v in PRON["hindi"].items() if k.lower() == m.group(1).lower())
        out.append([hit, True]); pos = m.end()
    if pos < len(text): out.append([text[pos:], False])
    # Any Devanagari makes a run Hindi; then merge neighbours of the same language.
    for seg in out:
        if DEVANAGARI.search(seg[0]): seg[1] = True
    merged = []
    for t, h in out:
        if not t.strip(" ,"):
            if merged: merged[-1][0] += t
            continue
        if merged and merged[-1][1] == h: merged[-1][0] += t
        else: merged.append([t, h])
    # A sentence that is mostly Hindi is spoken by the Hindi voice end to end.
    hi_chars = sum(len(t) for t, h in merged if h); all_chars = sum(len(t) for t, _ in merged) or 1
    if hi_chars / all_chars > 0.6 and len(merged) > 1 and all(DEVANAGARI.search(t) or not re.search(r"[A-Za-z]{3,}", t) for t, h in merged):
        merged = [["".join(t for t, _ in merged), True]]
    return [(t.strip(), h) for t, h in merged if t.strip(" ,.")]


ONNX_FILES = {
    "kokoro-v1.0.onnx": "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx",
    "voices-v1.0.bin": "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin",
}


def onnx_files(cache):
    os.makedirs(cache, exist_ok=True)
    paths = []
    for name, url in ONNX_FILES.items():
        path = os.path.join(cache, name)
        if not os.path.exists(path):
            print(f"Downloading {name} (once)...")
            urllib.request.urlretrieve(url, path + ".part"); os.replace(path + ".part", path)
        paths.append(path)
    return paths


def load(engine, voice, hindi_voice, cache):
    if engine == "onnx":
        try:
            from kokoro_onnx import Kokoro
        except ModuleNotFoundError:
            sys.exit("kokoro-onnx is not installed. Run: pip install kokoro-onnx soundfile")
        model, voices = onnx_files(cache)
        k = Kokoro(model, voices)
        en_lang = "en-gb" if voice.startswith("b") else "en-us"

        class P:
            def __init__(self, lang): self.lang = lang

            def __call__(self, text, voice, speed):
                a, _ = k.create(text, voice=voice, speed=speed, lang=self.lang)
                yield None, None, a
        return {"en": (P(en_lang), voice), "hi": (P("hi"), hindi_voice)}
    try:
        import torch  # noqa: F401
        import kokoro  # noqa: F401
    except ModuleNotFoundError as e:
        sys.exit(f"{e.name} is not installed for this Python ({sys.version.split()[0]}).\n"
                 "Kokoro needs Python 3.10 to 3.12. In Colab, run cell 1 and call /content/venv/bin/python voiceover.py ...")
    import torch
    from huggingface_hub import hf_hub_download
    from kokoro import KModel, KPipeline
    dev = "cuda" if torch.cuda.is_available() else "cpu"
    if engine == "goonj":
        try:
            model_path = hf_hub_download(GOONJ, "kokoro_hindi_final.pth")
            config_path = hf_hub_download(GOONJ, "config.json")
            voice_path = hf_hub_download(GOONJ, f"voices/{voice}.pt")
        except Exception as e:
            sys.exit(f"Could not download Goonj from Hugging Face ({e}).\nIf the repo asks for access, run `hf auth login` (or set HF_TOKEN) and try again.")
        model = KModel(repo_id=KOKORO, config=config_path, model=model_path).to(dev).eval()
        en = KPipeline(lang_code="a", repo_id=KOKORO, model=model)
        hi = KPipeline(lang_code="h", repo_id=KOKORO, model=model)
        return {"en": (en, voice_path), "hi": (hi, voice_path)}
    model = KModel(repo_id=KOKORO).to(dev).eval()
    en = KPipeline(lang_code="b" if voice.startswith("b") else "a", repo_id=KOKORO, model=model)
    hi = KPipeline(lang_code="h", repo_id=KOKORO, model=model)
    return {"en": (en, voice), "hi": (hi, hindi_voice)}


def synth(pipes, text, hindi, speed):
    pipe, voice = pipes["hi"] if hindi else pipes["en"]
    parts = [a.cpu().numpy() if hasattr(a, "cpu") else np.asarray(a) for _, _, a in pipe(text, voice=voice, speed=speed) if a is not None]
    return np.concatenate(parts).astype(np.float32) if parts else np.zeros(int(SR * 0.2), dtype=np.float32)


def level(clip, target=0.07, ceiling=0.9):
    """Bring every spoken run to the same loudness, so the English and Hindi voices match."""
    voiced = clip[np.abs(clip) > 0.01]
    rms = float(np.sqrt(np.mean(voiced ** 2))) if voiced.size else 0.0
    if rms < 1e-4: return clip
    out = clip * (target / rms)
    peak = float(np.max(np.abs(out)))
    return out * (ceiling / peak) if peak > ceiling else out


def say(pipes, sentence, speed):
    """One caption line: English and Hindi runs, each in its own voice, joined with a tiny breath."""
    tiny = np.zeros(int(SR * 0.06), dtype=np.float32)
    out = []
    for text, hindi in segments(sentence):
        spoken = text if hindi else speakable(text)
        if not spoken.strip(" ,.?!"): continue
        out += [level(synth(pipes, spoken, hindi, speed)), tiny]
    return np.concatenate(out[:-1]) if out else np.zeros(int(SR * 0.3), dtype=np.float32)


def write_audio(path_noext, audio):
    import soundfile as sf
    wav = path_noext + ".wav"
    sf.write(wav, audio, SR)
    if shutil.which("ffmpeg"):
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-codec:a", "libmp3lame", "-b:a", "96k", path_noext + ".mp3"], check=True)
        os.remove(wav)
        return path_noext + ".mp3"
    return wav


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--content", default="src/data/seed.json")
    ap.add_argument("--engine", default="onnx", choices=["onnx", "kokoro", "goonj"])
    ap.add_argument("--pronounce", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "pronounce.json"))
    ap.add_argument("--cache", default=os.path.expanduser("~/.cache/takes-voice"))
    ap.add_argument("--voice", default=None)
    ap.add_argument("--hindi-voice", default="hm_omega")
    ap.add_argument("--speed", type=float, default=0.95)
    ap.add_argument("--out", default="public/voice")
    ap.add_argument("--url-prefix", default="/voice/")
    ap.add_argument("--only", default="")
    a = ap.parse_args()
    voice = a.voice or ("en_kabir" if a.engine == "goonj" else "am_michael")
    load_pron(a.pronounce)

    c = json.load(open(a.content, encoding="utf-8"))
    f = facts(c)
    only = {x.strip() for x in a.only.split(",") if x.strip()}
    pick = lambda x: x.get("visible", True) and (not only or x["id"] in only)
    items = [(ch["id"], ch.get("text", "")) for ch in c.get("chapters", []) if pick(ch)]
    items += [(p["id"], project_script(p)) for p in c.get("projects", []) if pick(p)]
    os.makedirs(a.out, exist_ok=True)
    pack_path = os.path.join(a.out, "voice-pack.json")
    pack = json.load(open(pack_path)) if os.path.exists(pack_path) else {}

    pipes = load(a.engine, voice, a.hindi_voice, a.cache)
    print(f"Engine {a.engine}, voice {voice}" + (f", Hindi {a.hindi_voice}" if a.engine != "goonj" else ""))
    for item_id, text in items:
        lines = sentences(fill(text, f))
        audio, cues, t = [], [], 0.0
        gap = np.zeros(int(SR * GAP), dtype=np.float32)
        for line in lines:
            cues.append(round(t, 2))
            clip = say(pipes, line, a.speed).astype(np.float32)
            audio += [clip, gap]; t += len(clip) / SR + GAP
        full = np.concatenate(audio) if audio else gap
        file = write_audio(os.path.join(a.out, item_id), full)
        # A version stamp in the URL, so browsers never pair new captions with an old cached file.
        ver = hashlib.sha1(open(file, "rb").read()).hexdigest()[:8]
        pack[item_id] = {"url": f"{a.url_prefix}{os.path.basename(file)}?v={ver}", "duration": round(len(full) / SR, 2), "cues": cues, "voice": voice}
        print(f"  {item_id:<18} {len(lines):>2} lines  {len(full) / SR:5.1f}s  {file}")

    json.dump(pack, open(pack_path, "w"), indent=2)
    print(f"\nWrote {pack_path}. Commit {a.out}, push, then import the voice pack in /admin > Backup.")


if __name__ == "__main__":
    main()
