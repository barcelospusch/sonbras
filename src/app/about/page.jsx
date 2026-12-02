import { Shell } from "@/components/shell";
import { SkyArt } from "@/components/sky-art";
import { FeatureCard, PageHeading } from "@/components/informational-page";
import {
  MapPinIcon,
  PlanetIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react/ssr";
import Link from "next/link";
export const metadata = { title: "Sobre a plataforma" };
export default function AboutPage() {
  return (
    <Shell>
      <PageHeading
        eyebrow="SOMBRAS QUE APROXIMAM MUNDOS"
        title="Sobre o Sonbras"
        description="Um ponto de encontro entre o seu horizonte e as próximas ocultações estelares."
      />
      <section className="hero about-hero" aria-labelledby="about-purpose-heading">
        <SkyArt />
        <div className="hero-copy">
          <span className="pill">
            <PlanetIcon size={16} weight="duotone" aria-hidden="true" />
            NOSSO PROPÓSITO
          </span>
          <h2 id="about-purpose-heading">Transformar uma predição em um plano de observação.</h2>
          <p>
            O Sonbras reúne seus sítios, os eventos que despertam seu interesse
            e as pessoas que compartilham esse olhar para o céu.
          </p>
        </div>
      </section>
      <section className="content-section" aria-labelledby="about-features-heading">
        <div className="content-section-heading">
          <p className="eyebrow">FERRAMENTAS E CONTEXTO</p>
          <h2 id="about-features-heading">O que você encontra no Sonbras</h2>
        </div>
        <div className="guide-grid">
          <FeatureCard icon={MapPinIcon} title="O céu a partir do seu sítio">
            <p>
              Defina seu local, raio de busca e altitude mínima da estrela.
              Explore predições por período, duração e queda de brilho para
              preparar sua sessão.
            </p>
          </FeatureCard>
          <FeatureCard icon={UsersThreeIcon} title="Uma comunidade de observadores">
            <p>
              Marque eventos, indique de qual sítio pretende observar e
              compartilhe seu perfil. Você escolhe quando tornar públicas suas
              marcações.
            </p>
          </FeatureCard>
          <FeatureCard icon={PlanetIcon} title="Conectado ao LIneA">
            <p>
              As predições são consultadas no LIneA Solar System Portal por meio
              da biblioteca occjs. Cada evento oferece um acesso direto à fonte
              oficial, com seus mapas e atualizações.
            </p>
            <a
              className="text-link"
              href="https://solarsystem.linea.org.br"
              target="_blank"
              rel="noreferrer"
            >
              Conheça o LIneA ↗
            </a>
          </FeatureCard>
          <FeatureCard title="Da posição à faixa de sombra">
            <p>
              O ponto verde indica o sítio dentro da sombra nominal; o vermelho,
              fora da sombra nominal e dentro da faixa de incerteza de 1σ; o
              branco, fora dessa faixa. A classificação usa as trajetórias
              fornecidas pelo LIneA e não representa garantia de detecção.
            </p>
            <p>
              Quando faltam dados de trajetória, mostramos a classificação como
              indisponível.
            </p>
          </FeatureCard>
        </div>
      </section>
      <section className="detail-panel" aria-labelledby="about-planning-heading">
        <h2 id="about-planning-heading">Seu planejamento, com contexto</h2>
        <p className="about-text">
          As predições podem mudar. A altitude é uma aproximação geométrica no
          instante central, sem considerar obstáculos locais ou refração. Os
          horários são apresentados em UTC e a duração prevista pode variar com
          a posição do observador. Consulte a página oficial do evento antes da
          observação.
        </p>
        <p className="about-text">
          Seu e-mail de login e as coordenadas dos sítios ficam fora do perfil
          público. Ao ativar a publicação, o link compartilhado pode mostrar
          seu nome, instituição, e-mail de contato opcional e suas marcações.
          Consulte a <Link className="text-link" href="/politica-de-privacidade">Política de Privacidade</Link>.
        </p>
      </section>
      <div className="page-actions">
        <Link href="/" className="button">Explorar meus sítios</Link>
        <Link href="/objects" className="button secondary">Buscar um objeto</Link>
      </div>
    </Shell>
  );
}
