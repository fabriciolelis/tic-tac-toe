export type Mark = 'X' | 'O'

export type Board = readonly (Mark | null)[]

export type Line = readonly [number, number, number]

export type Result =
  | { readonly type: 'win'; readonly mark: Mark; readonly line: Line }
  | { readonly type: 'draw' }

export type Match = {
  readonly board: Board
  readonly turn: Mark
  /** `null` while the match is in progress. */
  readonly result: Result | null
}

const LINES: readonly Line[] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
]

export function createMatch(startingMark: Mark): Match {
  return { board: Array<null>(9).fill(null), turn: startingMark, result: null }
}

export type Rejection = 'match-over' | 'invalid-cell' | 'cell-taken'

export type MoveOutcome =
  | { readonly ok: true; readonly match: Match }
  | { readonly ok: false; readonly reason: Rejection }

export function makeMove(match: Match, cell: number): MoveOutcome {
  if (match.result) return { ok: false, reason: 'match-over' }

  const current = match.board[cell]
  if (current === undefined) return { ok: false, reason: 'invalid-cell' }
  if (current !== null) return { ok: false, reason: 'cell-taken' }

  const board = match.board.with(cell, match.turn)
  return {
    ok: true,
    match: { board, turn: match.turn === 'X' ? 'O' : 'X', result: findResult(board) },
  }
}

function findResult(board: Board): Result | null {
  for (const line of LINES) {
    const [a, b, c] = line
    const mark = board[a]
    if (mark && mark === board[b] && mark === board[c]) return { type: 'win', mark, line }
  }
  return board.includes(null) ? null : { type: 'draw' }
}
