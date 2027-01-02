export function ModeScreen({ onLocal }: { onLocal: () => void }) {
  return (
    <>
      <h1>Jogo da velha</h1>
      <button type="button" className="big primary" onClick={onLocal}>
        Jogar neste aparelho
      </button>
      <button type="button" className="big" disabled>
        Jogar online com um amigo
        <small>Ainda não disponível</small>
      </button>
    </>
  )
}
