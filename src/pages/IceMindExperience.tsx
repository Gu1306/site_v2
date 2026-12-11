import { useEffect, useRef, useState, type FormEvent } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Button } from "@/components/ui/button";
import { Brain, Snowflake, Users, CheckCircle, AlertTriangle, Target, Heart, Zap, ArrowRight, Instagram, MessageCircle, HelpCircle, Calendar, Clock, Coffee, Wind, Flame, Copy, Check, Loader2, ChevronLeft, ChevronRight, X, Tag } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import gustavoFoto from "@/assets/gustavo_foto.jpg";
import amaliaFoto from "@/assets/amalia_foto.jpg";
import { CountdownTimer } from "@/components/CountdownTimer";
import { useSeo } from "@/hooks/useSeo";
import { buscarVagas, reservarVaga, ErroReserva, type ReservaIceMind, type VagasIceMind } from "@/services/iceMind";

// ─────────────────────────────────────────────────────────────
// PRÓXIMA TURMA DO ICE MIND
// Para anunciar uma nova edição, altere este bloco e a lista do
// ClickUp em server/ice-mind.mjs (ICE_MIND.lista e encerraEm).
// Enquanto `dataUltima` estiver no passado, a página entra em modo
// "lista de espera": some o contador, a data e o preço fixo, e o
// CTA passa a ser o WhatsApp. Assim ela nunca anuncia um evento
// que já aconteceu.
// ─────────────────────────────────────────────────────────────
const EVENTO = {
  data: new Date("2026-12-13T08:30:00-03:00"),
  dataUltima: new Date("2026-12-13T11:30:00-03:00"),
  dataLabel: "Domingo, 13 de dezembro de 2026",
  chamadaDia: "Turma reduzida: só 5 vagas",
  horario: "8h30 às 11h",
  vagas: "Só 5 vagas",
  // Desde 11/12/2026 o cupom JUVI (de R$ 200 por R$ 165) vale para todo mundo e já vem
  // aplicado: a página mostra o valor cheio riscado e o Pix sai com R$ 165 (server/ice-mind.mjs).
  preco: "R$ 165",
  precoCheio: "R$ 200",
  cupom: "Cupom JUVI aplicado automaticamente",
  capacidade: 5,
  inclui: ["Café da manhã", "Vivência de 2 horas", "Imersão guiada: 2 minutos a 2 °C"],
};

const WHATSAPP = "5516996008849";
const linkWhatsapp = (texto: string) => `https://api.whatsapp.com/send?phone=${WHATSAPP}&text=${encodeURIComponent(texto)}`;
const WHATSAPP_LISTA_ESPERA = linkWhatsapp("Olá! Quero entrar na lista de espera do Ice Mind Experience.");
const WHATSAPP_VAGA = linkWhatsapp("Olá! Quero reservar uma vaga no Ice Mind Experience de domingo, 13/12.");
const WHATSAPP_DUVIDA = linkWhatsapp("Olá! Quero mais informações sobre o Ice Mind Experience de 13/12.");
// Reels do Gustavo na banheira (02/09/2026). Incorporado SEM legenda: ela fala da turma de setembro.
const VIDEO_GELO = "https://www.instagram.com/reel/DcyIZzQS0tR/";

const formatarCnpj = (chave: string) => chave.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");

const PROGRAMA = [
  { hora: "8h30", duracao: "30 min", titulo: "Café da manhã", icone: Coffee, texto: "Chegada, café posto e a triagem rápida com cada pessoa. Você conhece a turma antes de conhecer a água.", tags: ["Chegada", "Triagem", "Turma"] },
  { hora: "9h00", duracao: "50 min", titulo: "A aula e a respiração", icone: Brain, texto: "Gustavo explica o porquê: o que o frio faz no cérebro, os dois tipos de estresse e por que a curva da maratona e a do gelo têm o mesmo pico. Amália conduz a respiração e a meditação guiada que preparam a cabeça para o que vem.", tags: ["Ciência", "Respiração", "Meditação"] },
  { hora: "9h50", duracao: "50 min", titulo: "Preparo e imersão", icone: Snowflake, texto: "Respiração e apneia no piso de borracha, longe da banheira — as duas coisas nunca se misturam, e no dia a gente explica por quê. Depois, 2 minutos a 2 °C, um por vez: Gustavo guia e conta o tempo em voz alta.", tags: ["2 °C", "2 minutos", "Guiado"] },
  { hora: "10h40", duracao: "20 min", titulo: "Reaquecer e integrar", icone: Flame, texto: "Reaquecimento ativo, do jeito certo — o tremor faz parte do trabalho. E a roda de conversa, onde a experiência vira ferramenta para o km 32, para a reunião difícil, para a madrugada sem plano B.", tags: ["Reaquecimento", "Roda de conversa"] },
];

// ─────────────────────────────────────────────────────────────
// GALERIA: fotos reais da turma de domingo, 18/01/2026 (data do
// EXIF), feitas pelo @arduinofoto. Originais em
// G:\Meu Drive\PROJETO CARE SPACE\Fotos\Fotos gerais\ICE MIND.
// Cada foto tem duas versões em src/assets/ice-mind/: "-p" é a
// miniatura 720x480 da grade (as verticais já vêm recortadas em
// 3:2) e a sem sufixo é a inteira, que só carrega no ampliar.
// Ninguém é identificado pelo nome no texto alternativo.
// ─────────────────────────────────────────────────────────────
const ARQUIVOS_GALERIA = import.meta.glob("/src/assets/ice-mind/*.webp", { eager: true, import: "default" }) as Record<string, string>;
const fotoGaleria = (nome: string) => ARQUIVOS_GALERIA[`/src/assets/ice-mind/${nome}.webp`];

const GALERIA = [
  { foto: "01-banheira-guia", w: 1600, h: 1067, alt: "Condutor ao lado de um participante na banheira de gelo, que respira de olhos fechados" },
  { foto: "02-aula-turma", w: 1600, h: 1067, alt: "Turma sentada no tatame durante a aula, com o condutor de pé explicando" },
  { foto: "03-respiracao", w: 1067, h: 1600, alt: "Participantes sentados de olhos fechados durante a respiração guiada" },
  { foto: "04-cafe", w: 1600, h: 1067, alt: "Mesa do café da manhã com pão de queijo, frutas e suco" },
  { foto: "05-banheira-calma", w: 1067, h: 1600, alt: "Participante imerso até o peito na banheira de gelo, de olhos fechados" },
  { foto: "06-quadro", w: 1600, h: 1067, alt: "Quadro branco com o título Ice Mind Experience e a curva do estresse desenhada à mão" },
  { foto: "07-roda-conversa", w: 1600, h: 1067, alt: "Participantes sorrindo na roda de conversa" },
  { foto: "08-banheira-olho-no-olho", w: 1600, h: 1067, alt: "Condutor fala com o participante dentro da banheira de gelo, olho no olho" },
  { foto: "09-gelo-neon", w: 1067, h: 1600, alt: "Banheira com gelo e o logo da CareFit em neon na parede" },
  { foto: "10-aula-quadro", w: 1067, h: 1600, alt: "Condutor explica no quadro branco durante a aula" },
  { foto: "11-banheira-apoio", w: 1067, h: 1600, alt: "Participante na banheira de gelo, de olhos fechados, com a equipe ao lado" },
  { foto: "12-roda-tatame", w: 1600, h: 1067, alt: "Duas pessoas sentadas no tatame durante a conversa da manhã" },
];

const CONTRAINDICACOES = [
  "hipertensão não controlada, cardiopatia ou arritmia",
  "doença de Raynaud, urticária ao frio ou crioglobulinemia",
  "neuropatia periférica",
  "gestação sem liberação médica",
  "histórico de desmaio em apneia",
];

type Estado =
  | { fase: "carregando" }
  | { fase: "indisponivel" }
  | { fase: "aberto"; vagas: VagasIceMind }
  | { fase: "esgotado"; vagas: VagasIceMind }
  | { fase: "encerrado" }
  | { fase: "reservado"; reserva: ReservaIceMind; nome: string };

const IceMindExperience = () => {
  const eventDate = EVENTO.data;
  const turmaAberta = EVENTO.dataUltima.getTime() > Date.now();

  // Selo do topo com a contagem real: "Só 5 vagas" enquanto ninguém reservou,
  // "Restam N vagas" depois da primeira reserva.
  const [vagasTopo, setVagasTopo] = useState<VagasIceMind | null>(null);
  useEffect(() => {
    if (!turmaAberta) return;
    let vivo = true;
    buscarVagas().then(v => { if (vivo) setVagasTopo(v); }).catch(() => {});
    return () => { vivo = false; };
  }, [turmaAberta]);
  const seloVagas = !vagasTopo || !vagasTopo.aberto || vagasTopo.restantes >= vagasTopo.capacidade
    ? EVENTO.vagas
    : vagasTopo.restantes === 0 ? "Vagas esgotadas"
    : vagasTopo.restantes === 1 ? "Resta 1 vaga"
    : `Restam ${vagasTopo.restantes} vagas`;

  useSeo({
    titulo: "Ice Mind Experience — 13/12 na CareFit Run Base | Ribeirão Preto",
    descricao: "Domingo 13/12, 8h30: café da manhã, respiração e meditação com Gustavo Rosa e Amália, e dois minutos a 2 °C na banheira de gelo. Só 5 vagas, R$ 165 com o cupom JUVI aplicado automaticamente, reserva pelo Pix.",
    caminho: "/ice-mind-experience",
    imagem: "https://www.carefitrunbase.com.br/og-ice-mind-v2.jpg",
  });

  // Carrega o script do Instagram para embeds
  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://www.instagram.com/embed.js";
    script.async = true;
    document.body.appendChild(script);
    script.onload = () => {
      const instgrm = (window as unknown as { instgrm?: { Embeds: { process: () => void } } }).instgrm;
      instgrm?.Embeds.process();
    };
    return () => {
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  }, []);

  return <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center bg-gradient-to-br from-[#1E4A58] via-[#1e4a58] to-[#163842] overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-10 w-72 h-72 bg-white rounded-full blur-3xl" />
          <div className="absolute bottom-20 right-10 w-96 h-96 bg-[#B45309] rounded-full blur-3xl" />
        </div>

        <div className="container mx-auto px-6 py-20 relative z-10 text-center">
          <div className="max-w-4xl mx-auto">
            <div className="mb-6">
              <span className="inline-block px-4 py-2 bg-[#E8933D]/20 text-white rounded-full text-sm font-semibold uppercase tracking-wider">
                Ice Mind Experience
              </span>
            </div>

            <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold text-white mb-6 leading-tight">
              Onde a Mente Encontra Seu Limite - <span className="text-[color:var(--im-laranja)]">e o Ultrapassa.</span>
            </h1>

            <p className="text-xl md:text-2xl text-white/80 mb-8 max-w-3xl mx-auto leading-relaxed">
              Dois minutos a dois graus. O corpo grita, a respiração responde — e você decide quem manda.
              Uma manhã de domingo com café da manhã, respiração, meditação e banheira de gelo, conduzida
              por um ultramaratonista e uma professora de yoga.
            </p>

            <p className="text-lg text-white/75 mb-8 max-w-2xl mx-auto">
              Você já sentiu que sua mente é o seu maior limitador? Que o estresse te controla? Que você tem
              potencial mas não consegue acessá-lo? Você não está sozinho - e existe um caminho. Um caminho de
              volta para o controle, para a presença e para a sua melhor versão.
            </p>

            {turmaAberta && <CountdownTimer targetDate={eventDate} />}

            {/* Event Info Badges */}
            <div className="flex flex-wrap items-center justify-center gap-3 md:gap-4 mb-8">
              {turmaAberta ? (
                <div className="flex flex-col items-center gap-1 bg-white/10 backdrop-blur-sm rounded-2xl px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 md:w-5 md:h-5 text-[color:var(--im-laranja)]" />
                    <span className="text-white text-sm md:text-base font-medium">{EVENTO.dataLabel}</span>
                  </div>
                  <span className="text-white/70 text-xs md:text-sm">{EVENTO.chamadaDia}</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-full px-4 py-2">
                  <Calendar className="w-4 h-4 md:w-5 md:h-5 text-[color:var(--im-laranja)]" />
                  <span className="text-white text-sm md:text-base font-medium">Próxima turma em definição</span>
                </div>
              )}
              <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-full px-4 py-2">
                <Clock className="w-4 h-4 md:w-5 md:h-5 text-[color:var(--im-laranja)]" />
                <span className="text-white text-sm md:text-base font-medium">{EVENTO.horario}</span>
              </div>
              <div className="flex items-center gap-2 bg-[#B45309] rounded-full px-4 py-2 shadow-lg shadow-[#E8933D]/30">
                <Users className="w-4 h-4 md:w-5 md:h-5 text-white" />
                <span className="text-white text-sm md:text-base font-bold">{turmaAberta ? seloVagas : EVENTO.vagas}</span>
              </div>
            </div>

            {turmaAberta ? (
              <>
              <Button size="lg" className="bg-[#B45309] hover:bg-[#92400E] text-white text-sm md:text-lg px-6 md:px-10 py-5 md:py-6 rounded-full font-bold shadow-lg shadow-[#E8933D]/30 transition-all hover:scale-105" asChild>
                <a href="#agendamento" onClick={e => {
                e.preventDefault();
                document.getElementById("agendamento")?.scrollIntoView({
                  behavior: "smooth",
                  block: "start"
                });
              }}>RESERVAR MINHA VAGA POR {EVENTO.preco}<ArrowRight className="ml-2 h-4 w-4 md:h-5 md:w-5" />
                </a>
              </Button>
              <p className="mt-4 inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-full bg-white/15 backdrop-blur-sm px-4 py-2 text-sm md:text-base text-white">
                <Tag className="w-4 h-4 text-[color:var(--im-laranja)]" aria-hidden="true" />
                <span className="font-bold">{EVENTO.cupom}</span>
                <span className="text-white/80">de <s>{EVENTO.precoCheio}</s> por {EVENTO.preco}</span>
              </p>
              <p className="mt-3 text-white/80 text-sm md:text-base">
                {EVENTO.inclui.join(" · ")}
              </p>
              </>
            ) : (
              <Button size="lg" className="bg-[#B45309] hover:bg-[#92400E] text-white text-sm md:text-lg px-6 md:px-10 py-5 md:py-6 rounded-full font-bold shadow-lg shadow-[#E8933D]/30 transition-all hover:scale-105" asChild>
                <a href={WHATSAPP_LISTA_ESPERA} target="_blank" rel="noopener noreferrer">
                  ENTRAR NA LISTA DE ESPERA<ArrowRight className="ml-2 h-4 w-4 md:h-5 md:w-5" />
                </a>
              </Button>
            )}
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 animate-bounce hidden md:flex">
          <div className="w-8 h-12 border-2 border-white/30 rounded-full flex items-start justify-center p-2">
            <div className="w-1 h-3 bg-white/50 rounded-full" />
          </div>
        </div>
      </section>

      {/* Vídeo: o Gustavo na banheira (Reels de 02/09/2026, sem a legenda, que fala da turma de setembro) */}
      <section aria-labelledby="video-gelo-titulo" className="py-20 md:py-32 bg-white">
        <div className="container mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16 items-center max-w-5xl mx-auto">
            <div className="text-center md:text-left">
              <h2 id="video-gelo-titulo" className="text-3xl md:text-5xl font-bold text-[#3D3D3D] mb-6">
                Veja como é <span className="text-[color:var(--im-laranja)]">dentro da água.</span>
              </h2>
              <p className="text-xl text-[#3D3D3D]/80 mb-4">
                No vídeo, o Gustavo fica dois minutos e meio na água a 1 °C.
              </p>
              <p className="text-lg text-[#3D3D3D]/80">
                Na sua vez são dois minutos a 2 °C, com ele do lado contando o tempo em voz alta. Você não entra sozinho, nunca.
              </p>
            </div>
            <div className="bg-white rounded-2xl shadow-lg overflow-hidden w-full max-w-sm mx-auto">
              <blockquote className="instagram-media w-full" data-instgrm-permalink={VIDEO_GELO} data-instgrm-version="14" style={{
                background: '#FFF',
                border: 0,
                borderRadius: '16px',
                margin: 0,
                maxWidth: '100%',
                minWidth: '280px',
                padding: 0,
                width: '100%'
              }}>
                <a href={VIDEO_GELO} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center p-8 text-[#2C5F6F] hover:text-[color:var(--im-laranja)] transition-colors">
                  <Instagram className="w-8 h-8 mr-2" />
                  Ver o vídeo no Instagram
                </a>
              </blockquote>
            </div>
          </div>
        </div>
      </section>

      {/* Seção: Relatos Pessoais do Instagram */}
      <section className="py-20 md:py-32 bg-gray-50">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold text-[#3D3D3D] mb-4">
              Quem Já Viveu, <span className="text-[color:var(--im-laranja)]">Recomenda.</span>
            </h2>
            <p className="text-xl text-[#3D3D3D]/80">
              Relatos reais de quem passou pela experiência Ice Mind.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl mx-auto">
            {["https://www.instagram.com/reel/DEaTTV8xfED/", "https://www.instagram.com/reel/DGaiAB1xgt4/", "https://www.instagram.com/reel/DCehwwgRx_I/"].map(url => (
              <div key={url} className="bg-white rounded-2xl shadow-lg overflow-hidden">
                <blockquote className="instagram-media w-full" data-instgrm-permalink={url} data-instgrm-version="14" style={{
                  background: '#FFF',
                  border: 0,
                  borderRadius: '16px',
                  margin: 0,
                  maxWidth: '100%',
                  minWidth: '280px',
                  padding: 0,
                  width: '100%'
                }}>
                  <a href={url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center p-8 text-[#2C5F6F] hover:text-[color:var(--im-laranja)] transition-colors">
                    <Instagram className="w-8 h-8 mr-2" />
                    Ver no Instagram
                  </a>
                </blockquote>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Galeria: a turma de janeiro */}
      <section aria-labelledby="galeria-titulo" className="py-20 md:py-32 bg-white">
        <div className="container mx-auto px-6">
          <div className="text-center mb-12 md:mb-16">
            <h2 id="galeria-titulo" className="text-3xl md:text-5xl font-bold text-[#3D3D3D] mb-4">
              Como foi a turma de <span className="text-[color:var(--im-laranja)]">janeiro.</span>
            </h2>
            <p className="text-xl text-[#3D3D3D]/80 max-w-3xl mx-auto">
              Domingo, 18 de janeiro de 2026, aqui na CareFit: café, aula, respiração, a banheira de gelo e a roda de conversa.
            </p>
          </div>

          <GaleriaIceMind />

          <p className="text-center text-sm text-[#3D3D3D]/70 mt-6">Fotos: @arduinofoto · toque para ampliar</p>
        </div>
      </section>

      {/* Section 2: Os Guias */}
      <section className="py-20 md:py-32 bg-[#1E4A58]">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold text-white mb-4">
              Você Não Está Sozinho. <span className="text-[color:var(--im-laranja)]">Você Tem Dois Guias.</span>
            </h2>
            <p className="text-xl text-white/70">
              Quem já atravessou o próprio limite conduz você pelo seu. Quem respira por ofício prepara a sua cabeça para chegar lá.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {/* Gustavo Card */}
            <div className="bg-white rounded-2xl p-8 shadow-2xl transform hover:-translate-y-2 transition-all duration-300">
              <div className="w-24 h-24 rounded-full overflow-hidden mb-6 mx-auto ring-4 ring-[#2C5F6F]/20">
                <img src={gustavoFoto} alt="Gustavo Rosa" className="w-full h-full object-cover" />
              </div>
              <h3 className="text-2xl font-bold text-[#3D3D3D] mb-2 text-center">Gustavo Rosa</h3>
              <p className="text-[color:var(--im-laranja)] font-semibold text-center mb-2">ULTRAMARATONISTA | A PRÁTICA DA RESILIÊNCIA</p>
              <p className="text-sm text-gray-500 text-center mb-4">130km | 20+ Ultramaratonas | Fundador CareFit</p>
              <p className="text-[#3D3D3D]/80 text-center leading-relaxed mb-4">
                Gustavo viveu na pele o poder do gelo e da respiração para superar limites que
                pareciam impossíveis. Conduz a aula, a imersão e a roda de conversa.
              </p>
              <a href="https://www.instagram.com/gustavorosa/" target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 text-[#2C5F6F] hover:text-[#1e4a58] transition-colors font-semibold">
                <Instagram className="w-5 h-5" />
                @gustavorosa
              </a>
            </div>

            {/* Amália Card */}
            <div className="bg-white rounded-2xl p-8 shadow-2xl transform hover:-translate-y-2 transition-all duration-300">
              <div className="w-24 h-24 rounded-full overflow-hidden mb-6 mx-auto ring-4 ring-[#2C5F6F]/20">
                <img src={amaliaFoto} alt="Amália" className="w-full h-full object-cover" />
              </div>
              <h3 className="text-2xl font-bold text-[#3D3D3D] mb-2 text-center">Amália</h3>
              <p className="text-[color:var(--im-laranja)] font-semibold text-center mb-2">PROFESSORA DE YOGA | RESPIRAÇÃO E MEDITAÇÃO</p>
              <p className="text-sm text-gray-500 text-center mb-4">Experiências de bem-estar fundadas na filosofia do Yoga</p>
              <p className="text-[#3D3D3D]/80 text-center leading-relaxed mb-4">
                Amália conduz a respiração e a meditação guiada da manhã: o preparo que acontece
                antes de qualquer pessoa chegar perto da água, e a ferramenta que você leva para casa.
              </p>
              <a href="https://www.instagram.com/eusouamalia/" target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 text-[#2C5F6F] hover:text-[#1e4a58] transition-colors font-semibold">
                <Instagram className="w-5 h-5" />
                @eusouamalia
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: O Plano da manhã */}
      <section className="py-20 md:py-32 bg-white overflow-hidden">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold text-[#3D3D3D] mb-4">
              Como é a <span className="text-[color:var(--im-laranja)]">manhã.</span>
            </h2>
            <p className="text-xl text-[#3D3D3D]/80 max-w-3xl mx-auto">
              Das 8h30 às 11h: café, aula, respiração, dois minutos de gelo e a conversa que transforma
              a experiência numa habilidade que você usa na segunda-feira.
            </p>
          </div>

          <ol className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
            {PROGRAMA.map((passo, i) => {
              const Icone = passo.icone;
              return (
                <li key={passo.hora} className="relative bg-[#1E4A58] rounded-2xl p-6 md:p-7 text-white flex flex-col">
                  <div className="flex items-center justify-between mb-5">
                    <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center">
                      <Icone className="w-6 h-6 text-white" />
                    </div>
                    <span className="bg-[#E8933D]/20 text-white text-xs font-bold px-3 py-1 rounded-full tracking-wider">{passo.duracao}</span>
                  </div>
                  <p className="text-[color:var(--im-laranja)] font-bold text-sm tracking-wider mb-1">{String(i + 1).padStart(2, "0")} · {passo.hora}</p>
                  <h3 className="text-xl md:text-2xl font-bold mb-3">{passo.titulo}</h3>
                  <p className="text-white/75 text-sm md:text-base leading-relaxed flex-1">{passo.texto}</p>
                  <div className="flex flex-wrap gap-2 mt-5">
                    {passo.tags.map(tag => <span key={tag} className="bg-white/10 text-white/85 text-xs px-3 py-1 rounded-full">{tag}</span>)}
                  </div>
                </li>
              );
            })}
          </ol>

          <div className="text-center mt-12">
            <span className="inline-flex items-center gap-3 bg-gray-50 rounded-full px-6 py-3">
              <span className="text-[#3D3D3D]/60 text-sm">Tempo total:</span>
              <span className="text-[#2C5F6F] font-bold text-lg">2H30 — CAFÉ, VIVÊNCIA E GELO</span>
            </span>
          </div>
        </div>
      </section>

      {/* Section 4: Fracasso Evitado */}
      <section className="py-20 md:py-32 bg-gray-50">
        <div className="container mx-auto px-6">
          <div className="max-w-4xl mx-auto text-center">
            <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-8">
              <AlertTriangle className="w-10 h-10 text-red-500" />
            </div>

            <h2 className="text-3xl md:text-5xl font-bold text-[#3D3D3D] mb-8">
              O Que Acontece Se Você <span className="text-red-500">Não Agir?</span>
            </h2>

            <p className="text-xl text-[#3D3D3D]/80 leading-relaxed mb-8">
              Você continua vivendo com estresse crônico que se acumula dia após dia.
              Sua mente continua controlando você, em vez de você controlar sua mente.
              Você sabe que é capaz de mais, mas não consegue acessar esse potencial.
              A ansiedade, o medo e as crenças limitantes continuam ditando suas decisões e suas reações.
            </p>

            <div className="flex flex-wrap justify-center gap-4 text-sm text-[#3D3D3D]/80">
              <span className="px-4 py-2 bg-white rounded-full shadow">Estresse acumulado</span>
              <span className="px-4 py-2 bg-white rounded-full shadow">Potencial não acessado</span>
              <span className="px-4 py-2 bg-white rounded-full shadow">Ansiedade constante</span>
              <span className="px-4 py-2 bg-white rounded-full shadow">Crenças limitantes</span>
            </div>
          </div>
        </div>
      </section>

      {/* Section 5: Sucesso Alcançado */}
      <section className="py-20 md:py-32 bg-[#1E4A58]">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold text-white mb-4">
              O Que Você Vai <span className="text-[color:var(--im-laranja)]">Ganhar</span>
            </h2>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 max-w-6xl mx-auto">
            <div className="text-center p-6">
              <div className="w-16 h-16 bg-[#B45309] rounded-2xl flex items-center justify-center mx-auto mb-4 transform rotate-3">
                <Zap className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-bold text-white mb-3">RESILIÊNCIA MENTAL</h3>
              <p className="text-white/70">
                Você aprende a transformar desconforto em força. Cada desafio se torna uma oportunidade de crescimento.
              </p>
            </div>

            <div className="text-center p-6">
              <div className="w-16 h-16 bg-[#B45309] rounded-2xl flex items-center justify-center mx-auto mb-4 transform -rotate-3">
                <Heart className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-bold text-white mb-3">CONTROLE DO ESTRESSE</h3>
              <p className="text-white/70">
                Seu sistema nervoso é treinado para se acalmar sob pressão. O estresse deixa de ser seu inimigo.
              </p>
            </div>

            <div className="text-center p-6">
              <div className="w-16 h-16 bg-[#B45309] rounded-2xl flex items-center justify-center mx-auto mb-4 transform rotate-3">
                <Wind className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-bold text-white mb-3">UMA FERRAMENTA PARA CASA</h3>
              <p className="text-white/70">
                A respiração é o único botão manual do sistema nervoso. Você sai sabendo usar — no gelo, no km 32 e na reunião difícil.
              </p>
            </div>

            <div className="text-center p-6">
              <div className="w-16 h-16 bg-[#B45309] rounded-2xl flex items-center justify-center mx-auto mb-4 transform -rotate-3">
                <Users className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-bold text-white mb-3">COMUNIDADE DE SUPERADORES</h3>
              <p className="text-white/70">
                Você se conecta com pessoas que entendem a jornada. Juntos, vocês são mais fortes.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 6: Para Quem É */}
      <section className="py-20 md:py-32 bg-white">
        <div className="container mx-auto px-6">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-5xl font-bold text-[#3D3D3D] mb-4">
                Você Está Pronto Para <span className="text-[color:var(--im-laranja)]">Ir Além?</span>
              </h2>
              <p className="text-xl text-[#3D3D3D]/80">Esta experiência é para você que é...</p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {["Atleta buscando o próximo nível de performance mental.", "Profissional que vive sob alta pressão e quer dominar o estresse.", "Pessoa curiosa em busca de autoconhecimento e superação de limites.", "Corredor que sabe que a mente é tão importante quanto o corpo.", "Alguém que quer sair da zona de conforto de forma guiada e segura.", "Quem busca ferramentas práticas para lidar com ansiedade e pressão."].map((item, index) => <div key={index} className="flex items-start gap-4 p-4 bg-gray-50 rounded-xl">
                  <CheckCircle className="w-6 h-6 text-[color:var(--im-laranja)] flex-shrink-0 mt-0.5" />
                  <p className="text-[#3D3D3D]">{item}</p>
                </div>)}
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-20 md:py-32 bg-[#1E4A58]">
        <div className="container mx-auto px-6">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-12">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-[#E8933D]/20 rounded-full mb-6">
                <HelpCircle className="w-8 h-8 text-[color:var(--im-laranja)]" />
              </div>
              <h2 className="text-3xl md:text-5xl font-bold text-white mb-4">
                Perguntas <span className="text-[color:var(--im-laranja)]">Frequentes</span>
              </h2>
              <p className="text-xl text-white/70">
                Tire suas dúvidas sobre a experiência
              </p>
            </div>

            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 md:p-8">
              <Accordion type="single" collapsible className="space-y-4">
                {[
                  ["Preciso ter alguma experiência prévia com imersão no gelo?", "Não precisa. A experiência é guiada do começo ao fim, com orientação de respiração, preparação mental e acompanhamento dentro e fora do gelo. Você vai fazer no seu ritmo, com segurança e suporte total da equipe."],
                  ["E se eu não aguentar o frio?", "Tudo bem — e isso faz parte do processo. Aqui, o objetivo não é \"provar resistência\" nem \"aguentar 2 minutos a 2°C\". O foco é viver, de forma voluntária e segura, um desconforto controlado para observar como corpo e mente reagem (respiração, ansiedade, pensamentos, impulsos) e aprender estratégias para levar essa autorregulação para o dia a dia. Você pode sair quando quiser, e ainda assim a experiência continua completa."],
                  ["O que está incluído nos R$ 165?", "Café da manhã na chegada, a vivência completa de 2 horas (aula, respiração e meditação guiada), a imersão de 2 minutos a 2 °C com supervisão o tempo todo, toalhas e chá quente para o reaquecimento. Você só traz uma troca de roupa seca."],
                  ["Preciso digitar o cupom JUVI?", "Não. O cupom JUVI (de R$ 200 por R$ 165) já está aplicado automaticamente para todo mundo que reserva pela página: o Pix sai direto com R$ 165."],
                  ["Como funciona o pagamento?", "Você reserva a vaga aqui na página e recebe um código. A vaga fica guardada por 24 horas: nesse prazo você faz o Pix de R$ 165 para o CNPJ da CareFit (o código Pix já vem com o valor preenchido e o cupom JUVI aplicado) e manda o comprovante no nosso WhatsApp. A gente confirma por lá e envia as orientações do dia. Se o Pix não chegar em 24 horas, a vaga volta a ficar disponível."],
                  ["O que eu preciso levar no dia?", "Só uma troca de roupa seca. O restante a gente cuida: toalhas, estrutura, chás e um café da manhã especial para todos os participantes."],
                  ["Qual é a política de cancelamento/reembolso?", "Como é um evento pequeno e exclusivo (até 5 participantes), conseguimos cancelar e reembolsar integralmente pedidos feitos com até 3 dias de antecedência. Com menos de 3 dias, não temos tempo hábil para repor a vaga — nesse caso, fazemos reembolso de 25% do valor."],
                  ["Existem contraindicações médicas?", `Existem, sim, e a lista é objetiva. Não entra na água quem tem ${CONTRAINDICACOES.join(", ")}. Se for o seu caso, fale com a gente antes — você faz a aula inteira, sem a água. A triagem também acontece no dia, antes de qualquer pessoa entrar.`],
                  ["Por que 2 minutos a 2°C, e não 10 minutos numa água mais amena?", "Porque o objetivo aqui não é recuperação muscular. Se fosse, o protocolo seria outro: água entre 9°C e 12°C por 10 a 15 minutos. A gente quer o pico do estímulo, não o volume — e no gelo esse pico chega já no primeiro segundo. São protocolos diferentes porque são objetivos diferentes. E justamente por 2°C ser mais frio que a maioria dos protocolos estudados, triagem e supervisão aqui não são formalidade: ninguém entra sozinho, nunca."],
                ].map(([pergunta, resposta], i, lista) => (
                  <AccordionItem key={pergunta} value={`item-${i + 1}`} className={`border-white/20 ${i === lista.length - 1 ? "border-b-0" : "border-b"}`}>
                    <AccordionTrigger className="text-white text-left hover:no-underline hover:text-[color:var(--im-laranja)] transition-colors py-5">
                      <span className="text-lg font-semibold">{pergunta}</span>
                    </AccordionTrigger>
                    <AccordionContent className="text-white/80 text-base pb-5">{resposta}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>

            <div className="text-center mt-10">
              <p className="text-white/70 mb-4">Ainda tem dúvidas?</p>
              <Button className="bg-green-700 hover:bg-green-800 text-white px-8 py-6 rounded-full font-semibold shadow-lg transition-all hover:scale-105" asChild>
                <a href={WHATSAPP_DUVIDA} target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="mr-2 h-5 w-5" />
                  Fale Conosco pelo WhatsApp
                </a>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Seção de Reserva: vagas reais + Pix */}
      <section id="agendamento" className="py-20 md:py-32 bg-gray-50">
        <div className="container mx-auto px-6">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-5xl font-bold text-[#3D3D3D] mb-4">
                {turmaAberta ? (
                  <>Reserve Sua <span className="text-[color:var(--im-laranja)]">Vaga</span></>
                ) : (
                  <>Entre na Lista de <span className="text-[color:var(--im-laranja)]">Espera</span></>
                )}
              </h2>
              <p className="text-xl text-[#3D3D3D]/80">
                {turmaAberta
                  ? "Três passos: você reserva, faz o Pix e manda o comprovante no WhatsApp. A vaga fica guardada por 24 horas."
                  : "A data da próxima turma ainda está sendo definida. Deixe seu nome com a gente e você é avisado antes de abrirmos as vagas."}
              </p>
            </div>

            {/* Event Info Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              <div className="bg-white rounded-xl p-5 shadow-lg flex items-center gap-4 border-l-4 border-[#E8933D]">
                <div className="w-12 h-12 bg-[#E8933D]/10 rounded-full flex items-center justify-center flex-shrink-0">
                  <Calendar className="w-6 h-6 text-[color:var(--im-laranja)]" />
                </div>
                <div>
                  <p className="text-sm text-[#3D3D3D]/60 font-medium">Data do Evento</p>
                  {turmaAberta ? (
                    <>
                      <p className="text-lg font-bold text-[#3D3D3D]">{EVENTO.dataLabel}</p>
                      <p className="text-sm text-[color:var(--im-laranja)] font-medium">{EVENTO.horario} · {EVENTO.chamadaDia}</p>
                    </>
                  ) : (
                    <p className="text-lg font-bold text-[#3D3D3D]">Próxima turma em definição</p>
                  )}
                </div>
              </div>

              <div className="bg-white rounded-xl p-5 shadow-lg flex items-center gap-4 border-l-4 border-[#2C5F6F]">
                <div className="w-12 h-12 bg-[#2C5F6F]/10 rounded-full flex items-center justify-center flex-shrink-0">
                  <Coffee className="w-6 h-6 text-[#2C5F6F]" />
                </div>
                <div>
                  <p className="text-sm text-[#3D3D3D]/60 font-medium">O que está incluído</p>
                  <p className="text-lg font-bold text-[#3D3D3D]">Café da manhã + 2h de vivência</p>
                  <p className="text-sm text-[#2C5F6F] font-medium">Imersão de 2 minutos a 2 °C</p>
                </div>
              </div>

              <div className="bg-white rounded-xl p-5 shadow-lg flex items-center gap-4 border-l-4 border-[#E8933D]">
                <div className="w-12 h-12 bg-[#E8933D]/10 rounded-full flex items-center justify-center flex-shrink-0">
                  <Users className="w-6 h-6 text-[color:var(--im-laranja)]" />
                </div>
                <div>
                  <p className="text-sm text-[#3D3D3D]/60 font-medium">Vagas Limitadas</p>
                  <p className="text-lg font-bold text-[#3D3D3D]">{EVENTO.capacidade} pessoas, uma turma</p>
                  <p className="text-sm text-[color:var(--im-laranja)] font-medium">Pagamento via Pix</p>
                </div>
              </div>
            </div>

            {turmaAberta && (
              <div className="bg-[#1E4A58] rounded-2xl p-6 md:p-8 mb-8 text-center shadow-lg">
                <p className="text-white/70 text-sm font-medium uppercase tracking-wider">Investimento</p>
                <p className="text-4xl font-bold text-white mt-2">
                  <s className="text-2xl font-semibold text-white/50 mr-2">{EVENTO.precoCheio}</s>
                  {EVENTO.preco} <span className="text-lg font-medium text-white/70">por pessoa</span>
                </p>
                <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-[#E8933D] px-4 py-1.5 text-sm font-bold text-white">
                  <Tag className="w-4 h-4" aria-hidden="true" /> {EVENTO.cupom}
                </p>
                <p className="text-white/85 mt-3">{EVENTO.inclui.join(" · ")}</p>
              </div>
            )}

            {turmaAberta ? (
              <Reserva />
            ) : (
              <div className="bg-white rounded-2xl shadow-xl p-8 md:p-12 text-center">
                <p className="text-lg text-[#3D3D3D]/80 mb-8 max-w-xl mx-auto">
                  As turmas do Ice Mind são pequenas e costumam encher rápido.
                  Quem está na lista de espera recebe a data e o link de inscrição antes de todo mundo.
                </p>
                <Button size="lg" className="bg-green-700 hover:bg-green-800 text-white px-8 py-6 rounded-full font-semibold shadow-lg transition-all hover:scale-105" asChild>
                  <a href={WHATSAPP_LISTA_ESPERA} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="mr-2 h-5 w-5" />
                    Quero ser avisado da próxima turma
                  </a>
                </Button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Footer Section */}
      <section className="py-8 bg-[#1e4a58]">
        <div className="container mx-auto px-6">
          <div className="text-center mb-6">
            <p className="text-white/60 text-sm">
              Ice Mind Experience é uma experiência da{" "}
              <span className="text-[color:var(--im-laranja)] font-semibold">CareFit Run Base</span>, com Amália.
            </p>
            <p className="text-white/40 text-xs mt-1">
              A evolução nunca para.
            </p>
          </div>

          <div className="flex flex-col md:flex-row items-center justify-center gap-4 md:gap-8 text-white/40 text-xs">
            <a href="https://www.instagram.com/carefitrunbase/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:text-[color:var(--im-laranja)] transition-colors">
              <Instagram className="w-3 h-3" />
              @carefitrunbase
            </a>

            <a href="mailto:gustavo@coutorosa.com" className="hover:text-[color:var(--im-laranja)] transition-colors">
              gustavo@coutorosa.com
            </a>

            <a href="https://www.google.com/maps/search/?api=1&query=Av.+%C3%81urea+Aparecida+Bragheto+Machado,+241,+City+Ribeir%C3%A3o,+Ribeir%C3%A3o+Preto+-+SP" target="_blank" rel="noopener noreferrer" className="hover:text-[color:var(--im-laranja)] transition-colors text-center">
              Av. Áurea Aparecida Bragheto Machado, 241 - Ribeirão Preto, SP
            </a>
          </div>
        </div>
      </section>
    </div>;
};

/* ------------------------------------------------------------------
 * Galeria: grade de miniaturas 3:2; tocar abre a foto inteira num
 * diálogo do Radix (foco preso, Esc fecha), com anterior/próxima
 * pelos botões ou pelas setas do teclado.
 * ------------------------------------------------------------------ */
function GaleriaIceMind() {
  const [aberta, setAberta] = useState<number | null>(null);
  const botoes = useRef<(HTMLButtonElement | null)[]>([]);
  const ultima = useRef(0);
  useEffect(() => { if (aberta !== null) ultima.current = aberta; }, [aberta]);
  const total = GALERIA.length;
  const passar = (passo: number) => setAberta(i => (i === null ? i : (i + passo + total) % total));
  const atual = aberta === null ? null : GALERIA[aberta];

  return (
    <>
      <ul className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 md:gap-3 max-w-6xl mx-auto">
        {GALERIA.map((f, i) => (
          <li key={f.foto}>
            <button
              ref={el => { botoes.current[i] = el; }}
              type="button"
              onClick={() => setAberta(i)}
              aria-label={`Ampliar foto ${i + 1} de ${total}: ${f.alt}`}
              className="group block w-full overflow-hidden rounded-[5px] bg-gray-100 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[5px] focus-visible:outline-[#B45309]"
            >
              <img
                src={fotoGaleria(`${f.foto}-p`)}
                alt=""
                width={720}
                height={480}
                loading="lazy"
                decoding="async"
                className="block w-full h-auto aspect-[3/2] object-cover transition-opacity duration-200 group-hover:opacity-90"
              />
            </button>
          </li>
        ))}
      </ul>

      <DialogPrimitive.Root open={aberta !== null} onOpenChange={aberto => { if (!aberto) setAberta(null); }}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/90" />
          <DialogPrimitive.Content
            onKeyDown={e => {
              if (e.key === "ArrowRight") passar(1);
              if (e.key === "ArrowLeft") passar(-1);
            }}
            onClick={e => { if (e.target === e.currentTarget) setAberta(null); }}
            onCloseAutoFocus={e => { e.preventDefault(); botoes.current[ultima.current]?.focus(); }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center p-4 md:p-10 focus:outline-none"
          >
            {atual && aberta !== null && (
              <>
                <DialogPrimitive.Title className="sr-only">Ice Mind de janeiro de 2026 · foto {aberta + 1} de {total}</DialogPrimitive.Title>
                <DialogPrimitive.Description className="sr-only">{atual.alt}</DialogPrimitive.Description>
                <img
                  key={atual.foto}
                  src={fotoGaleria(atual.foto)}
                  alt={atual.alt}
                  width={atual.w}
                  height={atual.h}
                  className="max-h-[78vh] md:max-h-[82vh] w-auto max-w-full h-auto object-contain rounded-[5px]"
                />
                <div className="mt-4 flex items-center gap-6 text-white">
                  <button type="button" onClick={() => passar(-1)} aria-label="Foto anterior" className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-[#D4A656]">
                    <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                  </button>
                  <span className="text-sm text-white/80 tabular-nums" aria-hidden="true">{aberta + 1} / {total}</span>
                  <button type="button" onClick={() => passar(1)} aria-label="Próxima foto" className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-[#D4A656]">
                    <ChevronRight className="w-5 h-5" aria-hidden="true" />
                  </button>
                </div>
                <DialogPrimitive.Close aria-label="Fechar" className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-[#D4A656]">
                  <X className="w-5 h-5" aria-hidden="true" />
                </DialogPrimitive.Close>
              </>
            )}
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </>
  );
}

/* ------------------------------------------------------------------
 * Reserva com vagas reais: lê a contagem no servidor, grava a reserva
 * e mostra o Pix. Se o servidor não responder, a página não trava:
 * cai no WhatsApp, que sempre funcionou.
 * ------------------------------------------------------------------ */
function Reserva() {
  const [estado, setEstado] = useState<Estado>({ fase: "carregando" });
  const [form, setForm] = useState({ nome: "", whatsapp: "", email: "", atletaCarefit: false, triagem: false, site: "" });
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let vivo = true;
    buscarVagas()
      .then(vagas => { if (!vivo) return; setEstado(!vagas.aberto ? { fase: "encerrado" } : vagas.restantes > 0 ? { fase: "aberto", vagas } : { fase: "esgotado", vagas }); })
      .catch(() => { if (vivo) setEstado({ fase: "indisponivel" }); });
    return () => { vivo = false; };
  }, []);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (enviando) return;
    setErro(null);
    setEnviando(true);
    try {
      const reserva = await reservarVaga(form);
      setEstado({ fase: "reservado", reserva, nome: form.nome.trim() });
      window.setTimeout(() => document.getElementById("reserva-pix")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    } catch (e) {
      if (e instanceof ErroReserva && e.status === 409 && /vagas/.test(e.message) && estado.fase === "aberto") {
        setEstado({ fase: "esgotado", vagas: { ...estado.vagas, restantes: 0 } });
      } else if (e instanceof ErroReserva && (e.status === 503 || e.status === 429)) {
        setErro(e.message);
      } else {
        setErro(e instanceof Error ? e.message : "Não foi possível reservar. Tente de novo ou fale com a gente no WhatsApp.");
      }
    } finally {
      setEnviando(false);
    }
  }

  if (estado.fase === "carregando") {
    return (
      <div className="bg-white rounded-2xl shadow-xl p-8 md:p-12 text-center text-[#3D3D3D]/70 flex items-center justify-center gap-3">
        <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /> Conferindo as vagas…
      </div>
    );
  }

  if (estado.fase === "indisponivel" || estado.fase === "encerrado") {
    const encerrado = estado.fase === "encerrado";
    return (
      <div className="bg-white rounded-2xl shadow-xl p-8 md:p-12 text-center">
        <p className="text-lg text-[#3D3D3D]/80 mb-3 max-w-xl mx-auto">
          {encerrado
            ? "As reservas pela página encerraram. Ainda dá para tentar uma vaga direto com a gente."
            : "A reserva automática não está respondendo agora. Nada se perde: chame no WhatsApp e a gente garante a sua vaga por lá."}
        </p>
        <p className="text-sm text-[#3D3D3D]/60 mb-8">Pagamento via Pix para o CNPJ da CareFit, confirmado na conversa.</p>
        <Button size="lg" className="bg-green-700 hover:bg-green-800 text-white px-8 py-6 rounded-full font-semibold shadow-lg transition-all hover:scale-105" asChild>
          <a href={WHATSAPP_VAGA} target="_blank" rel="noopener noreferrer">
            <MessageCircle className="mr-2 h-5 w-5" />
            Quero minha vaga pelo WhatsApp
          </a>
        </Button>
      </div>
    );
  }

  if (estado.fase === "esgotado") {
    return (
      <div className="bg-white rounded-2xl shadow-xl p-8 md:p-12 text-center">
        <p className="text-sm font-semibold uppercase tracking-wider text-[color:var(--im-laranja)] mb-3">As {EVENTO.capacidade} vagas estão reservadas</p>
        <p className="text-lg text-[#3D3D3D]/80 mb-8 max-w-xl mx-auto">
          Reserva sem Pix dura 24 horas. Se alguém desistir, a vaga volta para cá — e quem está na lista
          de espera é avisado primeiro.
        </p>
        <Button size="lg" className="bg-green-700 hover:bg-green-800 text-white px-8 py-6 rounded-full font-semibold shadow-lg transition-all hover:scale-105" asChild>
          <a href={WHATSAPP_LISTA_ESPERA} target="_blank" rel="noopener noreferrer">
            <MessageCircle className="mr-2 h-5 w-5" />
            Entrar na lista de espera
          </a>
        </Button>
      </div>
    );
  }

  if (estado.fase === "reservado") return <Pix reserva={estado.reserva} nome={estado.nome} />;

  const { vagas } = estado;
  const poucas = vagas.restantes <= 3;
  return (
    <form onSubmit={enviar} className="bg-white rounded-2xl shadow-xl p-6 md:p-10" noValidate>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-8">
        <div>
          <p className="text-2xl font-bold text-[#3D3D3D]">
            {vagas.restantes} de {vagas.capacidade} vagas disponíveis
          </p>
          <p className="text-sm text-[#3D3D3D]/60 mt-1">
            {vagas.confirmadas > 0 && `${vagas.confirmadas} confirmada${vagas.confirmadas > 1 ? "s" : ""}`}
            {vagas.confirmadas > 0 && vagas.aguardando > 0 && " · "}
            {vagas.aguardando > 0 && `${vagas.aguardando} aguardando Pix`}
            {vagas.confirmadas === 0 && vagas.aguardando === 0 && "Seja a primeira pessoa da turma."}
          </p>
        </div>
        <div className="flex gap-1.5" aria-hidden="true">
          {Array.from({ length: vagas.capacidade }, (_, i) => (
            <span key={i} className={`h-2.5 w-5 rounded-full ${i < vagas.capacidade - vagas.restantes ? "bg-[#1E4A58]" : poucas ? "bg-[#E8933D]" : "bg-gray-200"}`} />
          ))}
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        <label className="block">
          <span className="text-sm font-semibold text-[#3D3D3D]">Nome e sobrenome</span>
          <input required name="nome" autoComplete="name" value={form.nome} onChange={e => setForm({ ...form, nome: e.target.value })} className="mt-1.5 w-full rounded-xl border border-gray-300 px-4 py-3 text-[#3D3D3D] focus:outline-none focus:ring-2 focus:ring-[#2C5F6F]" placeholder="Como está no documento" />
        </label>
        <label className="block">
          <span className="text-sm font-semibold text-[#3D3D3D]">WhatsApp</span>
          <input required name="whatsapp" type="tel" inputMode="tel" autoComplete="tel" value={form.whatsapp} onChange={e => setForm({ ...form, whatsapp: e.target.value })} className="mt-1.5 w-full rounded-xl border border-gray-300 px-4 py-3 text-[#3D3D3D] focus:outline-none focus:ring-2 focus:ring-[#2C5F6F]" placeholder="(16) 99999-9999" />
        </label>
        <label className="block md:col-span-2">
          <span className="text-sm font-semibold text-[#3D3D3D]">E-mail</span>
          <input required name="email" type="email" autoComplete="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="mt-1.5 w-full rounded-xl border border-gray-300 px-4 py-3 text-[#3D3D3D] focus:outline-none focus:ring-2 focus:ring-[#2C5F6F]" placeholder="voce@exemplo.com" />
        </label>
        {/* Campo isca: invisível para pessoas, preenchido por robô. */}
        <div className="absolute -left-[9999px] top-auto w-px h-px overflow-hidden" aria-hidden="true">
          <label>Site<input tabIndex={-1} autoComplete="off" name="site" value={form.site} onChange={e => setForm({ ...form, site: e.target.value })} /></label>
        </div>
      </div>

      <div className="mt-6 space-y-3">
        <label className="flex items-start gap-3 text-sm text-[#3D3D3D]/85 cursor-pointer">
          <input type="checkbox" checked={form.atletaCarefit} onChange={e => setForm({ ...form, atletaCarefit: e.target.checked })} className="mt-1 h-4 w-4 accent-[#2C5F6F]" />
          <span>Já sou atleta da CareFit.</span>
        </label>
        <label className="flex items-start gap-3 text-sm text-[#3D3D3D]/85 cursor-pointer">
          <input type="checkbox" required checked={form.triagem} onChange={e => setForm({ ...form, triagem: e.target.checked })} className="mt-1 h-4 w-4 accent-[#2C5F6F]" />
          <span>
            Li as contraindicações ({CONTRAINDICACOES.join("; ")}) e, se alguma for o meu caso, falo com a equipe antes de entrar na água.
          </span>
        </label>
      </div>

      {erro && (
        <p role="alert" className="mt-5 rounded-xl bg-red-50 border border-red-200 text-red-800 px-4 py-3 text-sm">
          {erro} <a className="underline font-semibold" href={WHATSAPP_VAGA} target="_blank" rel="noopener noreferrer">Reservar pelo WhatsApp</a>
        </p>
      )}

      <div className="mt-8 flex flex-col items-center gap-3">
        <Button type="submit" size="lg" disabled={enviando} className="bg-[#B45309] hover:bg-[#92400E] text-white text-base md:text-lg px-10 py-6 rounded-full font-bold shadow-lg transition-all hover:scale-105 disabled:opacity-70 disabled:hover:scale-100">
          {enviando ? <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Reservando…</> : <>Reservar minha vaga por {EVENTO.preco}<ArrowRight className="ml-2 h-5 w-5" /></>}
        </Button>
        <p className="text-xs text-[#3D3D3D]/60 text-center max-w-md">
          Depois de reservar você recebe o código Pix com o valor preenchido: {EVENTO.preco}, com o cupom JUVI já aplicado. A vaga fica guardada por 24 horas até o comprovante chegar.
        </p>
      </div>
    </form>
  );
}

function Pix({ reserva, nome }: { reserva: ReservaIceMind; nome: string }) {
  const [copiado, setCopiado] = useState<"codigo" | "chave" | null>(null);
  const primeiroNome = nome.split(" ")[0];
  const valor = `R$ ${reserva.valor},00`;
  const mensagem = linkWhatsapp(`Olá! Fiz a reserva ${reserva.codigo} do Ice Mind Experience (domingo 13/12) em nome de ${nome}. Segue o comprovante do Pix de ${valor}.`);

  async function copiar(texto: string, qual: "codigo" | "chave") {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(qual);
      window.setTimeout(() => setCopiado(null), 2500);
    } catch {
      // Sem clipboard (navegador antigo ou sem https): o texto fica visível para copiar à mão.
      setCopiado(null);
    }
  }

  return (
    <div id="reserva-pix" className="bg-white rounded-2xl shadow-xl p-6 md:p-10">
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-4">
          <Check className="w-8 h-8 text-green-700" />
        </div>
        <p className="text-sm font-semibold uppercase tracking-wider text-[color:var(--im-laranja)]">Reserva {reserva.codigo}</p>
        <h3 className="text-2xl md:text-3xl font-bold text-[#3D3D3D] mt-2">
          {reserva.repetida ? `${primeiroNome}, você já tinha uma reserva com este WhatsApp.` : `Vaga guardada, ${primeiroNome}!`}
        </h3>
        <p className="text-[#3D3D3D]/75 mt-3 max-w-xl mx-auto">
          {reserva.repetida
            ? "Se o Pix já foi feito, é só mandar o comprovante. Se não, ele segue abaixo com o valor preenchido."
            : "Ela fica sua por 24 horas. Faça o Pix e mande o comprovante no WhatsApp para confirmar."}
        </p>
      </div>

      <ol className="space-y-5">
        <li className="rounded-2xl border border-gray-200 p-5 md:p-6">
          <p className="text-xs font-bold tracking-wider text-[#2C5F6F] mb-2">PASSO 1 · PAGUE {valor} VIA PIX</p>
          <p className="text-sm text-[#3D3D3D]/80 mb-4">
            Abra o app do seu banco, escolha <strong>Pix copia e cola</strong> e cole o código abaixo. O valor e a identificação da sua reserva já vão preenchidos.
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            <textarea readOnly value={reserva.pix.copiaECola} rows={3} onFocus={e => e.currentTarget.select()} className="flex-1 rounded-xl border border-gray-300 bg-gray-50 px-3 py-2 text-xs font-mono text-[#3D3D3D] break-all resize-none" aria-label="Código Pix copia e cola" />
            <Button type="button" onClick={() => copiar(reserva.pix.copiaECola, "codigo")} className="bg-[#1E4A58] hover:bg-[#163842] text-white rounded-xl px-5 py-3 font-semibold sm:self-stretch">
              {copiado === "codigo" ? <><Check className="mr-2 h-4 w-4" /> Copiado</> : <><Copy className="mr-2 h-4 w-4" /> Copiar código Pix</>}
            </Button>
          </div>
          <div className="mt-4 text-sm text-[#3D3D3D]/80">
            <p>Prefere digitar a chave? <strong>Chave Pix (CNPJ): {formatarCnpj(reserva.pix.chave)}</strong>
              <button type="button" onClick={() => copiar(reserva.pix.chave, "chave")} className="ml-2 inline-flex items-center gap-1 text-[#2C5F6F] font-semibold underline-offset-2 hover:underline">
                {copiado === "chave" ? <><Check className="h-3.5 w-3.5" /> copiada</> : <><Copy className="h-3.5 w-3.5" /> copiar</>}
              </button>
            </p>
            <p className="mt-1">O banco vai mostrar o recebedor <strong>{reserva.pix.titular}</strong> — é a CareFit. Valor: <strong>{valor}</strong> ({EVENTO.cupom.toLowerCase()}).</p>
          </div>
        </li>

        <li className="rounded-2xl border border-gray-200 p-5 md:p-6">
          <p className="text-xs font-bold tracking-wider text-[#2C5F6F] mb-2">PASSO 2 · MANDE O COMPROVANTE</p>
          <p className="text-sm text-[#3D3D3D]/80 mb-4">
            Envie o comprovante no WhatsApp da CareFit com o seu código <strong>{reserva.codigo}</strong>. A mensagem já vai pronta; é só anexar a imagem.
          </p>
          <Button size="lg" className="bg-green-700 hover:bg-green-800 text-white px-8 py-6 rounded-full font-semibold shadow-lg transition-all hover:scale-105" asChild>
            <a href={mensagem} target="_blank" rel="noopener noreferrer">
              <MessageCircle className="mr-2 h-5 w-5" />
              Enviar comprovante no WhatsApp
            </a>
          </Button>
        </li>

        <li className="rounded-2xl border border-gray-200 p-5 md:p-6">
          <p className="text-xs font-bold tracking-wider text-[#2C5F6F] mb-2">PASSO 3 · CONFIRMAÇÃO</p>
          <p className="text-sm text-[#3D3D3D]/80">
            A gente confere o Pix, confirma a sua vaga por WhatsApp e manda as orientações do dia: o que levar,
            horário de chegada e a triagem. Domingo, 13/12, 8h30, na CareFit Run Base.
          </p>
        </li>
      </ol>

      <p className="mt-6 text-xs text-[#3D3D3D]/55 text-center">
        Sem o Pix em 24 horas a reserva expira e a vaga volta para a página. Reembolso integral até 3 dias antes do evento.
      </p>
    </div>
  );
}

export default IceMindExperience;
