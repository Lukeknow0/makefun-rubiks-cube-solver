import { Cube, FACES } from './cube.mjs';
import { solve } from './twophase.mjs';

const SCORE_CAP_LENGTH = 14;
const BASE_NODES = 7_000_000;
const PREMOVE_NODES = 600_000;
// Left multiplying by a phase-two move would only change the existing suffix.
const PREMOVES = [3, 5, 6, 8, 12, 14, 15, 17];

// For each face, outward normal, right, and down in the URFDLB facelet net.
const FRAME = [
  [[0, 1, 0], [1, 0, 0], [0, 0, 1]],
  [[1, 0, 0], [0, 0, -1], [0, -1, 0]],
  [[0, 0, 1], [1, 0, 0], [0, -1, 0]],
  [[0, -1, 0], [1, 0, 0], [0, 0, -1]],
  [[-1, 0, 0], [0, 0, 1], [0, -1, 0]],
  [[0, 0, -1], [-1, 0, 0], [0, -1, 0]],
];

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// A proper rotation about the U/R/F corner cycles through the three axes.
const rotate = ([x, y, z]) => [z, x, y];
const rotatedFace = FRAME.map(([normal]) => FRAME.findIndex(([other]) => dot(rotate(normal), other) === 1));
const originalFace = rotatedFace.map((_, face) => rotatedFace.indexOf(face));
const rotatedPosition = FRAME.flatMap(([normal, right, down], face) => {
  const target = rotatedFace[face];
  const [, targetRight, targetDown] = FRAME[target];
  return Array.from({ length: 9 }, (_, sticker) => {
    const x = sticker % 3 - 1;
    const y = Math.floor(sticker / 3) - 1;
    const position = rotate(normal.map((v, i) => v + x * right[i] + y * down[i]));
    return 9 * target + 3 * (1 + dot(position, targetDown)) + 1 + dot(position, targetRight);
  });
});

function rotateFacelets(facelets) {
  const rotated = new Array(54);
  for (let sticker = 0; sticker < 54; sticker++) {
    rotated[rotatedPosition[sticker]] = FACES[rotatedFace[FACES.indexOf(facelets[sticker])]];
  }
  return rotated.join('');
}

function inverseCube(cube) {
  const inverse = new Cube();
  for (let i = 0; i < 8; i++) {
    inverse.cp[cube.cp[i]] = i;
    inverse.co[cube.cp[i]] = (3 - cube.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    inverse.ep[cube.ep[i]] = i;
    inverse.eo[cube.ep[i]] = cube.eo[i];
  }
  return inverse;
}

const faceOf = (move) => (move / 3) | 0;
const inverseMove = (move) => faceOf(move) * 3 + 2 - move % 3;

function undoView(moves, rotations, inverted) {
  if (inverted) moves = moves.map(inverseMove).reverse();
  return moves.map((move) => {
    let face = faceOf(move);
    for (let i = 0; i < rotations; i++) face = originalFace[face];
    return face * 3 + move % 3;
  });
}

function appendMove(moves, move) {
  const last = moves.at(-1);
  if (last === undefined || faceOf(last) !== faceOf(move)) return [...moves, move];
  const power = (last % 3 + move % 3 + 2) % 4;
  return power === 0 ? moves.slice(0, -1) : [...moves.slice(0, -1), faceOf(move) * 3 + power - 1];
}

/** Search direct and inverse cubes with each of the three axes as the phase-two axis. */
export function shortestFound(facelets) {
  const original = Cube.fromFacelets(facelets);
  if (!original) throw new Error('expected a legal URFDLB facelet string');
  const views = [];
  for (let rotations = 0; rotations < 3; rotations++) {
    const cube = rotations === 0 ? original : Cube.fromFacelets(facelets);
    views.push({ cube, rotations, inverted: false }, { cube: inverseCube(cube), rotations, inverted: true });
    facelets = rotateFacelets(facelets);
  }

  let best = solve(original, { maxLength: 25, nodes: 500_000, first: true }).moves;

  function consider(view, nodes, premove) {
    const cube = premove === undefined
      ? view.cube
      : new Cube().turn(premove).cornerMultiply(view.cube).edgeMultiply(view.cube);
    const maxLength = best ? best.length - 1 : 25;
    let { moves } = solve(cube, { maxLength, nodes });
    if (!moves) return;
    // If P · C · M = 1, then M · P solves C. Combine the last turn when possible.
    if (premove !== undefined) moves = appendMove(moves, premove);
    if (best && moves.length >= best.length) return;
    const candidate = undoView(moves, view.rotations, view.inverted);
    if (original.clone().apply(candidate).isSolved()) best = candidate;
  }

  for (const view of views) {
    if (best && best.length <= SCORE_CAP_LENGTH) break;
    consider(view, BASE_NODES);
  }
  for (const view of views) {
    for (const premove of PREMOVES) {
      if (best && best.length <= SCORE_CAP_LENGTH) return best;
      consider(view, PREMOVE_NODES, premove);
    }
  }
  return best;
}
