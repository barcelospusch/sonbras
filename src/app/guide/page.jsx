import { Shell } from "@/components/shell";
import {
  BinocularsIcon,
  ClockIcon,
  CrosshairIcon,
  MapPinIcon,
  StarFourIcon,
} from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { FeatureCard, PageHeading } from "@/components/informational-page";
export const metadata = { title: "Guia de observação" };

const guideSteps = [
  {
    icon: MapPinIcon,
    title: "Escolha seu sítio",
    text: "Cadastre as coordenadas do ponto de observação. O raio, em quilômetros, seleciona faixas de sombra próximas; estar dentro do raio não garante que a sombra atravesse o sítio.",
  },
  {
    icon: BinocularsIcon,
    title: "Defina seu horizonte",
    text: "A altitude mínima é o ângulo da estrela acima do horizonte. Um valor maior ajuda a evitar regiões baixas do céu. O cálculo é feito no instante central do evento e não considera obstáculos locais.",
  },
  {
    icon: StarFourIcon,
    title: "Ajuste a queda de brilho",
    text: "Mag drop é a queda de magnitude prevista quando o corpo oculta a estrela. Valores maiores representam uma queda de brilho mais acentuada. Compare com a sensibilidade do seu equipamento.",
  },
  {
    icon: ClockIcon,
    title: "Fique atento ao tempo",
    text: "Todos os horários do Sonbras são apresentados em UTC. Converta para seu fuso ao planejar a sessão e sincronize seu sistema de aquisição. A duração exibida é a duração central prevista.",
  },
  {
    icon: CrosshairIcon,
    title: "Confira a trajetória",
    text: "Abra o evento no portal oficial do LIneA para conferir o mapa da sombra, as incertezas e as atualizações. A predição é uma estimativa: posição, duração e horário podem mudar.",
  },
];

export default function GuidePage() {
  return (
    <Shell>
      <PageHeading
        eyebrow="DA PREDIÇÃO À OBSERVAÇÃO"
        title="Prepare seu olhar"
        description="Alguns segundos de sombra podem revelar muito sobre um mundo distante."
      />
      <section className="content-section" aria-labelledby="guide-steps-heading">
        <div className="content-section-heading">
          <p className="eyebrow">EM CINCO ETAPAS</p>
          <h2 id="guide-steps-heading">Planeje sua observação</h2>
        </div>
        <ol className="guide-grid guide-steps">
          {guideSteps.map((item, index) => (
            <li key={item.title}>
              <FeatureCard
                icon={item.icon}
                title={item.title}
                step={String(index + 1).padStart(2, "0")}
              >
                <p>{item.text}</p>
              </FeatureCard>
            </li>
          ))}
        </ol>
      </section>
      <section className="detail-panel" aria-labelledby="keyboard-navigation-heading">
        <h2 id="keyboard-navigation-heading">Navegação por teclado</h2>
        <p>
          Use <kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>C</kbd> para ir ao conteúdo
          e <kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>R</kbd> para ir ao rodapé.
          Os mesmos destinos aparecem nos primeiros links ao pressionar <kbd>Tab</kbd>.
          Use <kbd>Esc</kbd> para fechar um diálogo.
        </p>
      </section>
      <div className="page-actions">
        <Link className="button" href="/">Explorar meus sítios</Link>
        <Link className="button secondary" href="/objects">Buscar um objeto</Link>
      </div>
    </Shell>
  );
}
