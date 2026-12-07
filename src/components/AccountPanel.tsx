import type { ReactNode } from 'react'
import Wordmark from './Wordmark'
import './AccountPanel.css'

export default function AccountPanel({ children }: { children: ReactNode }) {
  return <main className="account-screen"><section className="account-panel">
    <Wordmark />
    <svg className="account-circle" viewBox="0 0 240 240" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.2">
      <circle cx="120" cy="120" r="110" />
      <path d="M120 15a105 105 0 0 1 91 52.5" strokeWidth="3.5" />
      <path d="M120 32a88 88 0 0 1 76 44" />
      <g opacity=".75">
        {Array.from({ length: 12 }, (_, index) => (
          <g key={index} transform={`rotate(${index * 30 + 15} 120 120)`}>
            <circle cx="120" cy="24" r="2.5" />
            <path d="M109 24l-3 2 3 2m22-4 3 2-3 2" />
          </g>
        ))}
      </g>
      <g transform="translate(120 120) scale(.88) translate(-120 -120)">
      <path d="M65 127.3Q64 101 94 88.8M146 88.8Q176 101 175 127.3M88 177.9Q120 202 152 177.9" strokeWidth="1.7" />
      <path d="m70 110 2-6-6 1m101-2 2 6 1-6m-53 83 5 4-5 4" strokeWidth="1.7" />
      {[[120, 76], [69, 156], [171, 156]].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}><circle r="29" /><circle r="11" /></g>
      ))}
      <g className="account-circle-runes" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path stroke="#edcc68" d="M120 83V69m-6 4 6 4 6-4" />
        <path stroke="#87cc9d" d="m115 60 5-6 5 6" />
        <path stroke="#6caee9" d="M69 150v12m-7-5 7 5 7-5" />
        <path stroke="#87cce8" d="m52 157 6 7-8 2z" />
        <path stroke="#e98261" d="M169 149v14m0-8 7 5" />
        <path stroke="#e8ab68" d="m186 157 7 5-7 4z" />
      </g>
      </g>
    </svg>
    {children}
  </section></main>
}
