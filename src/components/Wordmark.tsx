export default function Wordmark() {
  return <h1 className="app-title" aria-label="Euclidia">
    {Array.from('Σ∪CLIΔI∧', (symbol, index) => (
      <span className="app-title-letter" aria-hidden="true" key={index}>
        <span>{symbol}</span>
        <span>{'EUCLIDIA'[index]}</span>
      </span>
    ))}
  </h1>
}
