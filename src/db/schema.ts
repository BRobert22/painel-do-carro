import { sql } from 'drizzle-orm'
import {
  boolean,
  date,
  integer,
  numeric,
  pgEnum,
  pgTable,
  serial,
  text,
  uniqueIndex,
} from 'drizzle-orm/pg-core'

export const tipoCombustivelEnum = pgEnum('tipo_combustivel', [
  'gasolina_comum',
  'gasolina_aditivada',
  'etanol',
])

export const veiculo = pgTable('veiculo', {
  id: serial('id').primaryKey(),
  nome: text('nome').notNull(),
  placa: text('placa'),
  ano: integer('ano'),
  odometroInicial: integer('odometro_inicial'),
  capacidadeTanqueL: numeric('capacidade_tanque_l', { precision: 5, scale: 1 }),
})

export const abastecimento = pgTable('abastecimento', {
  id: serial('id').primaryKey(),
  veiculoId: integer('veiculo_id')
    .notNull()
    .references(() => veiculo.id),
  data: date('data', { mode: 'string' }).notNull(),
  odometro: integer('odometro').notNull(),
  litros: numeric('litros', { precision: 7, scale: 3 }).notNull(),
  valorPago: numeric('valor_pago', { precision: 10, scale: 2 }).notNull(),
  tipo: tipoCombustivelEnum('tipo').notNull(),
  tanqueCheio: boolean('tanque_cheio').notNull(),
  precoTabela: numeric('preco_tabela', { precision: 6, scale: 3 }),
})

export const categoria = pgTable(
  'categoria',
  {
    id: serial('id').primaryKey(),
    nome: text('nome').notNull().unique(),
    ativa: boolean('ativa').notNull().default(true),
  },
  (t) => [uniqueIndex('categoria_nome_lower_unique').on(sql`lower(${t.nome})`)],
)

export const despesa = pgTable('despesa', {
  id: serial('id').primaryKey(),
  veiculoId: integer('veiculo_id')
    .notNull()
    .references(() => veiculo.id),
  data: date('data', { mode: 'string' }).notNull(),
  odometro: integer('odometro'),
  categoriaId: integer('categoria_id')
    .notNull()
    .references(() => categoria.id),
  descricao: text('descricao').notNull(),
  valor: numeric('valor', { precision: 10, scale: 2 }).notNull(),
  fornecedor: text('fornecedor'),
  parcelas: integer('parcelas').notNull().default(1),
})

export const vencimento = pgTable('vencimento', {
  id: serial('id').primaryKey(),
  veiculoId: integer('veiculo_id')
    .notNull()
    .references(() => veiculo.id),
  descricao: text('descricao').notNull(),
  categoriaId: integer('categoria_id')
    .notNull()
    .references(() => categoria.id),
  dataAlvo: date('data_alvo', { mode: 'string' }),
  odometroAlvo: integer('odometro_alvo'),
  recorrente: boolean('recorrente').notNull(),
  intervaloMeses: integer('intervalo_meses'),
  intervaloKm: integer('intervalo_km'),
  valorEstimado: numeric('valor_estimado', { precision: 10, scale: 2 }),
  pago: boolean('pago').notNull().default(false),
  /** Peça cuja troca agendou este vencimento; ao registrar a troca, o vencimento aberto é concluído. */
  pecaId: integer('peca_id').references(() => peca.id, { onDelete: 'set null' }),
})

export const peca = pgTable(
  'peca',
  {
    id: serial('id').primaryKey(),
    nome: text('nome').notNull(),
    ativa: boolean('ativa').notNull().default(true),
    vidaUtilKm: integer('vida_util_km'),
    vidaUtilMeses: integer('vida_util_meses'),
    grupo: text('grupo'),
  },
  (t) => [uniqueIndex('peca_nome_lower_unique').on(sql`lower(${t.nome})`)],
)

export const troca = pgTable('troca', {
  id: serial('id').primaryKey(),
  veiculoId: integer('veiculo_id')
    .notNull()
    .references(() => veiculo.id),
  pecaId: integer('peca_id')
    .notNull()
    .references(() => peca.id),
  data: date('data', { mode: 'string' }).notNull(),
  odometro: integer('odometro').notNull(),
  odometroEstimado: boolean('odometro_estimado').notNull().default(false),
  observacao: text('observacao'),
  codigo: text('codigo'),
  valor: numeric('valor', { precision: 10, scale: 2 }),
  despesaId: integer('despesa_id').references(() => despesa.id),
})
