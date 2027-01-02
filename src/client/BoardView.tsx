import type { Match } from '../rules/match'

type Props = {
  match: Match
  onMove: (cell: number) => void
}

export function BoardView({ match, onMove }: Props) {
  const winningLine: readonly number[] = match.result?.type === 'win' ? match.result.line : []

  return (
    <div className="board">
      {match.board.map((mark, cell) => (
        <button
          key={cell}
          type="button"
          className={['cell', mark, winningLine.includes(cell) && 'win'].filter(Boolean).join(' ')}
          aria-label={mark ? `casa ${cell + 1}, ${mark}` : `casa ${cell + 1}`}
          disabled={mark !== null || match.result !== null}
          onClick={() => onMove(cell)}
        >
          {mark}
        </button>
      ))}
    </div>
  )
}
