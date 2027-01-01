"""Poppy's voice: records every line in src/core/lines.js into web/voice. Free Kokoro voice, made ahead, nothing live.
Usage: make_voice.py <folder with kokoro.onnx and voices.bin> [shard shards] [only files starting with...]. NEW=1 skips lines already recorded."""
import sys, json, subprocess, os, numpy as np
import onnxruntime as ort
from kokoro_onnx import Kokoro
M = sys.argv[1]; shard, shards = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (0, 1); only = tuple(sys.argv[4:])
clips = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', "import {clips} from './src/core/lines.js'; console.log(JSON.stringify(clips()))"]))
o = ort.SessionOptions(); o.intra_op_num_threads = 1
k = Kokoro.from_session(ort.InferenceSession(f'{M}/kokoro.onnx', o, providers=['CPUExecutionProvider']), f'{M}/voices.bin')
os.makedirs('web/voice', exist_ok=True)
for i, (name, text) in enumerate(clips):
    if i % shards != shard or (only and not name.startswith(only)): continue
    if os.environ.get('NEW') and os.path.exists(f'web/voice/{name}.mp3'): continue
    x, sr = k.create(text, voice='af_heart', speed=1.08, lang='en-us')
    on = np.where(np.abs(x) > 0.01)[0]; x = x[max(0, on[0] - 400):on[-1] + 2400]
    x = x / np.abs(x).max() * 0.9
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-', '-af', 'highpass=f=110,acompressor=threshold=-20dB:ratio=3:makeup=2,alimiter=limit=0.9', '-b:a', '56k', f'web/voice/{name}.mp3'], input=x.astype('<f4').tobytes(), check=True)
    print(name, round(len(x) / sr, 2), text, flush=True)
