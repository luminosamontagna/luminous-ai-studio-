# Luminosa interactive recovery: no public server, no credentials.
# Run in the existing Colab notebook. Reuse the installed environment.
from pathlib import Path
import os, subprocess
os.environ["MPLBACKEND"] = "Agg"
REPO = Path("/content/SadTalker")
PY = Path("/content/luminosa-env/bin/python")
if not PY.exists() or not (REPO / "inference.py").exists():
    raise RuntimeError("The previous runtime is gone. Open Animation Lab and run Stage 1 once.")
print("Checking existing GPU and animation environment ...", flush=True)
subprocess.run([str(PY), "-c", "import torch; assert torch.cuda.is_available(), 'No GPU in this runtime'"], check=True)

import os
os.environ["MPLBACKEND"] = "Agg"  # SadTalker subprocesses use noninteractive rendering.
from pathlib import Path
import subprocess, os

REPO = Path("/content/SadTalker")
PY = Path("/content/luminosa-env/bin/python")
assert PY.exists() and (REPO / "inference.py").exists(), "Run setup first."
subprocess.run([str(PY), "inference.py", "--help"], cwd=REPO, check=True, stdout=subprocess.DEVNULL)
base = "https://github.com/OpenTalker/SadTalker/releases/download/v0.0.2-rc/"
assets = [
    ("checkpoints/SadTalker_V0.0.2_256.safetensors", base + "SadTalker_V0.0.2_256.safetensors"),
    ("checkpoints/mapping_00229-model.pth.tar", base + "mapping_00229-model.pth.tar"),
    ("gfpgan/weights/alignment_WFLW_4HG.pth", "https://github.com/xinntao/facexlib/releases/download/v0.1.0/alignment_WFLW_4HG.pth"),
    ("gfpgan/weights/detection_Resnet50_Final.pth", "https://github.com/xinntao/facexlib/releases/download/v0.1.0/detection_Resnet50_Final.pth"),
]
for relative, url in assets:
    target = REPO / relative
    target.parent.mkdir(parents=True, exist_ok=True)
    if target.exists() and target.stat().st_size > 100000:
        print("Already present:", target.name)
        continue
    tmp = target.with_name(target.name + ".part")
    print("Downloading:", target.name, flush=True)
    subprocess.run(["curl", "-fL", "--retry", "2", "--connect-timeout", "30", "-o", str(tmp), url], check=True)
    if tmp.stat().st_size <= 100000:
        raise RuntimeError("Unexpectedly small model download: " + target.name)
    os.replace(tmp, target)
    print("Saved:", target.name)
print("MODEL FILES PRESENT. Actual inference still needs testing.")
from google.colab import files
from pathlib import Path
from PIL import Image, ImageOps
from io import BytesIO
import subprocess, uuid, json, base64, os, re, wave

REPO = Path("/content/SadTalker")
PY = Path("/content/luminosa-env/bin/python")
os.environ["MPLBACKEND"] = "Agg"
assert PY.exists() and (REPO / "checkpoints/SadTalker_V0.0.2_256.safetensors").exists(), "Run setup and model download first."
job = Path("/content/luminosa-jobs") / uuid.uuid4().hex
job.mkdir(parents=True)

def portrait_bytes(name, data):
    suffix = Path(name).suffix.lower()
    if suffix == ".json":
        if len(data) > 25_000_000:
            raise ValueError("Character library exceeds 25 MB.")
        package = json.loads(data)
        if package.get("format") != "luminosa-character-library":
            raise ValueError("Select the Luminosa master character library JSON.")
        matches = [c for c in package.get("characters", []) if str(c.get("name", "")).casefold() == "liliy"]
        if len(matches) != 1:
            raise ValueError("The library needs exactly one Liliy profile.")
        uri = matches[0].get("image", "")
        if not uri.startswith(("data:image/jpeg;base64,", "data:image/png;base64,", "data:image/webp;base64,")):
            raise ValueError("Liliy has no supported saved portrait.")
        data = base64.b64decode(uri.split(",", 1)[1], validate=True)
    elif suffix not in (".jpg", ".jpeg", ".png", ".webp"):
        raise ValueError("Choose a JPEG, PNG, WebP, or Luminosa library JSON.")
    if not 0 < len(data) <= 10_000_000:
        raise ValueError("Portrait must be under 10 MB.")
    with Image.open(BytesIO(data)) as im:
        if im.width * im.height > 20_000_000:
            raise ValueError("Portrait is too large.")
        im = ImageOps.exif_transpose(im).convert("RGB")
        im.thumbnail((1024, 1024))
        buf = BytesIO()
        im.save(buf, format="JPEG", quality=95)
        return buf.getvalue()

def valid_wav(data):
    if not 0 < len(data) <= 5_000_000:
        raise ValueError("Choose a WAV under 5 MB.")
    with wave.open(BytesIO(data), "rb") as w:
        duration = w.getnframes() / w.getframerate()
        if not 0 < duration <= 5.05:
            raise ValueError("Choose a dialogue clip of five seconds or less.")
    return duration

# A previously uploaded Liliy/Bella line can be reused. Prefer the exact
# filename visible in the latest user recording, not arbitrary audio files.
previous = Path("/content/Liliy-af_bella 2.wav")
voice_data = None
voice_name = None
if previous.is_file():
    try:
        voice_data = previous.read_bytes()
        valid_wav(voice_data)
        voice_name = previous.name
        print("Found your previously uploaded voice:", voice_name, flush=True)
    except (ValueError, wave.Error, EOFError, OSError):
        voice_data = None

image_data = None
for attempt in range(3):
    if image_data is not None and voice_data is not None:
        break
    if image_data is None and voice_data is None:
        print("Choose Liliy's picture (or master character library JSON) and her WAV. Either order is accepted.", flush=True)
    elif image_data is None:
        print("Choose Liliy's PICTURE or the master character library JSON. Your voice is already available.", flush=True)
    else:
        print("Choose Liliy's WAV voice, up to 5 seconds.", flush=True)
    picked = files.upload()
    if not picked:
        raise RuntimeError("File selection canceled. Run this step again when ready.")
    for name, data in picked.items():
        try:
            if Path(name).suffix.lower() == ".wav":
                valid_wav(data)
                voice_data, voice_name = data, name
                print("Voice accepted:", name, flush=True)
            else:
                image_data = portrait_bytes(name, data)
                print("Portrait accepted:", name, flush=True)
        except (ValueError, OSError, wave.Error, EOFError, TypeError, KeyError) as err:
            print("File not accepted:", name, "-", str(err), flush=True)
if image_data is None or voice_data is None:
    raise RuntimeError("Still missing a portrait or WAV. No rendering started.")
photo = job / "portrait.jpg"
audio = job / "dialogue.wav"
photo.write_bytes(image_data)
audio.write_bytes(voice_data)
duration = valid_wav(voice_data)
print("Inputs ready:", voice_name, round(duration, 2), "seconds.", flush=True)
from IPython.display import display, Audio
display(Image.open(photo))
display(Audio(filename=str(audio)))

import os
os.environ["MPLBACKEND"] = "Agg"  # SadTalker subprocesses use noninteractive rendering.
from IPython.display import Video, display
import subprocess, textwrap
assert photo.exists() and audio.exists(), "Upload the inputs first."
out = job / ("results-" + uuid.uuid4().hex)
log = job / "render.log"
print("Rendering speaking portrait in the notebook runtime ...", flush=True)
with log.open("w") as f:
    result = subprocess.run([str(PY), "inference.py", "--source_image", str(photo), "--driven_audio", str(audio), "--result_dir", str(out), "--size", "256", "--preprocess", "crop", "--batch_size", "2"], cwd=REPO, stdout=f, stderr=subprocess.STDOUT)
videos = list(out.glob("*.mp4"))
if result.returncode or not videos:
    for line in log.read_text(errors="replace").splitlines()[-25:]:
        print(textwrap.fill(line, width=54))
    raise RuntimeError("No completed video. See diagnostic above.")
video = max(videos, key=lambda p: p.stat().st_mtime)
assert video.stat().st_size > 0
print("Video returned. Review movement, voice and lip sync.")
display(Video(str(video), embed=True))
final_video = job / "Luminosa-speaking-character.mp4"
import shutil
shutil.copy2(video, final_video)
files.download(str(final_video))
