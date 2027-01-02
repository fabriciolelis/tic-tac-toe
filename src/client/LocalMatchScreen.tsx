import { useState } from 'react'
import { createMatch, makeMove, type Match } from '../rules/match'
import { BoardView } from './BoardView'

export function LocalMatchScreen() {
  const [match, setMatch] = useState(() => createMatch('X'))

  function move(cell: number) {
    const outcome = makeMove(match, cell)
    if (outcome.ok) setMatch(outcome.match)
  }

  return (
    <>
      <h2>{status(match)}</h2>
      <BoardView match={match} onMove={move} />
    </>
  )
}

function status({ result, turn }: Match): string {
  if (!result) return `Vez de ${turn}`
  return result.type === 'draw' ? 'Deu velha!' : `${result.mark} venceu!`
}
