import { br, rk4 } from '../palco.js';

export const descricao = 'Um pêndulo de 2 kg balança ao lado de três barras: energia potencial, energia cinética e calor. A soma das três não muda.';
export const dica = 'Solto de 1 m, ele passa embaixo a 4,43 m/s, a mesma velocidade do robô que caiu reto. O caminho mudou; a conta de energia, não.';
export const opcoes = { proporcao: 1.5, camera: [0.35, -3.9, 1.15], alvo: [0.1, 0, 0.78] };

const G = 9.81, M = 2, FIO = 1, PINO = [-0.75, 0, 1.3], ALTURA = 1.1 / (M * G); // a barra cheia (19,62 J) mede 1,1 m

export default function (p) {
  const { COR } = p;
  p.piso(6, 24);
  const poste = p.caixote(0.05, 0.05, PINO[2] + 0.06, COR.risco); poste.position.set(PINO[0], 0.16, (PINO[2] + 0.06) / 2);
  const eixo = p.roda(0.03, 0.2, COR.claro); eixo.position.set(PINO[0], 0.06, PINO[2]);
  const bola = p.bola(0.1, COR.claro), fio = p.linha([], COR.claro, 2.5);
  const rastro = p.linha([], COR.apagado, 1.5, { tracejada: true });
  const barras = [['potencial', COR.turquesa], ['cinética', COR.laranja], ['calor', COR.azul]].map(([nome, cor], i) => {
    const x = 0.75 + i * 0.4, barra = p.caixote(0.24, 0.24, 1, cor);
    barra.position.x = x; p.rotulo(nome, [x, -0.2, i === 1 ? -0.23 : -0.09], cor);
    return { barra, valor: p.rotulo('', [x, 0, 0], cor), x };
  });
  const total = p.linha([], COR.claro, 2);

  const refazer = { aoMudar: () => p.recomecar() };
  const altura = p.faixa('Altura de onde solta', { min: 0.1, max: 1, passo: 0.05, valor: 1, unidade: 'm', ...refazer });
  const b = p.faixa('Atrito viscoso b', { min: 0, max: 1, passo: 0.1, valor: 0, unidade: 'N·s/m' });
  const lerV = p.leitura('Rapidez'), lerMax = p.leitura('Maior rapidez'), lerE = p.leitura('Soma das três');

  let x, maior; // ângulo, giro e calor acumulado
  p.inicio(() => { x = [-Math.acos(1 - altura.valor / FIO), 0, 0]; maior = 0; });
  p.fisica(0.002, (h) => {
    x = rk4(([a, w]) => [w, -(G / FIO) * Math.sin(a) - (b.valor / M) * w, b.valor * (FIO * w) ** 2], x, h);
    maior = Math.max(maior, Math.abs(x[1]) * FIO);
  });
  p.quadro(() => {
    const [a, w, calor] = x, v = Math.abs(w) * FIO, h = FIO * (1 - Math.cos(a));
    bola.position.set(PINO[0] + FIO * Math.sin(a), 0, PINO[2] - FIO * Math.cos(a));
    fio.pontos([PINO, bola.position]);
    const zi = PINO[2] - FIO + altura.valor;
    rastro.pontos([[PINO[0] - 1.05, 0, zi], [PINO[0] + 1.05, 0, zi]]);
    const energias = [M * G * h, (M * v * v) / 2, calor], soma = energias.reduce((s, e) => s + e);
    barras.forEach(({ barra, valor, x: cx }, i) => {
      const z = Math.max(energias[i] * ALTURA, 0.004);
      barra.scale.z = z; barra.position.z = z / 2;
      valor.texto(`${br(energias[i], 1)} J`); valor.position.set(cx, 0, z + 0.09);
    });
    const zt = soma * ALTURA;
    total.pontos([[0.55, 0, zt], [1.75, 0, zt]]);
    lerV(`${br(v, 2)} m/s`); lerMax(`${br(maior, 2)} m/s`); lerE(`${br(soma, 2)} J`);
  });
}
