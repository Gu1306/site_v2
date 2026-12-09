// Roteiros de gravação da central de gestão (/gestao/roteiros).
// Cada arquivo .json em server/roteiros/ é uma coleção de vídeos. Coleção nova = arquivo novo.
// Ficam no servidor, atrás do login, porque trazem orientação interna da equipe:
// se fossem para o bundle do site, qualquer pessoa leria.
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const PASTA = fileURLToPath(new URL('./roteiros/', import.meta.url));
const texto = v => (typeof v === 'string' ? v.trim() : '');

/** Confere o formato de uma coleção e devolve só os campos que a página usa. */
export function normalizarColecao(bruto, origem = 'coleção') {
  const id = texto(bruto?.id); const titulo = texto(bruto?.titulo); const criadoEm = texto(bruto?.criadoEm);
  if (!id || !titulo || !/^\d{4}-\d{2}-\d{2}$/.test(criadoEm)) throw new Error(`${origem}: faltou id, titulo ou criadoEm (AAAA-MM-DD).`);
  if (!Array.isArray(bruto.videos) || bruto.videos.length === 0) throw new Error(`${origem}: sem vídeos.`);
  const vistos = new Set();
  const videos = bruto.videos.map(v => {
    const n = Number(v?.n);
    if (!Number.isInteger(n) || n < 1 || vistos.has(n)) throw new Error(`${origem}: número de vídeo inválido ou repetido (${v?.n}).`);
    vistos.add(n);
    const item = { n, titulo: texto(v.titulo), quem: texto(v.quem), duracao: texto(v.duracao), falta: texto(v.falta), mensagem: texto(v.mensagem), tela: texto(v.tela), legenda: texto(v.legenda) };
    if (!item.titulo || !item.quem || !item.mensagem) throw new Error(`${origem}: vídeo ${n} sem título, sem quem grava ou sem roteiro.`);
    return item;
  }).sort((a, b) => a.n - b.n);
  return { id, titulo, criadoEm, objetivo: texto(bruto.objetivo), ordem: texto(bruto.ordem), videos };
}

/** Lê todas as coleções da pasta, da mais nova para a mais antiga. */
export function lerRoteiros(pasta = PASTA) {
  const colecoes = readdirSync(pasta).filter(f => f.endsWith('.json')).map(f =>
    normalizarColecao(JSON.parse(readFileSync(pasta + f, 'utf8')), f));
  const ids = new Set(colecoes.map(c => c.id));
  if (ids.size !== colecoes.length) throw new Error('Duas coleções de roteiros com o mesmo id.');
  return colecoes.sort((a, b) => (a.criadoEm < b.criadoEm ? 1 : a.criadoEm > b.criadoEm ? -1 : 0));
}

export function criarServicoRoteiros(pasta = PASTA) {
  let cache = null;
  return { painel() { cache ||= { colecoes: lerRoteiros(pasta) }; return cache; } };
}
