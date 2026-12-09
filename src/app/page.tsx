import Link from 'next/link'
import { listarAbastecimentos } from '../db/repos/abastecimentos'
import { listarDespesas } from '../db/repos/despesas'
import { existeVeiculo } from '../db/repos/veiculo'
import { listarVencimentosAbertos } from '../db/repos/vencimentos'
import {
  formatarData,
  formatarKmPorL,
  formatarLitros,
  formatarMoeda,
  hojeSaoPaulo,
} from '../lib/formato'
import { montarInicio } from '../lib/inicio'

export const dynamic = 'force-dynamic'

const ROTULO = { vencido: 'Vencido', proximo: 'Próximo', ok: 'Em dia' } as const

export default async function Inicio() {
  const temVeiculo = await existeVeiculo()
  const [abastecimentos, despesas, vencimentos] = temVeiculo
    ? await Promise.all([listarAbastecimentos(), listarDespesas(), listarVencimentosAbertos()])
    : [[], [], []]
  const i = montarInicio(abastecimentos, despesas, vencimentos, hojeSaoPaulo())

  return (
    <>
      <h1>Início</h1>
      <div className="cartoes">
        <div className="cartao">
          <span className="rotulo">Consumo médio (últimos 5 intervalos)</span>
          <strong>{i.consumoMedio === null ? '—' : `${formatarKmPorL(i.consumoMedio)} km/L`}</strong>
        </div>
        <div className="cartao">
          <span className="rotulo">Combustível no mês</span>
          <strong>{formatarMoeda(i.gastoCombustivelMes)}</strong>
        </div>
        <div className="cartao">
          <span className="rotulo">Despesas no mês</span>
          <strong>{formatarMoeda(i.gastoDespesasMes)}</strong>
        </div>
      </div>

      <h2>Último abastecimento</h2>
      {i.ultimo === null ? (
        <p className="vazio">Nenhum abastecimento registrado. <Link href="/abastecimentos">Registrar</Link></p>
      ) : (
        <div className="item" data-ultimo-abastecimento>
          <div className="linha">
            <strong>{formatarData(i.ultimo.data)}</strong>
            <span>{i.ultimo.odometro.toLocaleString('pt-BR')} km</span>
          </div>
          <div className="linha">
            <span>{formatarLitros(i.ultimo.litros)} L</span>
            <span>{formatarMoeda(i.ultimo.valorPago)}</span>
          </div>
        </div>
      )}

      <h2>Próximos vencimentos</h2>
      {i.vencimentos.length === 0 ? (
        <p className="vazio">Nenhum vencimento em aberto. <Link href="/vencimentos">Cadastrar</Link></p>
      ) : (
        <ul className="lista">
          {i.vencimentos.map((v) => (
            <li key={v.id} className="item" data-situacao={v.situacao}>
              <div className="linha">
                <strong>{v.descricao}</strong>
                <span className="selo">{ROTULO[v.situacao]}</span>
              </div>
              <div className="linha">
                <span>{v.dataAlvo ? `Até ${formatarData(v.dataAlvo)}` : ''}</span>
                <span>{v.odometroAlvo !== null ? `Aos ${v.odometroAlvo.toLocaleString('pt-BR')} km` : ''}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
