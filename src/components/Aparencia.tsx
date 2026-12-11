'use client'

import { useEffect, useState } from 'react'

type Escolha = 'sistema' | 'claro' | 'escuro'

const OPCOES: { valor: Escolha; rotulo: string }[] = [
  { valor: 'sistema', rotulo: 'Sistema' },
  { valor: 'claro', rotulo: 'Claro' },
  { valor: 'escuro', rotulo: 'Escuro' },
]

function lerEscolha(): Escolha {
  const t = localStorage.getItem('tema')
  return t === 'claro' || t === 'escuro' ? t : 'sistema'
}

function aplicar(escolha: Escolha): void {
  const escuro =
    escolha === 'escuro' ||
    (escolha === 'sistema' && matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.dataset.theme = escuro ? 'dark' : 'light'
}

/** Controle segmentado Sistema, Claro, Escuro. O padrão é Sistema. */
export function Aparencia() {
  const [escolha, setEscolha] = useState<Escolha>('sistema')

  useEffect(() => {
    setEscolha(lerEscolha())
    // No modo Sistema, acompanha a troca de tema do aparelho.
    const mq = matchMedia('(prefers-color-scheme: dark)')
    const aoMudar = () => {
      if (lerEscolha() === 'sistema') aplicar('sistema')
    }
    mq.addEventListener('change', aoMudar)
    return () => mq.removeEventListener('change', aoMudar)
  }, [])

  function escolher(valor: Escolha) {
    setEscolha(valor)
    if (valor === 'sistema') localStorage.removeItem('tema')
    else localStorage.setItem('tema', valor)
    aplicar(valor)
  }

  return (
    <div className="seg" role="radiogroup" aria-label="Aparência">
      {OPCOES.map((o) => (
        <label key={o.valor}>
          <input
            type="radio"
            name="aparencia"
            value={o.valor}
            checked={escolha === o.valor}
            onChange={() => escolher(o.valor)}
          />
          <span>{o.rotulo}</span>
        </label>
      ))}
    </div>
  )
}
