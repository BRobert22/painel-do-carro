export type TipoCombustivel = 'gasolina_comum' | 'gasolina_aditivada' | 'etanol'

export interface Abastecimento {
  id: number
  data: string
  odometro: number
  litros: number
  valorPago: number
  tipo: TipoCombustivel
  tanqueCheio: boolean
  precoTabela: number | null
}

export type NovoAbastecimento = Omit<Abastecimento, 'id'>

export interface Despesa {
  id: number
  data: string
  odometro: number | null
  categoria: string
  descricao: string
  valor: number
  fornecedor: string | null
  /** Número de parcelas; `valor` é o total e `data` a da primeira parcela. 1 = à vista. */
  parcelas: number
}
