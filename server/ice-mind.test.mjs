import test from 'node:test';
import assert from 'node:assert/strict';
import { classificar, crc16, criarServicoIceMind, gerarCodigo, gerarPixCopiaECola, ICE_MIND, normalizarTelefone } from './ice-mind.mjs';
import { createServer, passwordHash } from './index.mjs';

const HORA = 3600 * 1000;
const AGORA = Date.parse('2026-12-01T12:00:00-03:00');
const tarefa = (extra = {}) => ({ id: 'abc', name: 'Fulana Silva — IMABCD', status: { status: 'pendente', type: 'open' }, date_created: String(AGORA - HORA), tags: [], text_content: 'WhatsApp: +55 16 99999 0000', ...extra });

test('crc16 bate com o exemplo oficial do Pix', () => {
  const exemplo = '00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***6304';
  assert.equal(crc16(exemplo), '1D3D');
});

test('o copia e cola leva a chave, o valor, o titular e o identificador da reserva', () => {
  const texto = gerarPixCopiaECola({ chave: '51709083000123', nome: 'CAREFIT CLUB LTDA', cidade: 'Ribeirão Preto', valor: 200, txid: 'ICEMIND-IMABCD' });
  assert.match(texto, /^000201/);
  assert.match(texto, /0014br\.gov\.bcb\.pix011451709083000123/);
  assert.match(texto, /5406200\.00/);
  assert.match(texto, /5917CAREFIT CLUB LTDA/);
  assert.match(texto, /6014RIBEIRAO PRETO/);
  assert.match(texto, /62170513ICEMINDIMABCD/);
  assert.equal(crc16(texto.slice(0, -4)), texto.slice(-4));
});

test('telefone aceita vários formatos e sai no padrão do CRM', () => {
  for (const v of ['(16) 99999-0000', '16999990000', '+55 16 99999 0000', '5516999990000']) assert.equal(normalizarTelefone(v).formatado, '+55 16 99999 0000');
  assert.equal(normalizarTelefone('1633330000').formatado, '+55 16 3333 0000');
  assert.throws(() => normalizarTelefone('99999'), /DDD/);
});

test('o código nunca repete um existente nem usa letras ambíguas', () => {
  const codigo = gerarCodigo(new Set(), () => Buffer.from([0, 1, 2, 3]));
  assert.equal(codigo, 'IMABCD');
  let vez = 0;
  const outro = gerarCodigo(new Set(['IMABCD']), () => (vez++ === 0 ? Buffer.from([0, 1, 2, 3]) : Buffer.from([4, 5, 6, 7])));
  assert.equal(outro, 'IMEFGH');
  assert.doesNotMatch(gerarCodigo(new Set(), () => Buffer.from([255, 254, 253, 252])).slice(2), /[01OIL]/);
});

test('pendente há mais de 24 h deixa de ocupar vaga; confirmada e concluída ocupam; cancelada não', () => {
  const tarefas = [
    tarefa(),
    tarefa({ id: 'velha', name: 'Velha — IMVVVV', date_created: String(AGORA - 25 * HORA) }),
    tarefa({ id: 'paga', name: 'Paga — IMPPPP', status: { status: 'em progresso', type: 'custom' }, date_created: String(AGORA - 72 * HORA) }),
    tarefa({ id: 'feita', name: 'Feita — IMFFFF', status: { status: 'concluído', type: 'closed' }, date_created: String(AGORA - 72 * HORA) }),
    tarefa({ id: 'cancelada', name: 'Cancelada — IMCCCC', status: { status: 'em progresso', type: 'custom' }, tags: [{ name: 'cancelado' }] }),
  ];
  const r = classificar(tarefas, AGORA);
  assert.equal(r.ocupadas.length, 3);
  assert.equal(r.expiradas.length, 1);
  assert.equal(r.confirmadas, 2);
  assert.equal(r.aguardando, 1);
  assert.equal(r.restantes, ICE_MIND.capacidade - 3);
});

function apiFalsa(iniciais = []) {
  const estado = { tarefas: [...iniciais], criadas: [] };
  const api = async (caminho, metodo = 'GET', corpo) => {
    if (metodo === 'GET') return { tasks: estado.tarefas, last_page: true };
    estado.criadas.push(corpo);
    estado.tarefas.push({ id: 't' + estado.criadas.length, name: corpo.name, status: { status: corpo.status, type: 'open' }, date_created: String(AGORA), tags: [], text_content: corpo.markdown_content });
    return { id: 't' + estado.criadas.length };
  };
  return { api, estado };
}
const entrada = { nome: 'Maria Souza', whatsapp: '(16) 98888-7777', email: 'maria@exemplo.com', triagem: true };

test('reservar cria a tarefa, devolve código e Pix, e a mesma pessoa não ocupa duas vagas', async () => {
  const { api, estado } = apiFalsa();
  const servico = criarServicoIceMind(api, { agora: () => AGORA, aleatorio: () => Buffer.from([0, 1, 2, 3]) });
  const r = await servico.reservar(entrada);
  assert.equal(r.codigo, 'IMABCD');
  assert.equal(r.restantes, ICE_MIND.capacidade - 1);
  assert.equal(r.repetida, false);
  assert.match(r.pix.copiaECola, /ICEMINDIMABCD/);
  // Desde 11/12/2026 o Pix sai com R$ 165 para todo mundo (cupom JUVI aplicado automaticamente).
  assert.equal(r.valor, 165);
  assert.match(r.pix.copiaECola, /5406165\.00/);
  assert.match(estado.criadas[0].markdown_content, /Pix esperado: R\$ 165,00 .* cupom JUVI aplicado automaticamente/);
  assert.equal(estado.criadas[0].name, 'Maria Souza — IMABCD');
  assert.equal(estado.criadas[0].status, 'pendente');
  assert.match(estado.criadas[0].markdown_content, /\+55 16 98888 7777/);
  const outra = await servico.reservar({ ...entrada, nome: 'Maria S. Souza' });
  assert.equal(outra.codigo, 'IMABCD');
  assert.equal(outra.repetida, true);
  assert.equal(estado.criadas.length, 1);
});

test('com todas as vagas ocupadas a reserva é recusada com 409', async () => {
  const cheias = Array.from({ length: ICE_MIND.capacidade }, (_, i) => tarefa({ id: 'c' + i, name: `Pessoa ${i} — IMAAA${i}`, text_content: `WhatsApp: +55 16 9000${i} 0000`, status: { status: 'em progresso', type: 'custom' } }));
  const servico = criarServicoIceMind(apiFalsa(cheias).api, { agora: () => AGORA });
  assert.equal((await servico.vagas()).restantes, 0);
  await assert.rejects(servico.reservar(entrada), e => e.status === 409 && /lista de espera/.test(e.message));
});

test('a validação recusa nome curto, e-mail torto, triagem sem aceite e o campo isca', async () => {
  const servico = criarServicoIceMind(apiFalsa().api, { agora: () => AGORA });
  await assert.rejects(servico.reservar({ ...entrada, nome: 'Maria' }), /nome e sobrenome/);
  await assert.rejects(servico.reservar({ ...entrada, email: 'maria' }), /e-mail/);
  await assert.rejects(servico.reservar({ ...entrada, triagem: false }), /contraindicações/);
  await assert.rejects(servico.reservar({ ...entrada, site: 'http://spam' }), e => e.status === 400);
});

test('depois do horário do evento a página não reserva mais', async () => {
  const servico = criarServicoIceMind(apiFalsa().api, { agora: () => ICE_MIND.encerraEm + 1 });
  assert.equal((await servico.vagas()).aberto, false);
  await assert.rejects(servico.reservar(entrada), e => e.status === 409);
});

// A porta HTTP: pública para ler vagas e reservar, com Origin e JSON obrigatórios no POST.
const base = { PORTAL_ORIGIN: 'https://carefit.example', PORTAL_SESSION_SECRET: 'd'.repeat(64), PORTAL_USERS_JSON: JSON.stringify({ gustavo: passwordHash('senha-g') }), CLICKUP_API_TOKEN: 'fake-test-token' };
const fechamento = { atletas: async () => ({ lidoEm: Date.now(), atletas: [] }), listas: async () => ({ lidoEm: Date.now(), sessoes: [], fortalecimento: [], yoga: [] }) };
async function comServidor(iceMind, usar) {
  const server = createServer(base, {}, {}, fechamento, { disponivel: false, fila: async () => { throw new Error('sem whatsapp'); } }, {}, {}, iceMind);
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  try { await usar(`http://127.0.0.1:${server.address().port}`); } finally { server.close(); }
}

test('GET /api/ice-mind/vagas é público e POST exige Origin oficial com JSON', async () => {
  const servico = criarServicoIceMind(apiFalsa().api, { agora: () => AGORA, aleatorio: () => Buffer.from([0, 1, 2, 3]) });
  await comServidor(servico, async url => {
    const vagas = await fetch(url + '/api/ice-mind/vagas');
    assert.equal(vagas.status, 200);
    assert.equal((await vagas.json()).restantes, ICE_MIND.capacidade);
    const semOrigin = await fetch(url + '/api/ice-mind/reservas', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(entrada) });
    assert.equal(semOrigin.status, 403);
    const ok = await fetch(url + '/api/ice-mind/reservas', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: base.PORTAL_ORIGIN }, body: JSON.stringify(entrada) });
    assert.equal(ok.status, 201);
    const corpo = await ok.json();
    assert.equal(corpo.codigo, 'IMABCD');
    assert.equal(corpo.pix.chave, '51709083000123');
    assert.equal((await (await fetch(url + '/api/ice-mind/vagas')).json()).restantes, ICE_MIND.capacidade - 1);
  });
});

test('sem o serviço configurado a porta responde 503 e a página cai no WhatsApp', async () => {
  await comServidor(null, async url => {
    assert.equal((await fetch(url + '/api/ice-mind/vagas')).status, 503);
  });
});
