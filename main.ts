import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { moveName } from './cube.mjs';
import { shortestFound } from './search.mjs';

const input = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

for (const id of readdirSync(input).filter((name) => /^i\d{3}$/.test(name)).sort()) {
  const facelets = readFileSync(join(input, id, 'cube.txt'), 'utf8').trim();
  const moves = shortestFound(facelets);
  if (!moves) throw new Error(`${id}: no solution found within the search budget`);
  const directory = join(output, id);
  mkdirSync(directory, { recursive: true });
  writeFileSync(join(directory, 'solution.txt'), `${moves.map(moveName).join(' ')}\n`);
}
