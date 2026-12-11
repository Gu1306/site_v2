// Reserva de vaga do Ice Mind Experience. O ClickUp é o registro durável: cada
// tarefa da lista é um inscrito. A página só enxerga contagens e o próprio código
// da reserva — nunca o token nem a tarefa crua.
import { randomBytes } from 'node:crypto';
import { PublicError } from './fortalecimento.mjs';

export const ICE_MIND = {
  // Lista "Ice Mind Experience — 13/12/2026 — Inscrições" (pasta Marketing).
  lista: '1400420000017100',
  // Reduzida a 5 em 10/12/2026 e reaberta para 10 em 11/12/2026 (pedidos do Gustavo).
  // Subir o número reabre vagas.
  capacidade: 10,
  // A reserva sem Pix guarda a vaga por 24 h. Depois disso ela deixa de contar e a
  // vaga volta para o site sozinha; a tarefa continua no ClickUp até alguém apagar.
  reservaValeMs: 24 * 3600 * 1000,
  // Desde 11/12/2026 o valor é R$ 165 para todo mundo: o cupom JUVI (de R$ 200 por
  // R$ 165, criado para a Juliana Vinha) passou a ser aplicado automaticamente pela
  // página, sem ninguém digitar nada (pedido do Gustavo). `valorCheio` é só o texto riscado.
  valor: 165,
  valorCheio: 200,
  cupom: 'JUVI',
  pix: { chave: '51709083000123', titular: 'CAREFIT CLUB LTDA', cidade: 'RIBEIRAO PRETO' },
  // Depois deste horário a página deixa de reservar e volta para a lista de espera.
  encerraEm: Date.parse('2026-12-13T08:30:00-03:00'),
  // Quanto tempo a contagem de vagas fica em memória antes de perguntar ao ClickUp de novo.
  cacheMs: 20_000,
};

// Pix "copia e cola" estático (padrão EMV do Banco Central), com valor e identificador
// da reserva. É o mesmo texto que um QR Code carregaria; todo banco aceita colar.
const campo = (id, valor) => id + String(valor.length).padStart(2, '0') + valor;
const simples = texto => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9 .-]/g, '').toUpperCase();
export function crc16(texto) {
  let crc = 0xffff;
  for (const byte of Buffer.from(texto, 'ascii')) {
    crc ^= byte << 8;
    for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}
export function gerarPixCopiaECola({ chave, nome, cidade, valor, txid }) {
  const identificador = String(txid || '***').replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || '***';
  const conta = campo('00', 'br.gov.bcb.pix') + campo('01', chave);
  const payload = campo('00', '01') + campo('26', conta) + campo('52', '0000') + campo('53', '986')
    + (valor ? campo('54', Number(valor).toFixed(2)) : '')
    + campo('58', 'BR') + campo('59', simples(nome).slice(0, 25)) + campo('60', simples(cidade).slice(0, 15))
    + campo('62', campo('05', identificador)) + '6304';
  return payload + crc16(payload);
}

// Telefone brasileiro em dígitos: aceita com ou sem +55, pontuação e espaços.
export function normalizarTelefone(valor) {
  let digitos = String(valor || '').replace(/\D/g, '');
  if ((digitos.length === 12 || digitos.length === 13) && digitos.startsWith('55')) digitos = digitos.slice(2);
  if (digitos.length < 10 || digitos.length > 11 || digitos[0] === '0') throw new PublicError('Confira o WhatsApp: DDD + número.');
  const ddd = digitos.slice(0, 2); const resto = digitos.slice(2);
  // Mesmo formato do CRM (+55 DD XXXXX XXXX), para a busca por telefone achar depois.
  return { digitos, formatado: `+55 ${ddd} ${resto.slice(0, resto.length - 4)} ${resto.slice(-4)}` };
}

function limpar(valor, rotulo, max, obrigatorio = true) {
  if (typeof valor !== 'string' || valor.length > max || (obrigatorio && valor.trim().length < 2)) throw new PublicError(`Confira ${rotulo}.`);
  return valor.trim().replace(/\s+/g, ' ');
}

// Código curto, legível por telefone, sem letras que se confundem (0/O, 1/I/L).
const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export function gerarCodigo(existentes = new Set(), aleatorio = () => randomBytes(4)) {
  for (let tentativa = 0; tentativa < 20; tentativa++) {
    const bytes = aleatorio();
    const codigo = 'IM' + Array.from(bytes, b => ALFABETO[b % ALFABETO.length]).join('');
    if (!existentes.has(codigo)) return codigo;
  }
  throw new PublicError('Não foi possível gerar o código da reserva. Tente de novo.', 503);
}
const codigoDe = tarefa => /\bIM[A-Z2-9]{4}\b/.exec(tarefa.name || '')?.[0] || null;
const telefoneDe = tarefa => { const m = /WhatsApp:\s*([+\d][\d\s().-]{9,})/.exec(tarefa.text_content || tarefa.description || ''); try { return m ? normalizarTelefone(m[1]).digitos : null; } catch { return null; } };

// Uma tarefa conta como vaga ocupada quando foi confirmada (qualquer status que não
// seja "pendente") ou quando ainda está dentro da janela de 24 h do Pix. Tag
// "cancelado" tira a tarefa da conta sem precisar apagar.
export function classificar(tarefas, agora, regras = ICE_MIND) {
  const ocupadas = []; const expiradas = [];
  for (const t of tarefas) {
    if (t.parent) continue;
    if ((t.tags || []).some(tag => /cancelad/i.test(tag.name))) continue;
    const status = String(t.status?.status || '').toLowerCase();
    const pendente = status === 'pendente' || t.status?.type === 'open';
    if (pendente && agora - Number(t.date_created) > regras.reservaValeMs) { expiradas.push(t); continue; }
    ocupadas.push(t);
  }
  const confirmadas = ocupadas.filter(t => String(t.status?.status || '').toLowerCase() !== 'pendente' && t.status?.type !== 'open').length;
  return { ocupadas, expiradas, confirmadas, aguardando: ocupadas.length - confirmadas, restantes: Math.max(0, regras.capacidade - ocupadas.length) };
}

export function criarServicoIceMind(api, { agora = () => Date.now(), regras = ICE_MIND, aleatorio } = {}) {
  let cache = null; let fila = Promise.resolve();
  const serializar = fn => { const proxima = fila.then(fn, fn); fila = proxima.catch(() => {}); return proxima; };

  async function tarefas() {
    const todas = [];
    for (let pagina = 0; pagina < 20; pagina++) {
      const r = await api(`/list/${regras.lista}/task?include_closed=true&subtasks=false&page=${pagina}`);
      todas.push(...(r.tasks || []));
      if (!r.tasks?.length || r.last_page) break;
    }
    return todas;
  }
  const aberto = () => agora() < regras.encerraEm;

  async function vagas(forcar = false) {
    if (!forcar && cache && agora() - cache.em < regras.cacheMs) return cache.dados;
    const { restantes, confirmadas, aguardando } = classificar(await tarefas(), agora(), regras);
    const dados = { aberto: aberto(), capacidade: regras.capacidade, restantes, confirmadas, aguardando, valor: regras.valor };
    cache = { em: agora(), dados };
    return dados;
  }

  function validar(entrada) {
    if (!entrada || typeof entrada !== 'object') throw new PublicError('Conteúdo inválido.');
    const nome = limpar(entrada.nome, 'o nome', 80);
    if (!/\s/.test(nome)) throw new PublicError('Escreva nome e sobrenome.');
    const telefone = normalizarTelefone(entrada.whatsapp);
    const email = limpar(entrada.email, 'o e-mail', 120).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new PublicError('Confira o e-mail.');
    if (entrada.triagem !== true) throw new PublicError('Confirme que leu as contraindicações.');
    // Campo invisível para gente: robô que preenche tudo cai aqui.
    if (entrada.site) throw new PublicError('Não foi possível reservar.', 400);
    return { nome, telefone, email, atletaCarefit: entrada.atletaCarefit === true };
  }

  const resposta = (codigo, restantes, repetida = false) => ({
    codigo, repetida, restantes, valor: regras.valor,
    pix: { ...regras.pix, copiaECola: gerarPixCopiaECola({ chave: regras.pix.chave, nome: regras.pix.titular, cidade: regras.pix.cidade, valor: regras.valor, txid: 'ICEMIND' + codigo }) },
  });

  async function reservar(entrada) {
    const dados = validar(entrada);
    if (!aberto()) throw new PublicError('As reservas pela página encerraram. Fale com a gente no WhatsApp.', 409);
    return serializar(async () => {
      const todas = await tarefas();
      const { ocupadas, restantes } = classificar(todas, agora(), regras);
      // A mesma pessoa clicando de novo recebe a mesma reserva, não uma segunda vaga.
      const repetida = ocupadas.find(t => telefoneDe(t) === dados.telefone.digitos);
      if (repetida) { const codigo = codigoDe(repetida) || gerarCodigo(new Set(), aleatorio); return resposta(codigo, restantes, true); }
      if (restantes <= 0) throw new PublicError(`As ${regras.capacidade} vagas estão reservadas. Entre na lista de espera pelo WhatsApp: se alguém desistir, você é avisado primeiro.`, 409);
      const codigo = gerarCodigo(new Set(todas.map(codigoDe).filter(Boolean)), aleatorio);
      const quando = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' }).format(new Date(agora()));
      const descricao = [
        `**Reserva pelo site** — Ice Mind Experience, domingo 13/12/2026`,
        ``,
        `- Código: **${codigo}**`,
        `- WhatsApp: ${dados.telefone.formatado}`,
        `- E-mail: ${dados.email}`,
        `- Atleta CareFit: ${dados.atletaCarefit ? 'sim' : 'não'}`,
        `- Leu as contraindicações: sim (${quando})`,
        `- Pix esperado: R$ ${regras.valor},00 · identificador ICEMIND${codigo}${regras.cupom ? ` · cupom ${regras.cupom} aplicado automaticamente (de R$ ${regras.valorCheio},00)` : ''}`,
        ``,
        `Quando o Pix chegar, mover para **em progresso** (vaga confirmada). Se não pagar em 24 h, a vaga volta para o site sozinha; apagar a tarefa ou marcar a tag "cancelado".`,
      ].join('\n');
      await api(`/list/${regras.lista}/task`, 'POST', { name: `${dados.nome} — ${codigo}`, markdown_content: descricao, status: 'pendente', tags: ['site'], notify_all: false });
      cache = null;
      return resposta(codigo, restantes - 1);
    });
  }

  return { vagas, reservar };
}
