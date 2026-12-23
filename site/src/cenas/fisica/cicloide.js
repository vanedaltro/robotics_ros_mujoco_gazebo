import { br } from '../palco.js';

export const descricao = 'Uma roda de 10 cm de raio rola e um ponto pintado na borda deixa um rastro. Setas mostram a velocidade no chão, no topo e nos lados.';
export const dica = 'Câmera lenta, cinco vezes. Com o centro a 1 m/s, o ponto de contato fica parado e o rastro faz bicos. Mude a rapidez do centro e a roda passa a escorregar.';
export const opcoes = { camera: [0, -1.08, 0.26], alvo: [-0.04, 0, 0.11] };

const R = 0.1, W = 10, LENTO = 5, ESCALA = 0.1; // m, rad/s, vezes, m de seta por m/s

export default function (p) {
  const { COR } = p;
  const piso = p.piso(3, 60);
  const roda = p.roda(R, 0.03, COR.risco);
  for (let i = 0; i < 3; i++) { const raio = p.caixote(2 * R * 0.94, 0.034, 0.008, COR.apagado); raio.rotation.y = (i * Math.PI) / 3; roda.add(raio); }
  const marca = p.bola(0.011, COR.laranja), rastro = p.linha([], COR.laranja, 4);
  const pontos = [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([dx, dz]) => ({ dx, dz, seta: p.seta([0, 0, 0], [1, 0, 0], COR.turquesa, 0.005) }));
  const topo = p.rotulo('', [0, 0, 0], COR.turquesa), chao = p.rotulo('');

  const v = p.faixa('Rapidez do centro', { min: 0, max: 2, passo: 0.1, valor: 1, unidade: 'm/s' });
  const lerT = p.leitura('Topo'), lerC = p.leitura('Ponto de contato'), lerA = p.leitura('Avanço por volta');

  let x, giro, trilha, camera = 0;
  p.inicio(() => { x = giro = 0; trilha = []; });
  p.fisica(0.01, (h) => {
    x += (v.valor * h) / LENTO; giro += (W * h) / LENTO;
    // A marca começa encostada no chão e gira no sentido horário.
    trilha.push([x - R * Math.sin(giro), -0.03, R - R * Math.cos(giro)]);
    if (trilha.length > 900) trilha.shift();
  });
  p.quadro(() => {
    roda.position.set(x, 0, R); roda.rotation.y = giro;
    marca.position.set(x - R * Math.sin(giro), -0.03, R - R * Math.cos(giro));
    rastro.pontos(trilha);
    for (const { dx, dz, seta } of pontos) {
      const a = [x + R * dx, -0.025, R + R * dz], vx = v.valor + W * R * dz, vz = -W * R * dx;
      seta.mover(a, [a[0] + vx * ESCALA, a[1], a[2] + vz * ESCALA]);
    }
    const contato = v.valor - W * R, parado = Math.abs(contato) < 1e-9;
    topo.texto(`${br(v.valor + W * R, 1)} m/s`); topo.position.set(x + 0.02, 0, 2 * R + 0.035);
    chao.texto(parado ? 'parado' : contato > 0 ? 'arrasta' : 'patina'); chao.position.set(x, -0.1, -0.02);
    chao.element.style.color = parado ? '' : '#ef5b5b';
    const d = Math.max(0, x - 0.1) - camera;
    camera += d; p.camera.position.x += d; p.orbita.target.x += d; piso.position.x = Math.round(camera / 0.05) * 0.05;
    lerT(`${br(v.valor + W * R, 2)} m/s`); lerC(`${br(contato, 2)} m/s`); lerA(`${br((v.valor * 2 * Math.PI) / W, 3)} m`);
  });
}
