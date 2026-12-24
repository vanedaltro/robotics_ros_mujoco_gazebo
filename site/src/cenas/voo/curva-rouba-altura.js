import { br } from '../palco.js';
import { GRAU, montarAviao } from './_comum.js';
import { G, MASSA, PESO, montarVtol } from './_vtol.js';

export const descricao = 'O avião visto por trás, inclinado para a direita. A força que o segura inclina junto e se divide em duas partes: uma para cima, contra o peso, e uma para o lado, que faz a curva.';
export const dica = 'Incline com a força igual ao peso: a parte de cima encolhe e o avião desce. Aperte Repor a altura e veja quanta força a mais a curva pede.';
export const opcoes = { camera: [-6.4, 0, 0.9], alvo: [0, 0, 0.2], proporcao: 1.25 };
export const estatica = true;

export const partes = (graus, forca) => ({ cima: forca * Math.cos(graus * GRAU), lado: forca * Math.sin(graus * GRAU) });

export default function (p) {
  const { COR } = p, K = 0.075, aviao = montarAviao(p); montarVtol(p, aviao);
  const peso = p.seta([0, 0, 0], [0, 0, -1], COR.apagado, 0.035), total = p.seta([0, 0, 0], [0, 0, 1], COR.claro, 0.035), cima = p.seta([0, 0, 0], [0, 0, 1], COR.turquesa, 0.045), lado = p.seta([0, 0, 0], [0, -1, 0], COR.laranja, 0.045);
  const nCima = p.rotulo('segura o peso', [0, 0, 0], COR.turquesa), nLado = p.rotulo('faz a curva', [0, 0, 0], COR.laranja); const nTotal = p.rotulo('força total', [0, 0, 0], COR.claro); p.rotulo('peso', [0, 0.28, -1.1], COR.claro);
  const fechos = [0, 1].map(() => p.linha([], COR.risco, 1.5, { tracejada: true }));
  const inclina = p.faixa('Inclinação para a direita', { min: 0, max: 45, passo: 1, valor: 20, unidade: '°', aoMudar: mostrar });
  const forca = p.faixa('Força total', { min: 15, max: 30, passo: 0.01, valor: PESO, unidade: 'N', aoMudar: mostrar });
  p.botao('Repor a altura', () => { forca.definir(PESO / Math.cos(inclina.valor * GRAU)); mostrar(); }, { destaque: true });
  const la = p.leitura('Acelera para o lado'), lh = p.leitura('Altura, depois de 1 s'), lf = p.leitura('Força a mais que o peso');
  function mostrar() {
    const a = inclina.valor, { cima: c, lado: l } = partes(a, forca.valor), z = 0.12, d = -((PESO - c) / MASSA) / 2;
    aviao.grupo.rotation.x = a * GRAU;
    peso.mover([-0.3, 0, -0.1], [-0.3, 0, -0.1 - K * PESO]); total.mover([-0.3, 0, z], [-0.3, -K * l, z + K * c]);
    nTotal.position.set(-0.3, -K * l - 0.3, z + K * c + 0.14); cima.mover([-0.35, 0, z], [-0.35, 0, z + K * c]); nCima.position.set(-0.35, 0.5, z + 0.6 * K * c);
    lado.mover([-0.35, 0, z], [-0.35, -Math.max(0.01, K * l), z]); lado.visible = nLado.visible = l > 0.4; nLado.position.set(-0.35, -K * l - 0.35, z + 0.02);
    fechos[0].pontos(l > 0.4 ? [[-0.3, 0, z + K * c], [-0.3, -K * l, z + K * c]] : []); fechos[1].pontos(l > 0.4 ? [[-0.3, -K * l, z], [-0.3, -K * l, z + K * c]] : []);
    la(`${br(l / MASSA, 2)} m/s²`); lh(Math.abs(d) < 0.005 ? 'a mesma' : `${d < 0 ? 'desceu' : 'subiu'} ${br(100 * Math.abs(d), 0)} cm`); lf(`${br((100 * (forca.valor - PESO)) / PESO, 1)}%`); p.desenhar();
  }
  mostrar();
}
