import { br } from '../palco.js';

export const descricao = 'Um robô de quatro rodas arranca. Setas mostram quanto peso há em cada eixo: ele vai para trás quando o robô acelera. Pedindo demais, a roda patina ou a frente levanta.';
export const dica = 'Aumente a aceleração pedida até algo ficar vermelho. Depois troque a tração e repita. Com o centro de massa bem alto e tração traseira, ele empina antes de patinar.';
export const opcoes = { camera: [0.35, -1.7, 0.75], alvo: [0, 0, 0.2] };

const G = 9.81, MU = 0.6, L = 0.4, ATRAS = 0.5, MASSA = 8, RAIO = 0.07;

/** A conta do capítulo 3.4: a maior aceleração e o que acontece depois dela. */
export function maiorAceleracao(tracao, h) {
  const aderencia = { traseira: (MU * G * ATRAS) / (1 - (MU * h) / L), dianteira: (MU * G * (1 - ATRAS)) / (1 + (MU * h) / L), quatro: MU * G }[tracao];
  const empinar = (G * (1 - ATRAS) * L) / h;
  return aderencia < empinar ? { a: aderencia, fim: 'patina' } : { a: empinar, fim: 'empina' };
}

export default function (p) {
  const { COR, THREE } = p, chao = p.piso(6, 24), carro = p.adicionar(new THREE.Group());
  carro.position.x = -L / 2; // o grupo gira em torno do contato da roda de trás
  const corpo = p.caixote(0.5, 0.24, 0.1, COR.turquesa), poste = p.caixote(0.03, 0.03, 1, COR.apagado), massa = p.bola(0.045, COR.amarelo); corpo.position.set(L / 2, 0, 0.13);
  const rodas = [[0, 0.16], [0, -0.16], [L, 0.16], [L, -0.16]].map(([x, y]) => {
    const g = new THREE.Group(), pneu = p.roda(RAIO, 0.05, COR.claro), raio = p.caixote(0.012, 0.056, RAIO * 1.9, COR.laranja);
    g.add(pneu, raio); g.position.set(x, y, RAIO); g.pneu = pneu; g.frente = x > 0; return g;
  });
  carro.add(corpo, poste, massa, ...rodas); massa.position.x = poste.position.x = L / 2;
  const setas = [0, 1].map(() => p.seta([0, 0, 0], [0, 0, 0.1], COR.laranja, 0.012)), pesos = [p.rotulo('', [0, 0, 0], COR.laranja), p.rotulo('', [0, 0, 0], COR.laranja)], aviso = p.rotulo('', [0, 0, 0.7], COR.vermelho);
  const nome = p.rotulo('centro de massa', [0, 0, 0], COR.amarelo); p.rotulo('frente →', [0.55, 0, 0.02], COR.apagado);

  const NOMES = ['traseira', 'dianteira', 'quatro']; let qual = 0, x, v, giro, levante;
  const pedida = p.faixa('Aceleração pedida', { min: 0, max: 8, passo: 0.1, valor: 3, unidade: 'm/s²' }), h = p.faixa('Altura do centro de massa', { min: 0.05, max: 0.45, passo: 0.01, valor: 0.2, unidade: 'm' });
  const troca = p.botao('Tração: traseira', () => { qual = (qual + 1) % 3; troca.textContent = `Tração: ${qual === 2 ? 'nas quatro' : NOMES[qual]}`; x = v = levante = 0; }, { destaque: true });
  const lt = p.leitura('Teto'), la = p.leitura('Aceleração conseguida'), lf = p.leitura('Peso no eixo da frente');

  p.inicio(() => { x = v = giro = levante = 0; });
  p.quadro((_, dt) => {
    const { a: teto, fim } = maiorAceleracao(NOMES[qual], h.valor), demais = pedida.valor > teto + 1e-9, a = Math.min(pedida.valor, teto);
    v += a * dt; if (v > 5) v = 0; // depois de 5 m/s, arranca de novo
    x += v * dt; giro += ((v + (demais && fim === 'patina' ? 6 : 0)) * dt) / RAIO;
    chao.position.x = -(x % 0.25);
    levante = Math.max(0, Math.min(0.35, levante + (demais && fim === 'empina' ? 0.6 : -1.5) * dt)); carro.rotation.y = -levante;
    for (const g of rodas) {
      const motriz = qual === 2 || g.frente === (qual === 1);
      g.rotation.y = motriz ? giro : x / RAIO; g.pneu.material.color.setHex(demais && fim === 'patina' && motriz ? COR.vermelho : motriz ? COR.turquesa : COR.claro);
    }
    massa.position.z = h.valor; nome.position.set(0, 0, h.valor + 0.1); poste.scale.z = Math.max(0.01, h.valor); poste.position.z = h.valor / 2;
    const frente = MASSA * (G * (1 - ATRAS) - (a * h.valor) / L), normais = [MASSA * G - frente, frente];
    normais.forEach((N, i) => { const xs = i ? L / 2 : -L / 2; setas[i].mover([xs, -0.3, 0], [xs, -0.3, Math.max(0, N) / 160]); pesos[i].position.set(xs, -0.3, Math.max(0, N) / 160 + 0.06); pesos[i].texto(`${br(Math.max(0, N), 0)} N`); });
    aviso.texto(demais ? (fim === 'patina' ? 'patinando' : 'empinando') : '');
    lt(`${br(teto, 2)} m/s² (${fim})`); la(`${br(a, 2)} m/s²`); lf(`${br((100 * Math.max(0, frente)) / (MASSA * G), 0)}%`);
  });
}
