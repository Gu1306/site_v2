import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useEffect, lazy, Suspense } from "react";
import Navigation from "./components/Navigation";
import CookieBanner from "./components/CookieBanner";
import { paginaVista } from "./lib/tracking";

// A home é a porta de entrada: entra no bundle inicial para não custar
// um round-trip extra antes da primeira pintura. Todas as outras rotas
// são carregadas sob demanda (ver React.lazy abaixo).
import Index from "./pages/Index";

const Manifesto = lazy(() => import("./pages/Manifesto"));
const Servicos = lazy(() => import("./pages/Servicos"));
const Planos = lazy(() => import("./pages/Planos"));
const Espaco = lazy(() => import("./pages/Espaco"));
const Comunidade = lazy(() => import("./pages/Comunidade"));
const Contato = lazy(() => import("./pages/Contato"));
const Agendar = lazy(() => import("./pages/Agendar"));
const IceMindExperience = lazy(() => import("./pages/IceMindExperience"));
const NossaHistoria = lazy(() => import("./pages/NossaHistoria"));
const CareFitCast = lazy(() => import("./pages/CareFitCast"));
const FisioterapiaCorredores = lazy(() => import("./pages/FisioterapiaCorredores"));
const RecoveryCorredores = lazy(() => import("./pages/RecoveryCorredores"));
const AvaliacaoCorredor = lazy(() => import("./pages/AvaliacaoCorredor"));
const FortalecimentoCorredores = lazy(() => import("./pages/FortalecimentoCorredores"));
const TesteDeForca = lazy(() => import("./pages/TesteDeForca"));
const FisioterapiaTriatletas = lazy(() => import("./pages/FisioterapiaTriatletas"));
const TreinamentoMaratona = lazy(() => import("./pages/TreinamentoMaratona"));
const PrevencaoLesoes = lazy(() => import("./pages/PrevencaoLesoes"));
const LesoesNaCorrida = lazy(() => import("./pages/LesoesNaCorrida"));
const Canelite = lazy(() => import("./pages/Canelite"));
const FascitePlantar = lazy(() => import("./pages/FascitePlantar"));
const TendiniteAquiles = lazy(() => import("./pages/TendiniteAquiles"));
const DorNoJoelho = lazy(() => import("./pages/DorNoJoelho"));
const BandaIliotibial = lazy(() => import("./pages/BandaIliotibial"));
const FraturaEstresse = lazy(() => import("./pages/FraturaEstresse"));
const LandingPerformance = lazy(() => import("./pages/LandingPerformance"));
const ConhecaCareFit = lazy(() => import("./pages/ConhecaCareFit"));
const Feedback = lazy(() => import("./pages/Feedback"));
const FichaPreAula = lazy(() => import("./pages/FichaPreAula"));
const AgendamentoFortalecimento = lazy(() => import("./pages/AgendamentoFortalecimento"));
const AgendamentoYoga = lazy(() => import("./pages/AgendamentoYoga"));
const Links = lazy(() => import("./pages/Links"));
const PrimeiraSessao = lazy(() => import("./pages/PrimeiraSessao"));
const FortalecimentoTurma = lazy(() => import("./pages/FortalecimentoTurma"));
const AppAtleta = lazy(() => import("./pages/AppAtleta"));
const CancelarAula = lazy(() => import("./pages/CancelarAula"));
const Blog = lazy(() => import("./pages/Blog"));
const BlogPost = lazy(() => import("./pages/BlogPost"));
const NotFound = lazy(() => import("./pages/NotFound"));
const PainelFortalecimento = lazy(() => import("./pages/PainelFortalecimento"));
const PainelAvaliacaoForca = lazy(() => import("./pages/PainelAvaliacaoForca"));
const GestaoInicio = lazy(() => import("./pages/gestao/GestaoInicio"));
const GestaoFinanceiro = lazy(() => import("./pages/gestao/GestaoFinanceiro"));
const GestaoCampanha = lazy(() => import("./pages/gestao/GestaoCampanha"));
const GestaoEquipe = lazy(() => import("./pages/gestao/GestaoEquipe"));
const GestaoOperacao = lazy(() => import("./pages/gestao/GestaoOperacao"));
const GestaoConteudo = lazy(() => import("./pages/gestao/GestaoConteudo"));
const GestaoRoteiros = lazy(() => import("./pages/gestao/GestaoRoteiros"));
const LandingAds = lazy(() => import("./pages/LandingAds"));
const Privacidade = lazy(() => import("./pages/Privacidade"));

const HIDE_NAV_ON = ["/conheca-a-carefit", "/performance-ribeirao-preto", "/painel-fortalecimento", "/painel-avaliacao-forca", "/links", "/primeira-sessao", "/app", "/cancelar-aula"];

const ConditionalNavigation = () => {
  const { pathname } = useLocation();
  // /lp/* são landing pages de anúncio: sem menu, para ninguém sair do funil.
  // /gestao/* é a central interna da equipe: também sem o menu do site.
  if (HIDE_NAV_ON.includes(pathname) || pathname.startsWith("/lp/") || pathname === "/gestao" || pathname.startsWith("/gestao/")) return null;
  return <Navigation />;
};

// Sem isso o React Router mantém a posição de scroll ao trocar de rota,
// e quem sai de uma página longa cai no meio da próxima.
const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

// Cada troca de rota vira um page_view no Google tag (públicos de remarketing).
const PageViewTracker = () => {
  const { pathname, search } = useLocation();
  useEffect(() => {
    // Espera o título da página nova (useSeo) antes de registrar.
    const t = window.setTimeout(() => paginaVista(pathname + search), 300);
    return () => window.clearTimeout(t);
  }, [pathname, search]);
  return null;
};

const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div
      className="w-10 h-10 rounded-full border-4 border-muted border-t-primary animate-spin"
      role="status"
      aria-label="Carregando"
    />
  </div>
);

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <ScrollToTop />
        <PageViewTracker />
        <ConditionalNavigation />
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/manifesto" element={<Manifesto />} />
            <Route path="/servicos" element={<Servicos />} />
            <Route path="/planos" element={<Planos />} />
            {/* Era o programa de 12 semanas a R$ 5.400, que não existe mais; o servidor já responde 301 para /planos */}
            <Route path="/jornada" element={<Navigate to="/planos" replace />} />
            {/* Página antiga, com a equipe de 2024; o servidor já responde 301 para /nossa-historia */}
            <Route path="/historia" element={<Navigate to="/nossa-historia" replace />} />
            <Route path="/espaco" element={<Espaco />} />
            <Route path="/comunidade" element={<Comunidade />} />
            {/* Descrevia grupos de WhatsApp que nunca existiram; o servidor já responde 301 para a home */}
            <Route path="/comunidade-carefit" element={<Navigate to="/" replace />} />
            <Route path="/contato" element={<Contato />} />
            <Route path="/agendar" element={<Agendar />} />
            <Route path="/ice-mind-experience" element={<IceMindExperience />} />
            <Route path="/nossa-historia" element={<NossaHistoria />} />
            <Route path="/carefit-cast" element={<CareFitCast />} />
            <Route path="/fisioterapia-para-corredores-ribeirao-preto" element={<FisioterapiaCorredores />} />
            {/* Nutrição não é mais serviço da CareFit; o servidor já responde 301 para a home */}
            <Route path="/nutricao-para-corredores-ribeirao-preto" element={<Navigate to="/" replace />} />
            <Route path="/recovery-corredores-ribeirao-preto" element={<RecoveryCorredores />} />
            <Route path="/avaliacao-do-corredor-ribeirao-preto" element={<AvaliacaoCorredor />} />
            <Route path="/fortalecimento-para-corredores-ribeirao-preto" element={<FortalecimentoCorredores />} />
            <Route path="/teste-de-forca-ribeirao-preto" element={<TesteDeForca />} />
            <Route path="/fisioterapia-para-triatletas-ribeirao-preto" element={<FisioterapiaTriatletas />} />
            <Route path="/treinamento-para-maratona-ribeirao-preto" element={<TreinamentoMaratona />} />
            <Route path="/prevencao-de-lesoes-na-corrida-ribeirao-preto" element={<PrevencaoLesoes />} />
            <Route path="/lesoes-na-corrida" element={<LesoesNaCorrida />} />
            <Route path="/canelite-ribeirao-preto" element={<Canelite />} />
            <Route path="/fascite-plantar-ribeirao-preto" element={<FascitePlantar />} />
            <Route path="/dor-no-joelho-corrida-ribeirao-preto" element={<DorNoJoelho />} />
            <Route path="/tendinite-aquiles-ribeirao-preto" element={<TendiniteAquiles />} />
            <Route path="/banda-iliotibial-ribeirao-preto" element={<BandaIliotibial />} />
            <Route path="/fratura-por-estresse-ribeirao-preto" element={<FraturaEstresse />} />
            <Route path="/performance-ribeirao-preto" element={<LandingPerformance />} />
            <Route path="/conheca-a-carefit" element={<ConhecaCareFit />} />
            <Route path="/feedback" element={<Feedback />} />
            <Route path="/ficha" element={<FichaPreAula />} />
            <Route path="/fortalecimento-em-turma" element={<FortalecimentoTurma />} />
            <Route path="/agendamento-fortalecimento" element={<AgendamentoFortalecimento />} />
            <Route path="/agendamento-yoga" element={<AgendamentoYoga />} />
            <Route path="/app" element={<AppAtleta />} />
            <Route path="/cancelar-aula" element={<CancelarAula />} />
            <Route path="/links" element={<Links />} />
            <Route path="/primeira-sessao" element={<PrimeiraSessao />} />
            <Route path="/lp/:slug" element={<LandingAds />} />
            <Route path="/privacidade" element={<Privacidade />} />
            <Route path="/painel-fortalecimento" element={<PainelFortalecimento />} />
            <Route path="/painel-avaliacao-forca" element={<PainelAvaliacaoForca />} />
            <Route path="/gestao" element={<GestaoInicio />} />
            <Route path="/gestao/financeiro" element={<GestaoFinanceiro />} />
            <Route path="/gestao/campanha" element={<GestaoCampanha />} />
            <Route path="/gestao/equipe" element={<GestaoEquipe />} />
            <Route path="/gestao/operacao" element={<GestaoOperacao />} />
            <Route path="/gestao/conteudo" element={<GestaoConteudo />} />
            <Route path="/gestao/roteiros" element={<GestaoRoteiros />} />
            <Route path="/blog" element={<Blog />} />
            <Route path="/blog/:slug" element={<BlogPost />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
        <CookieBanner />
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
