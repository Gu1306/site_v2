import test from 'node:test';
import assert from 'node:assert/strict';
import { criarServicoRoteiros, lerRoteiros, normalizarColecao } from './roteiros.mjs';

const video = (n, extra = {}) => ({ n, titulo: `Vídeo ${n}`, quem: 'Lívia', mensagem: 'Oi! Segue o roteiro.', ...extra });
const colecao = (extra = {}) => ({ id: 'teste', titulo: 'Teste', criadoEm: '2026-12-08', videos: [video(2), video(1)], ...extra });

test('as coleções publicadas no repositório estão no formato certo', () => {
  const colecoes = lerRoteiros();
  assert.ok(colecoes.length >= 1);
  const recovery = colecoes.find(c => c.id === '2026-12-08-recovery-fura-bolha');
  assert.equal(recovery.videos.length, 8);
  assert.deepEqual(recovery.videos.map(v => v.n), [1, 2, 3, 4, 5, 6, 7, 8]);
  for (const v of recovery.videos) assert.ok(v.mensagem.length > 300, `vídeo ${v.n} com roteiro curto demais`);
});

test('nenhum roteiro publicado chama o profissional de educação física pelo termo errado', () => {
  for (const c of lerRoteiros()) for (const v of c.videos) {
    assert.doesNotMatch(`${v.mensagem} ${v.legenda} ${v.tela}`, /educador(a)? físic/i, `${c.id} vídeo ${v.n}`);
  }
});

test('ordena os vídeos pelo número', () => {
  assert.deepEqual(normalizarColecao(colecao()).videos.map(v => v.n), [1, 2]);
});

test('recusa coleção sem data, sem vídeo ou com número repetido', () => {
  assert.throws(() => normalizarColecao(colecao({ criadoEm: '08/12/2026' })), /criadoEm/);
  assert.throws(() => normalizarColecao(colecao({ videos: [] })), /sem vídeos/);
  assert.throws(() => normalizarColecao(colecao({ videos: [video(1), video(1)] })), /repetido/);
});

test('recusa vídeo sem roteiro', () => {
  assert.throws(() => normalizarColecao(colecao({ videos: [video(1, { mensagem: ' ' })] })), /sem roteiro/);
});

test('o serviço devolve as coleções da mais nova para a mais antiga', () => {
  const { colecoes } = criarServicoRoteiros().painel();
  const datas = colecoes.map(c => c.criadoEm);
  assert.deepEqual(datas, [...datas].sort().reverse());
});
