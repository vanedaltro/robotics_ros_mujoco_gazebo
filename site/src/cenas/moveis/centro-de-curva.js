import { br } from '../palco.js';
import { graus } from './_comum.js';

export const descricao = 'Um carro visto de cima, fazendo curva para a esquerda. Linhas perpendiculares às rodas se encontram no centro de curva quando cada roda dianteira vira o ângulo certo.';
export const dica = 'A câmera anda junto com o carro. Vire as duas rodas iguais e veja: as linhas não se encontram mais no mesmo ponto, e as rodas da frente arrastam de lado.';
export const opcoes = { proporcao: 1.35, camera: [-6.5, 2.6, 11.5], alvo: [1, 2.6, 0] };

const L = 2.5, D = 1.6, V = 3; // entre-eixos e bitola em m; velocidade em m/s

export default function (p) {
  const { THREE, COR } = p;
  const piso = p.piso(40, 40);
  const corpo = p.caixote(3.5, 1.1, 0.35, COR.turquesa); corpo.position.set(L / 2, 0, 0.55);
  const cabine = p.caixote(1.4, 0.95, 0.35, COR.claro); cabine.position.set(L / 2 - 0.35, 0, 0.88);
  for (const o of [corpo, cabine]) Object.assign(o.material, { transparent: true, opacity: 0.45, depthWrite: false }); // as linhas passam por baixo
  const rodas = [[L, D / 2], [L, -D / 2], [0, D / 2], [0, -D / 2]].map(([x, y]) => {
    const suporte = p.adicionar(new THREE.Group()), pneu = p.roda(0.38, 0.24, COR.claro), risco = p.caixote(0.62, 0.26, 0.1, COR.risco);
    pneu.add(risco); suporte.add(pneu); suporte.position.set(x, y, 0.38);
    return { x, y, suporte, pneu, linha: p.linha([], x ? COR.laranja : COR.apagado, 2.5) };
  });
  const caminho = p.linha([], COR.turquesa, 3, { tracejada: true });
  const centro = p.malha(new THREE.CylinderGeometry(0.12, 0.12, 0.5, 20), COR.amarelo); centro.rotation.x = Math.PI / 2;
  const nome = p.rotulo('centro de curva', [0, 0, 0], COR.amarelo), angulos = [p.rotulo('', [0, 0, 0], COR.laranja), p.rotulo('', [0, 0, 0], COR.laranja)];

  const raio = p.faixa('Raio da curva R', { min: 3, max: 7, passo: 0.1, valor: 5, unidade: 'm' });
  let iguais = false, giro;
  const chave = p.botao('Virar as duas iguais', () => { iguais = !iguais; chave.textContent = iguais ? 'Usar os ângulos de Ackermann' : 'Virar as duas iguais'; }, { destaque: true });
  const lerI = p.leitura('Roda interna'), lerE = p.leitura('Roda externa'), lerA = p.leitura('Arrasto da interna');

  p.inicio(() => { giro = 0; });
  p.quadro((_, dt) => {
    const R = raio.valor, certo = [Math.atan(L / (R - D / 2)), Math.atan(L / (R + D / 2))], meio = Math.atan(L / R), delta = iguais ? [meio, meio] : certo;
    giro += (V / R) * dt;
    // O carro fica parado no desenho; é o chão que gira em torno do centro de curva.
    piso.position.set(0, R, 0); piso.rotation.z = -giro;
    centro.position.set(0, R, 0.25); nome.position.set(-0.7, R, 0);
    caminho.pontos(Array.from({ length: 61 }, (_, i) => { const a = -1.9 + (i / 60) * 2.9; return [R * Math.sin(a), R - R * Math.cos(a), 0.02]; }));
    rodas.forEach(({ x, y, suporte, pneu, linha }, i) => {
      const d = delta[i] ?? 0, dist = Math.hypot(x, R - y);
      suporte.rotation.z = d; pneu.rotation.y = (giro * dist) / 0.38;
      const alcance = dist + 0.6; // passa um pouco do ponto para o cruzamento aparecer
      linha.pontos([[x, y, 0.05], [x - alcance * Math.sin(d), y + alcance * Math.cos(d), 0.05]]);
      if (x) { angulos[i].texto(`${br(graus(d), 1)}°`); angulos[i].position.set(x + 0.8, y + (i ? -0.35 : 0.1), 0.4); }
    });
    lerI(`${br(graus(delta[0]), 1)}°`); lerE(`${br(graus(delta[1]), 1)}°`); lerA(iguais ? `${br(graus(certo[0] - meio), 1)}° fora` : 'nenhum');
  });
}
