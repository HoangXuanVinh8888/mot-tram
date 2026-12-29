// Converts Ultralytics yolov8n-oiv7 (AGPL-3.0) to ONNX: node scripts/model/export.mjs
// Everything happens in a container that is removed afterwards. It sees one empty temporary folder
// and the script arrives on stdin, so nothing else on this machine is mounted.
import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'

const IMAGE = 'python:3.12-slim'
const WEIGHTS_SHA256 = '3851dfbf39ed2a076b1f39215cc22dba64eb5646f282bf964703785b0bed6a41'
const PACKAGES = 'ultralytics==8.3.253 onnx==1.17.0 onnxslim==0.1.59'

const root = fileURLToPath(new URL('../..', import.meta.url))
const out = mkdtempSync(`${tmpdir()}/yolo-export-`)
const install = [
  'pip install -q --root-user-action=ignore torch==2.7.1 torchvision==0.22.1 --index-url https://download.pytorch.org/whl/cpu',
  `pip install -q --root-user-action=ignore ${PACKAGES}`,
  // ultralytics asks for the desktop OpenCV, which needs system libraries the slim image lacks.
  'pip uninstall -q -y opencv-python',
  'pip install -q --root-user-action=ignore --force-reinstall --no-deps opencv-python-headless==4.11.0.86',
  'python -',
].join(' && ')

const { status } = spawnSync(
  'docker',
  ['run', '--rm', '-i', '-e', `WEIGHTS_SHA256=${WEIGHTS_SHA256}`, '-e', 'YOLO_AUTOINSTALL=false', '-v', `${out}:/out`, IMAGE, 'sh', '-c', install],
  { input: readFileSync(new URL('export.py', import.meta.url)), stdio: ['pipe', 'inherit', 'inherit'] },
)
if (status !== 0) process.exit(status ?? 1)

mkdirSync(`${root}public/models`, { recursive: true })
copyFileSync(`${out}/yolov8n-oiv7.onnx`, `${root}public/models/yolov8n-oiv7.onnx`)
copyFileSync(`${out}/classes.json`, `${root}scripts/model/classes.json`)
console.log(`public/models/yolov8n-oiv7.onnx: ${statSync(`${root}public/models/yolov8n-oiv7.onnx`).size} bytes`)
rmSync(out, { recursive: true, force: true })
