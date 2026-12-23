import { br, limitar } from '../palco.js';
import { sorteador, grafico, graus, rad, rms } from './_comum.js';

export const descricao = 'Um corpo balança 3 graus para cada lado. Três ponteiros mostram o ângulo segundo o giroscópio, o acelerômetro e o filtro complementar, e um gráfico guarda a história.';
export const dica = 'Ângulos dos ponteiros aumentados 5 vezes. Entre 8 e 10 s o robô acelera e o acelerômetro se confunde. Procure o τ que erra menos.';
export const opcoes = { camera: [0.5, -8.4, 2.6], alvo: [0.5, 0, 1.55] };

const h = 0.004, FIM = 20, N = FIM / h, EXAGERO = 5;

/** Mesmo ensaio do capítulo 6.3: balanço de ±3° e 1 m/s² entre 8 e 10 s. */
export function ensaio(semente = 0) {
  const s = sorteador(semente), real = [], giro = [], acel = [];
  for (let k = 0; k < N; k++) {
    const t = k * h, w = 2 * Math.PI * 0.5, th = rad(3) * Math.sin(w * t), a = t > 8 && t < 10 ? 1 : 0;
    real.push(th);
    giro.push(rad(3) * w * Math.cos(w * t) + rad(0.5) + s.normal(0, 0.01));
    acel.push(Math.atan2(-(a * Math.cos(th) - 9.81 * Math.sin(th) + s.normal(0, 0.15)), a * Math.sin(th) + 9.81 * Math.cos(th) + s.normal(0, 0.15)));
  }
  let soma = 0;
  return { real, giro, acel, integrado: giro.map((w) => (soma += h * w)) };
}
export function complementar({ giro, acel }, tau) {
  const alfa = tau / (tau + h), saida = [0];
  for (let k = 1; k < N; k++) saida.push(alfa * (saida[k - 1] + h * giro[k]) + (1 - alfa) * acel[k]);
  return saida;
}
export const erro = (est, real) => graus(rms(est.map((v, k) => v - real[k])));

export default function (p) {
  const { COR, THREE } = p;
  const dados = ensaio();
  let filtro;

  // Corpo de verdade: gira em torno do eixo das rodas.
  const PE = [-2.4, 0, 0.35], corpo = p.adicionar(new THREE.Group());
  corpo.position.set(...PE);
  const caixa = p.caixote(0.55, 0.5, 1.1, COR.risco); caixa.position.z = 0.75; corpo.add(caixa);
  for (const y of [-0.36, 0.36]) { const r = p.roda(0.35, 0.12, 0x39464d); r.position.set(PE[0], y, PE[2]); }
  const piso = p.piso(14, 14); piso.position.x = 0.5;
  const ponteiro = (cor, y, largura) => { const l = p.linha([], cor, largura); return (th) => { const a = limitar(th * EXAGERO, -1.5, 1.5); l.pontos([[PE[0], y, PE[2]], [PE[0] + 1.9 * Math.sin(a), y, PE[2] + 1.9 * Math.cos(a)]]); }; };
  const P = { acel: ponteiro(COR.laranja, -0.6, 2.5), giro: ponteiro(COR.vermelho, -0.62, 3), filtro: ponteiro(COR.turquesa, -0.64, 5) };
  const empurrao = p.seta([0, 0, 0], [0, 0, 0], COR.amarelo, 0.05), aviso = p.rotulo('', [PE[0], -0.6, 3.1], COR.amarelo);

  const ponto = grafico(p, { origem: [-0.2, 0, 0.35], largura: 4.2, altura: 2.5, t: [0, FIM], v: [-8, 13], marcas: [-5, 0, 5, 10], unidade: '°' });
  p.rotulo('20 s', ponto(FIM, -9.5), COR.apagado);
  const nomes = [['giroscópio', COR.vermelho, 0.2, 3.65], ['acelerômetro', COR.laranja, 0.75, 3.65], ['filtro', COR.turquesa, 0.2, 3.15], ['verdade', COR.claro, 0.75, 3.15]];
  nomes.forEach(([n, cor, x, z]) => p.rotulo(n, [-0.2 + 4.2 * x, 0, z], cor));
  const curva = { acel: p.linha([], COR.laranja, 1), giro: p.linha([], COR.vermelho, 2.5), real: p.linha([], COR.claro, 1.5), filtro: p.linha([], COR.turquesa, 3) };

  const tau = p.faixa('Constante de tempo τ', { min: 0.1, max: 10, passo: 0.1, valor: 1, unidade: 's', aoMudar: calcular });
  const eF = p.leitura('Erro do filtro'), eG = p.leitura('Erro do giroscópio'), eA = p.leitura('Erro do acelerômetro');
  function calcular() { filtro = complementar(dados, tau.valor); eF(`${br(erro(filtro, dados.real), 2)}°`); }
  calcular();
  eG(`${br(erro(dados.integrado, dados.real), 2)}°`); eA(`${br(erro(dados.acel, dados.real), 2)}°`);

  p.quadro((t) => {
    const k = limitar(Math.floor((t * 1.6) / h), 0, N - 1), T = k * h; // um pouco mais rápido que a vida
    corpo.rotation.y = dados.real[k] * EXAGERO;
    P.giro(dados.integrado[k]); P.acel(dados.acel[k]); P.filtro(filtro[k]);
    const acelera = T > 8 && T < 10;
    empurrao.mover([PE[0] - 0.6, -0.7, 0.12], [PE[0] + (acelera ? 0.8 : -0.6), -0.7, 0.12]);
    aviso.texto(acelera ? 'acelerando' : ''); aviso.visible = acelera;
    const traco = (serie, passo) => { const l = []; for (let i = 0; i <= k; i += passo) l.push(ponto(i * h, graus(serie[i]))); return l; };
    curva.acel.pontos(traco(dados.acel, 12)); curva.giro.pontos(traco(dados.integrado, 25)); curva.real.pontos(traco(dados.real, 25)); curva.filtro.pontos(traco(filtro, 25));
  });
}
