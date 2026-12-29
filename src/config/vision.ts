/** "Chụp để học": the detector and the photo kept with a card. */
export const VISION = {
  modelUrl: '/models/yolov8n-oiv7.onnx',
  wasmUrl: '/ort/ort-wasm-simd-threaded.wasm?v=1.31.1',
  /** Model plus engine, for the progress bar (compressed transfers do not say their size). */
  downloadBytes: 14_208_773 + 14_848_852,
  inputSize: 640,
  classCount: 601,
  /** Low on purpose: the person confirms every guess, and this small model is rarely very sure. */
  minScore: 0.2,
  /** Boxes of one class overlapping more than this are the same object. */
  nmsIou: 0.45,
  /** Boxes of different classes overlapping more than this are one object with several names. */
  sameObjectIou: 0.7,
  maxObjects: 8,
  /** Names offered for one object, the best one included. */
  guesses: 4,
  /** The chosen photo is shrunk to this longest side before anything else. */
  photoMaxSide: 1280,
  cardMaxSide: 320,
  /** The database refuses more than 100000 bytes. */
  cardMaxBytes: 95_000,
  searchResults: 6,
  deckTitle: 'Ảnh của tôi',
} as const
