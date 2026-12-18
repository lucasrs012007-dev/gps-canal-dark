#!/usr/bin/env python3
"""EP27: transcreve o master (voz + SFX já mixados) com faster-whisper medium LOCAL (sem custo) → audio/asr_master.json.
Só leitura do master; nada é regenerado. uso: python3 asr_master.py"""
import json
from pathlib import Path
import subprocess
import numpy as np
from faster_whisper import WhisperModel
AQ = Path(__file__).parent
m = WhisperModel('medium', device='cpu', compute_type='int8')
prompt = ('Esse apartamento custa 1 real. Regra do contrato: não abra a porta depois das 3 da manhã. 03:14. '
          'Você vai virar pai esse ano, se não quer comenta, segue, compartilha e curte. Olho mágico. Comenta 1 ou 2: abria ou fugia?')
# decodifica com ffmpeg (16 kHz mono float) — o PyAV instalado não aceita a chamada interna do faster-whisper
pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(AQ / 'audio' / 'master_ep27_apartamento.wav'), '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True, check=True).stdout
audio = np.frombuffer(pcm, np.float32)
segs, info = m.transcribe(audio, language='pt', word_timestamps=True, beam_size=5,
                          initial_prompt=prompt, vad_filter=False, condition_on_previous_text=False)
out = []
for s in segs:
    out.append({'start': s.start, 'end': s.end, 'text': s.text, 'words': [[round(w.start, 3), round(w.end, 3), w.word.strip(), round(w.probability, 3)] for w in s.words]})
    print(f'{s.start:6.2f}-{s.end:6.2f} {s.text}')
json.dump({'modelo': 'faster-whisper medium int8 (local)', 'segmentos': out}, open(AQ / 'audio' / 'asr_master.json', 'w'), ensure_ascii=False, indent=1)
