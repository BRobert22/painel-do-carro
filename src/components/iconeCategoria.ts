import type { NomeIcone } from './Icone'

export function iconeCategoria(nome: string): NomeIcone {
  const n = nome.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  if (n.includes('manutencao')) return 'manutencao'
  if (n.includes('seguro')) return 'seguro'
  if (n.includes('ipva') || n.includes('licenciamento')) return 'documento'
  if (n.includes('multa')) return 'aviso'
  return 'despesa'
}
