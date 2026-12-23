import { br } from '../palco.js';
import { seguir } from './_comum.js';

export const descricao = 'Um robô com quatro rodas Mecanum visto de cima. Cada roda tem uma seta diagonal de força, e a seta do meio é a soma das quatro.';
export const dica = 'Cada roda só empurra na diagonal do rolete que toca o chão. Peça só avanço, só lado ou só giro e veja que partes se cancelam.';
export const opcoes = { proporcao: 1.35, camera: [-0.68, -0.08, 1.02], alvo: [0.02, 0, 0] };

const A = 0.16, C = 0.15, R = 0.05, D = A + C, ROLETES = 9;
// posição, direção do rolete no chão (n = [1, lado]) e linha da matriz do capítulo
const RODAS = [['DE', A, C, -1, [1, -1, -D]], ['DD', A, -C, 1, [1, 1, D]], ['TE', -A, C, 1, [1, 1, -D]], ['TD', -A, -C, -1, [1, -1, D]]];

export default function (p) {
  const { THREE, COR } = p;
  const piso = p.piso(3, 30), olhar = seguir(p, piso, 0.1);
  const robo = p.adicionar(new THREE.Group());
  const chassi = p.caixote(0.36, 0.2, 0.05, COR.risco); chassi.position.z = 0.055;
  const frente = p.malha(new THREE.ConeGeometry(0.025, 0.05, 20), COR.claro); frente.rotation.z = -Math.PI / 2; frente.position.set(0.15, 0, 0.09);
  robo.add(chassi, frente);
  const rolete = new THREE.CapsuleGeometry(0.011, 0.034, 6, 12);
  const rodas = RODAS.map(([nome, x, y, lado, linha]) => {
    const roda = p.roda(R * 0.62, 0.035, COR.apagado); roda.position.set(x, y, R);
    for (let i = 0; i < ROLETES; i++) {
      const volta = new THREE.Group(), r = p.malha(rolete, COR.claro);
      // O rolete de baixo aponta para n; os outros são o mesmo, girado em torno do eixo da roda.
      r.position.z = -(R - 0.011); r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, lado, 0).normalize());
      volta.rotation.y = (i / ROLETES) * 2 * Math.PI; volta.add(r); roda.add(volta);
    }
    const seta = p.seta([0, 0, 0], [1, 0, 0], COR.laranja, 0.007), texto = p.rotulo('', [x, y + Math.sign(y) * 0.14, 0.05]);
    robo.add(roda, seta, texto);
    return { nome, x, y, lado, linha, roda, seta, texto };
  });
  const soma = p.seta([0, 0, 0], [1, 0, 0], COR.turquesa, 0.01); robo.add(soma);
  const rastro = p.linha([], COR.turquesa, 3);

  const vx = p.faixa('Para a frente', { min: -0.3, max: 0.3, passo: 0.05, valor: 0, unidade: 'm/s' });
  const vy = p.faixa('Para a esquerda', { min: -0.3, max: 0.3, passo: 0.05, valor: 0.2, unidade: 'm/s' });
  const w = p.faixa('Giro', { min: -1, max: 1, passo: 0.1, valor: 0, unidade: 'rad/s' });
  const ler = p.leitura('Roda mais exigida');

  let x, y, psi, trilha, n;
  const giros = () => RODAS.map(([, , , , l]) => (l[0] * vx.valor + l[1] * vy.valor + l[2] * w.valor) / R);
  p.inicio(() => { x = y = psi = n = 0; trilha = []; rodas.forEach(({ roda }) => { roda.rotation.y = 0; }); });
  p.fisica(0.01, (h) => {
    const g = giros(), meio = psi + (w.valor * h) / 2;
    x += h * (vx.valor * Math.cos(meio) - vy.valor * Math.sin(meio)); y += h * (vx.valor * Math.sin(meio) + vy.valor * Math.cos(meio)); psi += h * w.valor;
    rodas.forEach(({ roda }, i) => { roda.rotation.y += g[i] * h; });
    if (n++ % 5 === 0) { trilha.push([x, y, 0.003]); if (trilha.length > 200) trilha.shift(); }
  });
  p.quadro((_, dt) => {
    const g = giros(), k = 0.022; // metros de seta por rad/s
    robo.position.set(x, y, 0); robo.rotation.z = psi; rastro.pontos(trilha);
    let sx = 0, sy = 0;
    rodas.forEach(({ nome, x: px, y: py, lado, seta, texto }, i) => {
      const f = g[i] * k;
      seta.mover([px, py, 0.115], [px + f, py + f * lado, 0.115]); sx += f; sy += f * lado;
      texto.texto(`${nome} ${br(g[i], 1)}`);
    });
    soma.mover([0, 0, 0.125], [sx / 2, sy / 2, 0.125]);
    olhar(x, y, dt);
    ler(`${br(Math.max(...g.map(Math.abs)), 1)} rad/s`);
  });
}
