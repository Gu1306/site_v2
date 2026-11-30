/* =========================================================================
 *  Cliente da reserva do Ice Mind Experience.
 *
 *  Do outro lado está o próprio servidor do site (server/ice-mind.mjs), que
 *  grava cada reserva como tarefa numa lista do ClickUp e devolve o código e
 *  o Pix "copia e cola" com o valor já preenchido. O navegador nunca toca no
 *  ClickUp. Em desenvolvimento o Vite encaminha /api/ice-mind para a porta 3000.
 * ========================================================================= */

export interface VagasIceMind {
  aberto: boolean;
  capacidade: number;
  restantes: number;
  confirmadas: number;
  aguardando: number;
  valor: number;
}

export interface DadosReserva {
  nome: string;
  whatsapp: string;
  email: string;
  triagem: boolean;
  atletaCarefit: boolean;
  /** Campo isca, invisível; fica vazio para pessoas. */
  site?: string;
}

export interface ReservaIceMind {
  codigo: string;
  repetida: boolean;
  restantes: number;
  valor: number;
  pix: { chave: string; titular: string; cidade: string; copiaECola: string };
}

export class ErroReserva extends Error {
  constructor(message: string, public status: number) { super(message); }
}

async function ler<T>(res: Response): Promise<T> {
  let dados: { error?: string } & T;
  try { dados = await res.json(); } catch { throw new ErroReserva("A resposta veio incompleta. Tente de novo.", res.status); }
  if (!res.ok) throw new ErroReserva(dados.error || "Não foi possível concluir. Tente de novo.", res.status);
  return dados;
}

export async function buscarVagas(): Promise<VagasIceMind> {
  const res = await fetch("/api/ice-mind/vagas", { headers: { Accept: "application/json" } });
  return ler<VagasIceMind>(res);
}

export async function reservarVaga(dados: DadosReserva): Promise<ReservaIceMind> {
  const res = await fetch("/api/ice-mind/reservas", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(dados),
  });
  return ler<ReservaIceMind>(res);
}
