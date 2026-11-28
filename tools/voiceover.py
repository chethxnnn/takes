"""
Takes voice-over generator, using Goonj-1-82M (Apache 2.0, free).
Goonj is a Kokoro-82M finetune for Hindi, Indian English and Hinglish.

It reads your chapters, speaks them one sentence at a time, and writes:
  public/voice/<chapter-id>.mp3     one file per chapter
  public/voice/voice-pack.json      { id: { url, duration, cues } }

Cues are the start time of every sentence, using the same sentence split as
the site, so captions change exactly when the voice does.

Easiest: open tools/goonj_voiceover.ipynb in Google Colab (free GPU), run all.
Locally:
  pip install "kokoro>=0.9.4" misaki[en] huggingface_hub soundfile numpy torch
  (plus espeak-ng and ffmpeg on your PATH)
  python tools/voiceover.py --content takes-content.json --voice en_kabir
  (Kokoro needs Python 3.10 to 3.12)

--content  a backup JSON from /admin > Backup (or src/data/seed.json)
--voice    en_aman en_ananya en_arjun en_dev en_divya en_kabir en_nisha en_priya
           en_sameer en_tara hi_atul hi_meera hi_ravi hi_shivani
--only     comma separated chapter ids, to redo just a few
Then: commit public/voice and push (Vercel deploys it), and in /admin > Backup
choose "Import a voice pack" with public/voice/voice-pack.json.
"""
import argparse, json, os, re, shutil, subprocess, sys
from datetime import date

import numpy as np

SR = 24000
GAP = 0.28  # seconds of breath between sentences
REPO = "BH-Builds/goonj-1-82M"
DEVANAGARI = re.compile(r"[ऀ-ॿ]")
# Same as sentences() in src/lib/sequence.js
SENT = re.compile(r"[^.!?।]+(?:[.!?।]+|$)[\"'”’)\U0001F64F\s]*")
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


def speakable(s):
    # Read emoji and stray symbols as silence, and "&" as "and".
    s = s.replace("&", " and ").replace("…", ".")
    return re.sub(r"[\U0001F000-\U0001FFFF☀-➿]", "", s).strip()


def load(voice):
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
    try:
        model_path = hf_hub_download(REPO, "kokoro_hindi_final.pth")
        config_path = hf_hub_download(REPO, "config.json")
        voice_path = hf_hub_download(REPO, f"voices/{voice}.pt")
    except Exception as e:
        sys.exit(f"Could not download Goonj from Hugging Face ({e}).\nIf the repo asks for access, run `hf auth login` (or set HF_TOKEN) and try again.")
    model = KModel(repo_id="hexgrad/Kokoro-82M", config=config_path, model=model_path).to(dev).eval()
    en = KPipeline(lang_code="a", repo_id="hexgrad/Kokoro-82M", model=model)
    hi = KPipeline(lang_code="h", repo_id="hexgrad/Kokoro-82M", model=model)
    return en, hi, voice_path


def say(pipes, voice_path, text, speed):
    en, hi, _ = pipes
    pipe = hi if DEVANAGARI.search(text) else en
    parts = [a.cpu().numpy() if hasattr(a, "cpu") else np.asarray(a) for _, _, a in pipe(text, voice=voice_path, speed=speed) if a is not None]
    return np.concatenate(parts) if parts else np.zeros(int(SR * 0.3), dtype=np.float32)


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
    ap.add_argument("--voice", default="en_kabir")
    ap.add_argument("--speed", type=float, default=0.95)
    ap.add_argument("--out", default="public/voice")
    ap.add_argument("--url-prefix", default="/voice/")
    ap.add_argument("--only", default="")
    a = ap.parse_args()

    c = json.load(open(a.content, encoding="utf-8"))
    f = facts(c)
    only = {x.strip() for x in a.only.split(",") if x.strip()}
    chapters = [ch for ch in c.get("chapters", []) if ch.get("visible", True) and (not only or ch["id"] in only)]
    os.makedirs(a.out, exist_ok=True)
    pack_path = os.path.join(a.out, "voice-pack.json")
    pack = json.load(open(pack_path)) if os.path.exists(pack_path) else {}

    pipes = load(a.voice)
    for ch in chapters:
        lines = sentences(fill(ch.get("text", ""), f))
        audio, cues, t = [], [], 0.0
        gap = np.zeros(int(SR * GAP), dtype=np.float32)
        for line in lines:
            cues.append(round(t, 2))
            clip = say(pipes, pipes[2], speakable(line), a.speed).astype(np.float32)
            audio += [clip, gap]; t += len(clip) / SR + GAP
        full = np.concatenate(audio) if audio else gap
        file = write_audio(os.path.join(a.out, ch["id"]), full)
        pack[ch["id"]] = {"url": a.url_prefix + os.path.basename(file), "duration": round(len(full) / SR, 2), "cues": cues}
        print(f"  {ch['id']:<18} {len(lines):>2} lines  {len(full) / SR:5.1f}s  {file}")

    json.dump(pack, open(pack_path, "w"), indent=2)
    print(f"\nWrote {pack_path}. Commit {a.out}, push, then import the voice pack in /admin > Backup.")


if __name__ == "__main__":
    main()
