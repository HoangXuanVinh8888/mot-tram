"""Runs inside the throwaway container started by export.mjs. Writes only to /out."""
import hashlib
import json
import os
import shutil
import sys
import urllib.request

URL = 'https://github.com/ultralytics/assets/releases/download/v8.3.0/yolov8n-oiv7.pt'
# export.mjs passes the pinned value; empty accepts any file and prints its hash.
EXPECTED = os.environ.get('WEIGHTS_SHA256', '')

os.chdir('/tmp')
urllib.request.urlretrieve(URL, 'yolov8n-oiv7.pt')


def sha256(path):
    with open(path, 'rb') as f:
        return hashlib.sha256(f.read()).hexdigest()


digest = sha256('yolov8n-oiv7.pt')
print('weights sha256', digest, flush=True)
# Checked before loading: a .pt file can run code.
if EXPECTED and digest != EXPECTED:
    sys.exit('weights do not match the pinned SHA-256')

from ultralytics import YOLO

model = YOLO('yolov8n-oiv7.pt')
onnx = model.export(format='onnx', imgsz=640, opset=17, simplify=True, dynamic=False, device='cpu')
shutil.copy(onnx, '/out/yolov8n-oiv7.onnx')
with open('/out/classes.json', 'w') as f:
    json.dump([model.names[i] for i in range(len(model.names))], f)
print('onnx sha256', sha256('/out/yolov8n-oiv7.onnx'), flush=True)
