'use strict';
const fs = require('fs');
const assert = require('assert');
const path = require('path');
const os = require('os');
const { Progress } = require('../src/progress');

test('reabre no mesmo slide, arquivo e módulo sem misturar versões', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gitcourse-state-'));
  const file = path.join(dir, 'progress.json');
  const p = new Progress(file, '1.1.0');
  p.active = '07';
  p.update('06', { exerciseStatus: 'completed' });
  p.update('07', { lastFile: 'aprendizados.md', mode: 'exercise', currentSlide: 1 });
  p.save();
  const again = new Progress(file, '1.1.0');
  assert.strictEqual(again.active, '07');
  assert.strictEqual(again.get('06').exerciseStatus, 'completed');
  assert.deepStrictEqual(again.get('07'), p.get('07'));
  const other = new Progress(file, '1.2.0');
  assert.strictEqual(other.active, null);
  assert.strictEqual(other.get('06').exerciseStatus, 'not-started');
  // A truncated file can still be recovered from the previous atomic snapshot.
  again.save();
  fs.writeFileSync(file, '{');
  assert.strictEqual(new Progress(file, '1.1.0').get('07').currentSlide, 1);
  fs.rmSync(dir, { recursive: true });
});
