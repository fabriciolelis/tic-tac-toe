import { expect, test } from 'vitest'
import { createMatch, makeMove, type Mark, type Match } from './match'

/** Makes the moves in order, failing the test if any move is rejected. */
function makeMoves(startingMark: Mark, cells: number[]): Match {
  return cells.reduce((match, cell) => {
    const outcome = makeMove(match, cell)
    if (!outcome.ok) throw new Error(`Move to cell ${cell} rejected: ${outcome.reason}`)
    return outcome.match
  }, createMatch(startingMark))
}

test.each<Mark>(['X', 'O'])('a new match has an empty board and %s to move', (startingMark) => {
  const match = createMatch(startingMark)

  expect(match.board).toEqual([null, null, null, null, null, null, null, null, null])
  expect(match.turn).toBe(startingMark)
  expect(match.result).toBeNull()
})

test.each<[Mark, Mark]>([
  ['X', 'O'],
  ['O', 'X'],
])('when %s starts, the marks alternate with %s', (first, second) => {
  const afterOne = makeMoves(first, [4])
  expect(afterOne.board).toEqual([null, null, null, null, first, null, null, null, null])
  expect(afterOne.turn).toBe(second)

  const afterTwo = makeMoves(first, [4, 0])
  expect(afterTwo.board).toEqual([second, null, null, null, first, null, null, null, null])
  expect(afterTwo.turn).toBe(first)
})

test('a move leaves the previous match unchanged', () => {
  const before = createMatch('X')
  makeMove(before, 0)

  expect(before).toEqual(createMatch('X'))
})

test.each([0, 4])('a filled cell refuses a move (cell %i)', (cell) => {
  const match = makeMoves('X', [0, 4])

  expect(makeMove(match, cell)).toEqual({ ok: false, reason: 'cell-taken' })
})

test.each([-1, 9, 1.5, NaN])('a cell outside the board refuses a move (%d)', (cell) => {
  expect(makeMove(createMatch('X'), cell)).toEqual({ ok: false, reason: 'invalid-cell' })
})

// Each row: the winning line, then the two cells the other mark fills meanwhile.
const winningLines: [line: [number, number, number], other: [number, number]][] = [
  [[0, 1, 2], [3, 4]],
  [[3, 4, 5], [0, 1]],
  [[6, 7, 8], [0, 1]],
  [[0, 3, 6], [1, 2]],
  [[1, 4, 7], [0, 2]],
  [[2, 5, 8], [0, 1]],
  [[0, 4, 8], [1, 2]],
  [[2, 4, 6], [0, 1]],
]

test.each(winningLines)('three marks on %j win for whoever started', ([a, b, c], [d, e]) => {
  for (const mark of ['X', 'O'] as const) {
    const match = makeMoves(mark, [a, d, b, e, c])

    expect(match.result).toEqual({ type: 'win', mark, line: [a, b, c] })
  }
})

test('the second mark can win', () => {
  expect(makeMoves('X', [0, 3, 1, 4, 8, 5]).result).toEqual({ type: 'win', mark: 'O', line: [3, 4, 5] })
})

test('a match in progress has no result', () => {
  expect(makeMoves('X', [0, 3, 1, 4]).result).toBeNull()
})

// X O X
// X O O
// O X X
test('a full board without a winning line is a draw', () => {
  expect(makeMoves('X', [0, 1, 2, 4, 3, 5, 7, 6, 8]).result).toEqual({ type: 'draw' })
})

// X O X
// O X O
// O X X
test('a win on the last cell is a win, not a draw', () => {
  const beforeLast = makeMoves('X', [0, 1, 2, 3, 4, 5, 7, 6])
  expect(beforeLast.result).toBeNull()

  expect(makeMoves('X', [0, 1, 2, 3, 4, 5, 7, 6, 8]).result).toEqual({
    type: 'win',
    mark: 'X',
    line: [0, 4, 8],
  })
})

test.each([
  ['an empty cell after a win', [0, 3, 1, 4, 2], 8],
  ['a filled cell after a win', [0, 3, 1, 4, 2], 0],
  ['any cell after a draw', [0, 1, 2, 4, 3, 5, 7, 6, 8], 0],
])('the board refuses a move after the match ends: %s', (_case, cells, cell) => {
  expect(makeMove(makeMoves('X', cells), cell)).toEqual({ ok: false, reason: 'match-over' })
})
