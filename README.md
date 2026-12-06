# Axis Reduction

A deterministic 3×3×3 solver for the [make.fun Rubik’s Cube bounty](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206). It reads URFDLB facelets and writes solutions in half-turn metric notation.

## Run

Node 22 runs `node main.ts`. The default paths match the contest mounts. Set `MAKEFUN_INPUT_DIR` and `MAKEFUN_OUTPUT_DIR` to use local directories. Put each puzzle at `<input>/iNNN/cube.txt`. The solver writes `<output>/iNNN/solution.txt`.

From the official kit directory, reproduce the practice grade with Docker:

```sh
node cli/makefun.mjs grade-local --kit . --bot /path/to/axis-reduction --driver docker
```

## Search

The solver starts with a two-phase solution, then searches from all three axes and their inverse cube states. A combined twist-and-flip table strengthens phase-one pruning. Short searches with a pre-move give the solver more ways to reach the phase-two subgroup. Every candidate solution is checked against the original cube before it replaces the incumbent.

Search cutoffs count candidate moves. The solver builds its pruning tables in memory once and uses its best solution within the fixed budget. Individual solutions may have shorter alternatives.

Licensed under MIT. The cubie model and base two-phase search come from make.fun’s reference solver and cubejs. See [NOTICE](NOTICE).
