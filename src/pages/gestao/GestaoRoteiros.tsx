import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, CircleAlert, Copy } from 'lucide-react';
import { ApiError, apiGestao, Carregando, TelaLogin, Titulo, Topo, useSessaoGestao } from './acesso';

type Video = { n: number; titulo: string; quem: string; duracao: string; falta: string; mensagem: string; tela: string; legenda: string };
type Colecao = { id: string; titulo: string; criadoEm: string; objetivo: string; ordem: string; videos: Video[] };
type Roteiros = { colecoes: Colecao[] };

// "Gravado" fica só neste navegador: é um lembrete pessoal, não um registro da equipe.
const CHAVE = 'carefit_roteiros_gravados_v1';
function lerGravados(): string[] {
  try { const v = JSON.parse(localStorage.getItem(CHAVE) || '[]'); return Array.isArray(v) ? v.map(String) : []; }
  catch { return []; }
}

const ddmmaaaa = (dia: string) => `${dia.slice(8, 10)}/${dia.slice(5, 7)}/${dia.slice(0, 4)}`;

function BotaoCopiar({ texto, rotulo }: { texto: string; rotulo: string }) {
  const [estado, setEstado] = useState<'' | 'ok' | 'erro'>('');
  return (
    <button type="button" className="gs-botao" onClick={async () => {
      try { await navigator.clipboard.writeText(texto); setEstado('ok'); }
      catch { setEstado('erro'); }
      setTimeout(() => setEstado(''), 2500);
    }}>
      {estado === 'ok' ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
      <span aria-live="polite">{estado === 'ok' ? 'Copiado' : estado === 'erro' ? 'Não copiou: selecione o texto' : rotulo}</span>
    </button>
  );
}

function CartaoVideo({ video, gravado, onGravado }: { video: Video; gravado: boolean; onGravado: (v: boolean) => void }) {
  return (
    <details className={'gs-rt-video' + (gravado ? ' gs-rt-gravado' : '')}>
      <summary>
        <span className="gs-rt-num">{video.n}</span>
        <span className="gs-rt-resumo">
          <strong>{video.titulo}</strong>
          <small>{video.quem}{video.duracao && <> · {video.duracao}</>}</small>
        </span>
        <span className={'gs-ct-chip ' + (gravado ? 'gs-ct-ok' : video.falta ? 'gs-ct-atencao' : 'gs-ct-prog')}>
          {gravado ? 'gravado' : video.falta ? 'falta algo' : 'pronto para gravar'}
        </span>
      </summary>
      <div className="gs-rt-corpo">
        {video.falta && !gravado && <p className="gs-aviso"><CircleAlert size={16} aria-hidden="true" /> <span><b>Antes de gravar:</b> {video.falta}.</span></p>}
        <div className="gs-rt-acoes">
          <BotaoCopiar texto={video.mensagem} rotulo="Copiar roteiro para o WhatsApp" />
          {video.legenda && <BotaoCopiar texto={video.legenda} rotulo="Copiar legenda" />}
          <label className="gs-rt-marcar">
            <input type="checkbox" checked={gravado} onChange={e => onGravado(e.target.checked)} /> Já gravei
          </label>
        </div>
        <h3>Roteiro de gravação</h3>
        <pre className="gs-rt-texto">{video.mensagem}</pre>
        {video.tela && <><h3>Texto na tela</h3><p className="gs-rt-linha">{video.tela}</p></>}
        {video.legenda && <><h3>Legenda do post</h3><p className="gs-rt-linha">{video.legenda}</p></>}
      </div>
    </details>
  );
}

export default function GestaoRoteiros() {
  const { sessao, setSessao, verificando, erro: erroSessao, sair } = useSessaoGestao();
  const [dados, setDados] = useState<Roteiros | null>(null);
  const [erro, setErro] = useState('');
  const [quem, setQuem] = useState('Todos');
  const [gravados, setGravados] = useState<string[]>(lerGravados);

  useEffect(() => { document.title = 'Roteiros · CareFit'; }, []);

  const carregar = useCallback(async () => {
    setErro('');
    try { setDados(await apiGestao<Roteiros>('roteiros')); }
    catch (e) {
      if (e instanceof ApiError && e.status === 401) setSessao(null);
      setErro(e instanceof Error ? e.message : 'Falha na conexão.');
    }
  }, [setSessao]);

  useEffect(() => { if (sessao?.financeiro) void carregar(); }, [sessao, carregar]);

  const marcar = (chave: string, valor: boolean) => {
    const novo = valor ? [...new Set([...gravados, chave])] : gravados.filter(c => c !== chave);
    setGravados(novo);
    try { localStorage.setItem(CHAVE, JSON.stringify(novo)); } catch { /* navegador sem armazenamento: vale só nesta visita */ }
  };

  if (verificando) return <Carregando />;
  if (!sessao) return <TelaLogin titulo="Roteiros" onEntrar={setSessao} aviso={erroSessao} />;
  if (!sessao.financeiro) return (
    <div className="gs-pagina">
      <Topo usuario={sessao.user} financeiro={sessao.financeiro} onSair={() => void sair()} />
      <main className="gs-casca gs-casca-estreita"><section className="gs-bloco"><h2>Sem acesso</h2><p>Os roteiros são restritos. Fale com o Gustavo se precisar.</p><p><Link to="/gestao" className="gs-link">← Voltar à central</Link></p></section></main>
    </div>
  );

  const colecoes = dados?.colecoes || [];
  const todos = colecoes.flatMap(c => c.videos.map(v => ({ chave: `${c.id}#${v.n}`, quem: v.quem })));
  const pessoas = ['Todos', ...new Set(todos.map(t => t.quem))];
  const aGravar = todos.filter(t => !gravados.includes(t.chave)).length;

  return (
    <div className="gs-pagina">
      <Topo usuario={sessao.user} financeiro={sessao.financeiro} onSair={() => void sair()} />
      <main className="gs-casca">
        <Titulo trilha="ROTEIROS" titulo="Roteiros" sub="O que gravar, pronto para ligar a câmera" />

        {erro && <p className="gs-aviso"><CircleAlert size={16} aria-hidden="true" /> {erro}</p>}
        {!dados && !erro && <div className="gs-carregando-bloco">Abrindo os roteiros…</div>}

        {dados && (
          <>
            <section className="gs-bloco">
              <div className="gs-kpis">
                <div className={'gs-kpi' + (aGravar ? ' gs-kpi-destaque' : '')}><span>FALTA GRAVAR</span><strong>{aGravar}</strong></div>
                <div className="gs-kpi gs-kpi-verde"><span>JÁ GRAVADOS</span><strong>{todos.length - aGravar}</strong></div>
                <div className="gs-kpi"><span>ROTEIROS NO TOTAL</span><strong>{todos.length}</strong></div>
              </div>
              <div className="gs-rt-filtro" role="group" aria-label="Filtrar por quem grava">
                {pessoas.map(p => (
                  <button key={p} type="button" className={'gs-botao' + (quem === p ? ' gs-rt-ativo' : '')} aria-pressed={quem === p} onClick={() => setQuem(p)}>{p}</button>
                ))}
              </div>
              <p className="gs-ct-fonte">Abra o vídeo para ver o roteiro. "Já gravei" fica salvo só neste aparelho.</p>
            </section>

            {colecoes.map(c => {
              const videos = c.videos.filter(v => quem === 'Todos' || v.quem === quem);
              if (videos.length === 0) return null;
              return (
                <section key={c.id} className="gs-bloco">
                  <h2>{c.titulo}</h2>
                  <p className="gs-rt-objetivo">{c.objetivo} <span>Criado em {ddmmaaaa(c.criadoEm)}.</span></p>
                  {c.ordem && <p className="gs-rt-objetivo">{c.ordem}</p>}
                  <div className="gs-rt-lista">
                    {videos.map(v => {
                      const chave = `${c.id}#${v.n}`;
                      return <CartaoVideo key={chave} video={v} gravado={gravados.includes(chave)} onGravado={valor => marcar(chave, valor)} />;
                    })}
                  </div>
                </section>
              );
            })}
          </>
        )}
      </main>
    </div>
  );
}
