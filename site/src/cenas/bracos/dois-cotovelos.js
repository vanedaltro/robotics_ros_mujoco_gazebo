import { br, limitar } from '../palco.js';
import { braco2R, circulo, graus } from './_comum.js';

export const descricao = 'Um braço de dois elos sobre uma mesa alcança um alvo de duas maneiras, com o cotovelo para um lado ou para o outro.';
export const dica = 'Leve o alvo até a borda do círculo e as duas posturas viram uma só. Passe da borda e não existe ângulo que resolva.';
export const opcoes = { proporcao: 1.35, camera: [0, -3.6, 5.6], alvo: [0, -0.1, 0] };
export const estatica = true;

/** As duas posturas (a, b), ou null se o alvo está fora do alcance. Elos de 1 m, como no capítulo. */
export function inversa(x, y) {
  const c = (x * x + y * y - 2) / 2;
  if (c > 1 + 1e-9) return null;
  return [1, -1].map((sinal) => {
    const b = sinal * Math.acos(limitar(c, -1, 1));
    return [Math.atan2(y, x) - Math.atan2(Math.sin(b), 1 + Math.cos(b)), b];
  });
}

export default function (p) {
  const { COR } = p;
  p.piso(7, 14);
  p.linha(circulo(2, 0.01), COR.apagado, 2);
  p.rotulo('alcance: 2 m', [0, -2.25, 0]);
  const outro = braco2R(p, COR.laranja, 1, 1, { opacidade: 0.35 }), braco = braco2R(p, COR.turquesa, 1, 1);
  outro.position.z = 0.08; braco.position.z = 0.16;
  const mira = p.bola(0.09, COR.amarelo), reta = p.linha([], COR.claro, 1.5, { tracejada: true });
  const nome = p.rotulo('alvo');

  let qual = 0;
  const x = p.faixa('Alvo x', { min: -2, max: 2, passo: 0.05, valor: 1, unidade: 'm', aoMudar: atualizar });
  const y = p.faixa('Alvo y', { min: -2, max: 2, passo: 0.05, valor: 0.8, unidade: 'm', aoMudar: atualizar });
  p.botao('Trocar de cotovelo', () => { qual = 1 - qual; atualizar(); }, { destaque: true });
  const ombro = p.leitura('Ombro a'), cotovelo = p.leitura('Cotovelo b'), distancia = p.leitura('Do ombro ao alvo');

  function atualizar() {
    const d = Math.hypot(x.valor, y.valor), posturas = inversa(x.valor, y.valor);
    mira.position.set(x.valor, y.valor, 0.3);
    mira.material.color.set(posturas ? COR.amarelo : COR.vermelho);
    nome.position.set(x.valor + 0.1, y.valor + 0.25, 0.3);
    reta.pontos([[0, 0, 0.02], [x.valor, y.valor, 0.02]]);
    outro.visible = !!posturas;
    if (posturas) { braco.postura(...posturas[qual]); outro.postura(...posturas[1 - qual]); }
    else braco.postura(Math.atan2(y.valor, x.valor), 0); // o melhor que dá: esticar na direção do alvo
    // Em cima do ombro qualquer ângulo de ombro serve, e o capítulo avisa em vez de inventar um.
    ombro(!posturas ? 'não existe' : d < 1e-9 ? 'qualquer um' : `${br(graus(posturas[qual][0]), 1)}°`);
    cotovelo(posturas ? `${br(graus(posturas[qual][1]), 1)}°` : 'não existe');
    distancia(`${br(d, 2)} m`);
    p.desenhar();
  }
  atualizar();
}
