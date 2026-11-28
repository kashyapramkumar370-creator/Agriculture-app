import test from 'node:test';
import assert from 'node:assert/strict';
import { downsampleTo16kHz, encodeMono16BitWav, uint8ToBase64 } from './wavEncoder';

test('downsampleTo16kHz reduces 48kHz samples by factor of 3', () => {
  const input = new Float32Array(4800).fill(0.25);
  const out = downsampleTo16kHz(input, 48000);
  assert.equal(out.length, 1600);
  assert.ok(Math.abs(out[0] - 0.25) < 1e-5);
});

test('encodeMono16BitWav produces valid 16kHz mono RIFF WAV header and payload', () => {
  const samples = new Float32Array([0, 0.5, -0.5, 1, -1]);
  const wav = encodeMono16BitWav(samples, 16000);
  assert.equal(wav.length, 44 + 10);

  const view = new DataView(wav.buffer);
  assert.equal(String.fromCharCode(wav[0], wav[1], wav[2], wav[3]), 'RIFF');
  assert.equal(String.fromCharCode(wav[8], wav[9], wav[10], wav[11]), 'WAVE');
  assert.equal(view.getUint16(22, true), 1); // mono
  assert.equal(view.getUint32(24, true), 16000); // 16kHz
  assert.equal(view.getUint16(34, true), 16); // 16-bit

  const b64 = uint8ToBase64(wav);
  assert.ok(b64.startsWith('UklGR'));
});
