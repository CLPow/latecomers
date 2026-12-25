"""Record the Lanterns Out storyteller.

Usage: <CosyVoice python> tools/make-storyteller.py <lang> <prompt.wav> [line,line]
The prompt is a synthetic Kokoro voice (Apache 2.0). Every line is written down again by Whisper and measured; the best take is kept.
"""
import difflib
import json
import os
import re
import subprocess
import sys
import types
from pathlib import Path

HERE = Path(__file__).resolve().parent
lang, prompt = sys.argv[1], str(Path(sys.argv[2]).resolve())
only = set(sys.argv[3].split(',')) if len(sys.argv) > 3 else None
LINES = json.loads((HERE / 'storyteller-lines.json').read_text(encoding='utf8'))[lang]
OUT = HERE.parent / 'lanterns-out' / 'audio' / lang
OUT.mkdir(parents=True, exist_ok=True)
STYLE = {
    'en': 'You are a helpful assistant. Speak as an old harbour storyteller late at night: low, close, slow, with dread under the calm.<|endofprompt|>',
    'zh': 'You are a helpful assistant. 请像深夜码头上讲故事的老人那样说话：低沉，贴近，缓慢，平静里带着不安。<|endofprompt|>',
}[lang]
COSY = Path(os.environ.get('COSYVOICE_DIR', 'D:/TTS/CosyVoice'))
sys.path[:0] = [str(COSY), str(COSY / 'third_party' / 'Matcha-TTS')]
os.chdir(COSY)
stub = types.ModuleType('torch.distributed.tensor')
for name in ('DTensor', 'Placement', 'Replicate', 'Shard'):
    setattr(stub, name, type(name, (), {}))
sys.modules['torch.distributed.tensor'] = stub
import librosa
import numpy as np
import soundfile as sf
import torch
import torchaudio
import whisper
from pypinyin import lazy_pinyin


def _load(path, *a, **k):
    d, sr = sf.read(str(path), dtype='float32', always_2d=True)
    return torch.from_numpy(d.T.copy()), sr


torchaudio.load = _load
from cosyvoice.cli.cosyvoice import AutoModel

model = AutoModel(model_dir='pretrained_models/Fun-CosyVoice3-0.5B')
asr = whisper.load_model(os.environ.get('WHISPER_MODEL', 'D:/VideoEdit/models/large-v3.pt'), device='cuda')


def pitch(y):
    f0, voiced, _ = librosa.pyin(y, fmin=60, fmax=400, sr=16000)
    return float(np.nanmedian(f0)) if np.any(voiced) else 0


def norm(s):
    return lazy_pinyin(re.sub(r'[^\w]', '', s)) if lang == 'zh' else re.sub(r'[^a-z0-9]', '', s.lower())


home = pitch(librosa.load(prompt, sr=16000)[0])
for key, text in LINES.items():
    if (only and key not in only) or (not only and (OUT / f'{key}.mp3').exists()):
        continue
    best = None
    for take in range(6):
        torch.manual_seed(400 + take * 83 + (5000 if only else 0))
        wav = torch.cat([p['tts_speech'] for p in model.inference_instruct2(text, STYLE, prompt, stream=False, speed=0.94)], dim=1)[0].cpu().numpy()
        y = librosa.resample(wav, orig_sr=model.sample_rate, target_sr=16000)
        heard = asr.transcribe(y.astype(np.float32), language=lang, fp16=True, initial_prompt='以下是普通话的句子。' if lang == 'zh' else None)['text']
        sim = difflib.SequenceMatcher(None, norm(text), norm(heard)).ratio()
        f0 = pitch(y)
        off = abs(np.log2(max(f0, 40) / home))
        ok = sim >= 0.94 and off < 0.35
        cand = (ok, sim - off * 0.3, wav, sim, f0, heard)
        if best is None or cand[:2] > best[:2]:
            best = cand
        if ok:
            break
    ok, _, wav, sim, f0, heard = best
    tmp = OUT / f'{key}.wav'
    sf.write(str(tmp), wav, model.sample_rate)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(tmp), '-af', 'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse,loudnorm=I=-16:TP=-1.5', '-ac', '1', '-b:a', '56k', str(OUT / f'{key}.mp3')], check=True)
    tmp.unlink()
    print(f"{'OK ' if ok else 'BAD'} {lang} {key} sim={sim:.2f} f0={f0:.0f}/{home:.0f} | {heard.strip()}", flush=True)
print('done', flush=True)
