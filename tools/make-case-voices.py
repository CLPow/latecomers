"""Record the spoken lines of a Velvet Case script.

Usage: <CosyVoice python> tools/make-case-voices.py <case-id> <lang> <prompt-dir> <raw-dir> [line,line]
Prompt voices are synthetic Kokoro voices (Apache 2.0) named in tools/cases/voices.json, saved as p-<lang>-<voice>.wav.
Needs pypinyin (Chinese lines are compared by sound). Every line is written down again by Whisper and measured; the best of several takes is kept.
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
case, lang, prompts, raw = sys.argv[1], sys.argv[2], Path(sys.argv[3]).resolve(), Path(sys.argv[4]).resolve() / sys.argv[2]
only = set(sys.argv[5].split(',')) if len(sys.argv) > 5 else None
i = 0 if lang == 'en' else 1
lines = json.loads(subprocess.run(['node', str(HERE / 'cases' / 'lines.mjs'), str(HERE / 'cases' / f'{case}.mjs')], capture_output=True, check=True).stdout.decode('utf8'))
cast = json.loads((HERE / 'cases' / 'voices.json').read_text(encoding='utf8'))[case][lang]
raw.mkdir(parents=True, exist_ok=True)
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

MOOD = {
    'en': ['', 'Relaxed, late at night.', 'Quiet and matter of fact.', 'Tense, slower, holding something back.', 'Grave and very quiet.', 'Shaken, the words come out slowly.'],
    'zh': ['', '夜深了，语气放松。', '平静，就事论事。', '紧张，放慢，欲言又止。', '沉重，声音很轻。', '心绪难平，一字一句慢慢说。'],
}
model = AutoModel(model_dir='pretrained_models/Fun-CosyVoice3-0.5B')
asr = whisper.load_model(os.environ.get('WHISPER_MODEL', 'D:/VideoEdit/models/large-v3.pt'), device='cuda')


def pitch(y):
    f0, voiced, _ = librosa.pyin(y, fmin=60, fmax=400, sr=16000)
    return float(np.nanmedian(f0)) if np.any(voiced) else 0


ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
TENS = 'zero ten twenty thirty forty fifty sixty seventy eighty ninety'.split()


def two(n):
    return ONES[n] if n < 20 else TENS[n // 10] + (ONES[n % 10] if n % 10 else '')


def spell(m):
    n = int(m.group())
    if lang == 'zh':
        d = '零一二三四五六七八九'
        if n < 20:
            return ('十' + (d[n % 10] if n % 10 else '')) if n >= 10 else d[n]
        if n < 100:
            return d[n // 10] + '十' + (d[n % 10] if n % 10 else '')
        return ('' if n >= 1000 else d[n // 100] + '百' + (d[n % 100 // 10] + '十' if n % 100 else '')) or m.group()
    if n < 20:
        return ONES[n]
    if n < 100:
        return TENS[n // 10] + (ONES[n % 10] if n % 10 else '')
    return (ONES[n // 100] + 'hundred' + (two(n % 100) if n % 100 else '')) if n < 1000 else m.group()


def norm(s):
    s = re.sub(r'\d+', spell, s.lower())
    return lazy_pinyin(re.sub(r'[^\w]', '', s)) if lang == 'zh' else ''.join(re.findall(r"[a-z0-9]+", s.replace('’', '').replace("'", '')))


home = {}
for n, l in enumerate(lines):
    if only and l['id'] not in only:
        continue
    out = raw / f"{l['id']}.wav"
    if out.exists() and not only:
        continue
    text, voice = l['text'][i], cast[l['by']]
    prompt = str(prompts / f'p-{lang}-{voice}.wav')
    if voice not in home:
        home[voice] = pitch(librosa.load(prompt, sr=16000)[0])
    mood = MOOD[lang][l['tension']]
    style = f"You are a helpful assistant. Speak as {l['voice'][0]}. {mood}<|endofprompt|>" if lang == 'en' else f"You are a helpful assistant. 请用这样的声音说话：{l['voice'][1]}。{mood}<|endofprompt|>"
    best = None
    redo = bool(only) and out.exists()
    for take in range(10 if redo else 4):
        torch.manual_seed((3000 if redo else 500) + take * 91)
        if redo and take == 0:
            wav = sf.read(str(out), dtype='float32')[0]
        else:
            wav = torch.cat([p['tts_speech'] for p in model.inference_instruct2(text, style, prompt, stream=False)], dim=1)[0].cpu().numpy()
        y = librosa.resample(wav, orig_sr=model.sample_rate, target_sr=16000)
        heard = asr.transcribe(y.astype(np.float32), language=lang, fp16=True, initial_prompt='以下是普通话的句子。' if lang == 'zh' else None)['text']
        sim = difflib.SequenceMatcher(None, norm(text), norm(heard)).ratio()
        f0 = pitch(y)
        off = abs(np.log2(max(f0, 40) / home[voice]))
        secs = len(librosa.effects.trim(y, top_db=40)[0]) / 16000
        ok = sim >= (0.9 if lang == 'zh' else 0.92) and off < 0.45 and secs <= (8.6 if redo else 7)
        cand = (ok, sim - off * 0.3 - max(0, secs - 7) * 0.1, wav, sim, f0, secs, heard)
        if best is None or cand[:2] > best[:2]:
            best = cand
        if ok:
            break
    ok, _, wav, sim, f0, secs, heard = best
    sf.write(str(out), wav, model.sample_rate)
    print(f"{'OK ' if ok else 'BAD'} {l['id']} {l['by']} sim={sim:.2f} f0={f0:.0f}/{home[voice]:.0f} {secs:.1f}s take{take + 1} | {heard.strip()}", flush=True)
print('done', flush=True)
