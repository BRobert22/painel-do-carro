import { asc, eq } from 'drizzle-orm'
import { db } from '../client'
import { paraNumero } from '../numero'
import { veiculo } from '../schema'

export interface Veiculo {
  id: number
  nome: string
  placa: string | null
  ano: number | null
  odometroInicial: number | null
  capacidadeTanqueL: number | null
}

export async function obterVeiculoId(): Promise<number> {
  const [linha] = await db
    .select({ id: veiculo.id })
    .from(veiculo)
    .orderBy(asc(veiculo.id))
    .limit(1)
  if (!linha) throw new Error('Veículo não cadastrado (rode db:seed)')
  return linha.id
}

export async function obterVeiculo(): Promise<Veiculo> {
  const [l] = await db.select().from(veiculo).orderBy(asc(veiculo.id)).limit(1)
  if (!l) throw new Error('Veículo não cadastrado (rode db:seed)')
  return {
    id: l.id,
    nome: l.nome,
    placa: l.placa,
    ano: l.ano,
    odometroInicial: l.odometroInicial,
    capacidadeTanqueL: paraNumero(l.capacidadeTanqueL),
  }
}

export async function atualizarVeiculo(dados: Omit<Veiculo, 'id'>): Promise<void> {
  const id = await obterVeiculoId()
  await db
    .update(veiculo)
    .set({
      nome: dados.nome,
      placa: dados.placa,
      ano: dados.ano,
      odometroInicial: dados.odometroInicial,
      capacidadeTanqueL:
        dados.capacidadeTanqueL === null ? null : String(dados.capacidadeTanqueL),
    })
    .where(eq(veiculo.id, id))
}

export async function existeVeiculo(): Promise<boolean> {
  const [linha] = await db.select({ id: veiculo.id }).from(veiculo).limit(1)
  return Boolean(linha)
}
