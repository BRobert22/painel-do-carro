const BOM = '﻿'

/** Evita que o Excel interprete texto como fórmula (apenas células de texto). */
function neutralizar(s: string): string {
  return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s
}

function celula(v: string | number | null): string {
  if (v === null) return ''
  if (typeof v === 'number') return String(v).replace('.', ',')
  const s = neutralizar(v)
  return /[;"\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

/** CSV para Excel pt-BR: separador `;`, CRLF, BOM UTF-8, vírgula decimal. */
export function gerarCsv(colunas: string[], linhas: (string | number | null)[][]): string {
  const todas = [colunas, ...linhas]
  return BOM + todas.map((l) => l.map(celula).join(';')).join('\r\n') + '\r\n'
}
