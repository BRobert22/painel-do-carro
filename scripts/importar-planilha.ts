import ExcelJS from 'exceljs'
import { count } from 'drizzle-orm'
import { db, sql } from '../src/db/client'
import { obterVeiculoId } from '../src/db/repos/veiculo'
import { abastecimento } from '../src/db/schema'
import { calcularIntervalos } from '../src/domain/consumo'
import type { Abastecimento } from '../src/domain/tipos'
import { mapearLinha, type LinhaPlanilha } from './mapear-linha'

function valorCelula(v: ExcelJS.CellValue): unknown {
  if (v !== null && typeof v === 'object' && !(v instanceof Date) && 'result' in v) {
    return v.result
  }
  return v
}

function numero(v: ExcelJS.CellValue): number | null {
  const x = valorCelula(v)
  return typeof x === 'number' && Number.isFinite(x) ? x : null
}

const soma = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const media = (xs: number[]) => (xs.length ? soma(xs) / xs.length : NaN)
const r2 = (n: number) => Math.round(n * 100) / 100

class Recusa extends Error {}

async function principal(caminho: string): Promise<void> {
  const wb = new ExcelJS.Workbook()
  await wb.xlsx.readFile(caminho)
  const ws = wb.getWorksheet('Gasolina')
  if (!ws) throw new Recusa('Aba "Gasolina" não encontrada')

  const colunas = new Map<string, number>()
  ws.getRow(1).eachCell((c, i) => colunas.set(String(c.value).trim(), i))
  const col = (nome: string) => {
    const i = colunas.get(nome)
    if (!i) throw new Recusa(`Coluna "${nome}" não encontrada`)
    return i
  }
  const cData = col('Data')
  const cOdo = col('Odômetro (km)')
  const cLitros = col('Litros')
  const cCheio = col('Preço/L (cheio)')
  const cTotal = col('Valor Total (R$)')
  const cConsumo = col('Consumo (km/L)')
  const cCashback = col('Cashback (R$)')
  const cCustoReal = col('Custo Real (R$)')

  const linhas: LinhaPlanilha[] = []
  const custoReal: number[] = []
  const consumos: number[] = []
  for (let r = 2; r <= ws.rowCount; r++) {
    const row = ws.getRow(r)
    const data = valorCelula(row.getCell(cData).value)
    if (!(data instanceof Date)) continue
    const odometro = numero(row.getCell(cOdo).value)
    const litros = numero(row.getCell(cLitros).value)
    const valorTotal = numero(row.getCell(cTotal).value)
    if (odometro === null || litros === null || valorTotal === null) {
      throw new Recusa(`Linha ${r}: odômetro, litros ou valor total ausente`)
    }
    linhas.push({
      data,
      odometro,
      litros,
      precoCheio: numero(row.getCell(cCheio).value),
      valorTotal,
      cashback: numero(row.getCell(cCashback).value),
    })
    const cr = numero(row.getCell(cCustoReal).value)
    if (cr === null) throw new Recusa(`Linha ${r}: Custo Real sem valor em cache`)
    custoReal.push(cr)
    const consumo = numero(row.getCell(cConsumo).value)
    if (consumo !== null) consumos.push(consumo)
  }

  const novos = linhas.map(mapearLinha)
  const veiculoId = await obterVeiculoId()

  const ordenados: Abastecimento[] = await db.transaction(async (tx) => {
    const [{ n }] = await tx.select({ n: count() }).from(abastecimento)
    if (n > 0) throw new Recusa(`A tabela abastecimento já tem ${n} linhas; importação recusada.`)

    const inseridos = await tx
      .insert(abastecimento)
      .values(
        novos.map((x) => ({
          veiculoId,
          data: x.data,
          odometro: x.odometro,
          litros: String(x.litros),
          valorPago: String(x.valorPago),
          tipo: x.tipo,
          tanqueCheio: x.tanqueCheio,
          precoTabela: x.precoTabela === null ? null : String(x.precoTabela),
        })),
      )
      .returning({ id: abastecimento.id })

    const somaPago = r2(soma(novos.map((x) => x.valorPago)))
    const somaPlanilha = r2(soma(custoReal))
    if (inseridos.length !== linhas.length) {
      throw new Recusa(`Contagem difere: ${inseridos.length} inseridos, ${linhas.length} linhas com data`)
    }
    if (Math.abs(somaPago - somaPlanilha) > 0.01) {
      throw new Recusa(`Somas diferem: pago ${somaPago.toFixed(2)} x Custo Real ${somaPlanilha.toFixed(2)}`)
    }
    return novos.map((x, i) => ({ id: inseridos[i].id, ...x }))
  })

  const intervalos = calcularIntervalos(ordenados)
  const kmLApp = media(intervalos.map((i) => i.kmPorL))
  const kmLPlanilha = media(consumos)
  const somaPago = r2(soma(novos.map((x) => x.valorPago)))
  console.log(`Importados: ${novos.length} abastecimentos`)
  console.log(`Soma valor pago: R$ ${somaPago.toFixed(2)} | Soma Custo Real (planilha): R$ ${r2(soma(custoReal)).toFixed(2)}`)
  console.log(
    `km/L médio: app ${kmLApp.toFixed(2)} (${intervalos.length} intervalos entre tanques cheios) | planilha ${kmLPlanilha.toFixed(2)} (${consumos.length} linhas; não separa parciais)`,
  )
}

const caminho = process.argv[2]
if (!caminho) {
  console.error('Uso: npm run importar -- <caminho.xlsx>')
  process.exit(1)
}
principal(caminho)
  .then(() => sql.end())
  .catch(async (e) => {
    console.error(e instanceof Recusa ? e.message : e)
    await sql.end().catch(() => {})
    process.exit(1)
  })
