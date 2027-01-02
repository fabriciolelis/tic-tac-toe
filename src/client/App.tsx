import { useState } from 'react'
import { LocalMatchScreen } from './LocalMatchScreen'
import { ModeScreen } from './ModeScreen'

export function App() {
  const [mode, setMode] = useState<'local' | null>(null)

  return (
    <main>
      {mode === 'local' ? <LocalMatchScreen /> : <ModeScreen onLocal={() => setMode('local')} />}
    </main>
  )
}
