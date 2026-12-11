// Dados fictícios para demonstração e prints (docs/screenshots). Roda só em banco cujo nome termina
// em `_demo`: nunca toca no banco de uso real. Uso: veja "Dados de demonstração" no README.
import 'dotenv/config'

const url = process.env.DATABASE_URL ?? ''
const nomeBanco = (() => {
  try {
    return new URL(url).pathname.replace(/^\//, '')
  } catch {
    return ''
  }
})()
if (!nomeBanco.endsWith('_demo')) {
  console.error(`DATABASE_URL aponta para "${nomeBanco}": o banco de demonstração deve terminar em _demo.`)
  process.exit(1)
}

async function main() {
  const { sql } = await import('../src/db/client')
  const { semear } = await import('../src/db/seed')
  const { atualizarVeiculo } = await import('../src/db/repos/veiculo')
  const { criarAbastecimento } = await import('../src/db/repos/abastecimentos')
  const { criarDespesa } = await import('../src/db/repos/despesas')
  const { criarPeca } = await import('../src/db/repos/pecas')
  const { criarTroca } = await import('../src/db/repos/trocas')
  const { criarVencimento } = await import('../src/db/repos/vencimentos')
  const { listarCategorias } = await import('../src/db/repos/categorias')
  const { CATALOGO_PECAS } = await import('../src/domain/catalogo-pecas')

  await sql`TRUNCATE troca, vencimento, despesa, abastecimento, peca, categoria, veiculo RESTART IDENTITY CASCADE`
  await semear()
  await atualizarVeiculo({
    nome: 'Honda Fit',
    placa: 'ABC1D23',
    ano: 2019,
    odometroInicial: 52_000,
    capacidadeTanqueL: 44,
  })

  // Abastecimentos: um a cada ~11 dias, de fev a dez/2026, com tanque cheio, alguns parciais e etanol.
  let odometro = 52_000
  let dia = Date.UTC(2026, 1, 3)
  const iso = (t: number) => new Date(t).toISOString().slice(0, 10)
  for (let i = 0; i < 28; i++) {
    const etanol = i % 4 === 3
    const parcial = i % 9 === 5
    const km = 440 + ((i * 37) % 90)
    odometro += km
    const kmPorL = etanol ? 8.4 : 11.9
    const litros = parcial ? 18 + (i % 5) : Math.round((km / kmPorL) * 10) / 10 + 0.4
    const tabela = etanol ? 4.49 + (i % 3) * 0.05 : 6.39 + (i % 4) * 0.06
    const desconto = i % 3 === 0 ? 0.97 : 1
    await criarAbastecimento({
      data: iso(dia),
      odometro,
      litros: Math.round(litros * 1000) / 1000,
      valorPago: Math.round(litros * tabela * desconto * 100) / 100,
      tipo: etanol ? 'etanol' : i % 7 === 6 ? 'gasolina_aditivada' : 'gasolina_comum',
      tanqueCheio: !parcial,
      precoTabela: Math.round(tabela * 1000) / 1000,
    })
    dia += (10 + (i % 3)) * 86_400_000
  }

  const categorias = await listarCategorias()
  const idCat = (nome: string) => {
    const c = categorias.find((x) => x.nome === nome)
    if (!c) throw new Error(`Categoria ${nome} não encontrada`)
    return c.id
  }

  // Despesas avulsas e parceladas.
  const despesas = [
    { data: '2026-01-20', categoria: 'IPVA', descricao: 'IPVA 2026', valor: 1_980, parcelas: 3, fornecedor: 'Detran' },
    { data: '2026-03-15', categoria: 'Seguro', descricao: 'Seguro anual', valor: 3_240, parcelas: 10, fornecedor: 'Porto Seguro' },
    { data: '2026-04-02', categoria: 'Licenciamento', descricao: 'Licenciamento 2026', valor: 160.23, parcelas: 1, fornecedor: 'Detran' },
    { data: '2026-05-18', categoria: 'Multas', descricao: 'Multa de velocidade', valor: 130.16, parcelas: 1, fornecedor: null },
    { data: '2026-06-09', categoria: 'Lavagem', descricao: 'Lavagem completa', valor: 85, parcelas: 1, fornecedor: 'Lava Rápido Sol' },
    { data: '2026-08-14', categoria: 'Estacionamento e pedágio', descricao: 'Pedágio viagem litoral', valor: 62.4, parcelas: 1, fornecedor: null },
    { data: '2026-10-03', categoria: 'Manutenção', descricao: 'Mão de obra: revisão geral', valor: 420, parcelas: 1, fornecedor: 'Oficina Central' },
    { data: '2026-11-21', categoria: 'Lavagem', descricao: 'Lavagem simples', valor: 45, parcelas: 1, fornecedor: 'Lava Rápido Sol' },
  ]
  for (const d of despesas) {
    await criarDespesa({
      data: d.data,
      odometro: null,
      categoriaId: idCat(d.categoria),
      descricao: d.descricao,
      valor: d.valor,
      fornecedor: d.fornecedor,
      parcelas: d.parcelas,
    })
  }

  // Peças (vida útil sugerida pelo catálogo) e trocas, algumas anteriores ao app.
  const pecaPorNome = new Map<string, number>()
  for (const nome of ['Óleo do motor', 'Filtro de óleo', 'Pastilhas de freio', 'Filtro de ar', 'Pneus', 'Bateria', 'Palhetas do limpador']) {
    const c = CATALOGO_PECAS.find((x) => x.nome === nome)
    if (!c) throw new Error(`Peça ${nome} fora do catálogo`)
    const p = await criarPeca({ nome: c.nome, vidaUtilKm: c.vidaUtilKm, vidaUtilMeses: c.vidaUtilMeses, grupo: c.grupo })
    pecaPorNome.set(nome, p.id)
  }
  const manutencao = idCat('Manutenção')
  const trocas = [
    { peca: 'Óleo do motor', data: '2025-06-10', odometro: 38_900, valor: 280, codigo: 'Selenia 5W30', parcelas: 1 },
    { peca: 'Óleo do motor', data: '2026-01-15', odometro: 51_600, valor: 290, codigo: 'Selenia 5W30', parcelas: 1 },
    { peca: 'Óleo do motor', data: '2026-08-20', odometro: 59_450, valor: 310, codigo: 'Selenia 5W30', parcelas: 1 },
    { peca: 'Filtro de óleo', data: '2026-08-20', odometro: 59_450, valor: 48, codigo: 'WO 160', parcelas: 1 },
    { peca: 'Pastilhas de freio', data: '2025-02-12', odometro: 37_000, valor: 360, codigo: null, parcelas: 1 },
    { peca: 'Filtro de ar', data: '2025-10-05', odometro: 47_500, valor: 55, codigo: 'ARL 6144', parcelas: 1 },
    { peca: 'Pneus', data: '2025-09-01', odometro: 45_000, valor: 2_400, codigo: 'Pirelli 185/60 R15', parcelas: 4 },
    { peca: 'Bateria', data: '2022-11-05', odometro: 31_000, valor: 520, codigo: null, parcelas: 1 },
    { peca: 'Bateria', data: '2025-12-20', odometro: 51_000, valor: 590, codigo: 'Moura 60Ah', parcelas: 2 },
  ]
  for (const t of trocas) {
    await criarTroca(
      {
        pecaId: pecaPorNome.get(t.peca)!,
        data: t.data,
        odometro: t.odometro,
        observacao: null,
        codigo: t.codigo,
        valor: t.valor,
        parcelas: t.parcelas,
      },
      manutencao,
    )
  }

  // Vencimentos: um atrasado, um próximo por data, um por km e um distante.
  const vencimentos = [
    { descricao: 'Licenciamento 2027', categoria: 'Licenciamento', dataAlvo: '2026-12-20', odometroAlvo: null, recorrente: true, intervaloMeses: 12, intervaloKm: null, valorEstimado: 165 },
    { descricao: 'IPVA 2027', categoria: 'IPVA', dataAlvo: '2027-01-20', odometroAlvo: null, recorrente: true, intervaloMeses: 12, intervaloKm: null, valorEstimado: 2_050 },
    { descricao: 'Revisão de 10.000 km', categoria: 'Manutenção', dataAlvo: null, odometroAlvo: odometro + 800, recorrente: true, intervaloMeses: null, intervaloKm: 10_000, valorEstimado: 650 },
    { descricao: 'Seguro anual', categoria: 'Seguro', dataAlvo: '2027-03-15', odometroAlvo: null, recorrente: true, intervaloMeses: 12, intervaloKm: null, valorEstimado: 3_400 },
    { descricao: 'Troca da correia dentada', categoria: 'Manutenção', dataAlvo: '2026-11-30', odometroAlvo: null, recorrente: false, intervaloMeses: null, intervaloKm: null, valorEstimado: 900 },
  ]
  for (const v of vencimentos) await criarVencimento(v)

  await sql.end()
  console.log(`Dados de demonstração criados em "${nomeBanco}" (odômetro final ${odometro} km).`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
