import { br } from '../palco.js';

export const descricao = 'Dois robôs andam em linha reta por um corredor, um contra o outro. Cada um risca com uma caneta um papel que corre por baixo, e os riscos formam o gráfico de posição por tempo.';
export const dica = 'Os robôs só andam para os lados; quem corre é o papel. O risco inclinado é o gráfico, não o caminho.';
export const opcoes = { camera: [4.5, -10.6, 9.2], alvo: [4.5, -2.7, 0] };

const FIM = 8; // segundos de papel

export default function (p) {
  const { COR } = p;
  p.caixote(11.4, 1.1, 0.06, COR.risco).position.set(4.5, 0.6, -0.04);
  p.caixote(10.4, 6.2, 0.02, 0x1f3037).position.set(4.5, -3.1, -0.03);
  for (let x = 0; x <= 9; x += 3) { p.linha([[x, 0, 0], [x, -6.2, 0]], COR.risco, 1); p.rotulo(`${x} m`, [x, -6.6, 0]); }

  const robo = (cor, sentido, nome) => {
    const corpo = p.caixote(0.8, 0.6, 0.35, cor);
    const rodas = [-0.25, 0.25].map((x) => { const r = p.roda(0.16, 0.7, COR.claro); r.position.set(x, 0, -0.2); return r; });
    corpo.add(...rodas, p.rotulo(nome, [0, 0, 0.55], cor));
    // A caneta fica no para-choque: é o ponto que conta como posição.
    return { risco: p.linha([], cor, 4), por: (x) => corpo.position.set(x - sentido * 0.4, 0.45, 0.36) };
  };
  const A = robo(COR.turquesa, 1, 'A'), B = robo(COR.laranja, -1, 'B');
  const segundos = Array.from({ length: FIM }, (_, k) => ({ k, linha: p.linha([[-0.6, 0, 0], [9.6, 0, 0]], COR.risco, 1.5), nome: p.rotulo(`${k} s`) }));
  const pano = p.roda(0.3, 0.02, COR.amarelo); pano.rotation.x = Math.PI / 2;

  const vA = p.faixa('Velocidade de A', { min: 0, max: 7, passo: 0.5, valor: 2, unidade: 'm/s', aoMudar: () => p.recomecar() });
  const vB = p.faixa('Velocidade de B', { min: 0, max: 3, passo: 0.5, valor: 1, unidade: 'm/s', aoMudar: () => p.recomecar() });
  const relogio = p.leitura('Tempo'), ondeA = p.leitura('Robô A'), ondeB = p.leitura('Robô B');

  let t;
  p.inicio(() => { t = 0; });
  p.quadro((_, dt) => {
    const encontro = 8 / (vA.valor + vB.valor);
    t = Math.min(t + Math.max(0, dt), encontro, FIM);
    const bateu = t === encontro, a = 1 + vA.valor * t, b = 9 - vB.valor * t;
    A.por(a); B.por(b);
    A.risco.pontos([[1, -t, 0.02], [a, 0, 0.02]]);
    B.risco.pontos([[9, -t, 0.02], [b, 0, 0.02]]);
    for (const { k, linha, nome } of segundos) {
      const y = k - t;
      linha.visible = nome.visible = y <= 0 && y > -6.2;
      linha.position.y = y; nome.position.set(-1.05, y, 0);
    }
    pano.visible = bateu; pano.position.set(a, 0, 0.03);
    relogio(`${br(t, 2)} s${bateu ? ' (encontro)' : ''}`); ondeA(`${br(a, 2)} m`); ondeB(`${br(b, 2)} m`);
  });
}
