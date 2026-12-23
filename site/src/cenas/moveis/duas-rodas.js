import { br } from '../palco.js';
import { baseDiferencial, seguir } from './_comum.js';

export const descricao = 'Um robô de duas rodas anda pelo piso. Você escolhe o giro de cada roda, e um poste marca o centro de giro da curva.';
export const dica = 'Deixe uma roda em zero e veja onde o poste vai parar. Depois ponha giros opostos: ele gira no lugar.';
export const opcoes = { proporcao: 1.1, camera: [-1.5, -1.5, 2], alvo: [0.1, 0.2, 0] };

const R = 0.1, D = 0.4;

export default function (p) {
  const { COR } = p;
  const piso = p.piso(6, 24), olhar = seguir(p, piso, 0.25);
  const { robo, rodas } = baseDiferencial(p, COR.turquesa);
  const rastro = p.linha([], COR.turquesa, 4), raio = p.linha([], COR.amarelo, 2, { tracejada: true });
  const poste = p.malha(new p.THREE.CylinderGeometry(0.02, 0.02, 0.25, 16), COR.amarelo); poste.rotation.x = Math.PI / 2;
  const nome = p.rotulo('centro de giro', [0, 0, 0], COR.amarelo);
  const setas = [-1, 1].map((lado) => ({ lado, seta: p.seta([0, 0, 0], [1, 0, 0], COR.laranja, 0.012) }));

  const dir = p.faixa('Roda direita', { min: -8, max: 8, passo: 0.5, valor: 7, unidade: 'rad/s' });
  const esq = p.faixa('Roda esquerda', { min: -8, max: 8, passo: 0.5, valor: 3, unidade: 'rad/s' });
  const lerV = p.leitura('Avanço v'), lerW = p.leitura('Guinada ω'), lerR = p.leitura('Raio da curva');

  let x, y, psi, trilha, n;
  p.inicio(() => { x = y = psi = n = 0; trilha = []; rodas.forEach((r) => { r.rotation.y = 0; }); });
  p.fisica(0.01, (h) => {
    const v = (R * (dir.valor + esq.valor)) / 2, w = (R * (dir.valor - esq.valor)) / D;
    // Avanço no rumo do meio do passo, o truque do capítulo 3.3.
    x += v * h * Math.cos(psi + (w * h) / 2); y += v * h * Math.sin(psi + (w * h) / 2); psi += w * h;
    rodas[0].rotation.y += dir.valor * h; rodas[1].rotation.y += esq.valor * h;
    if (n++ % 4 === 0) { trilha.push([x, y, 0.006]); if (trilha.length > 220) trilha.shift(); }
  });
  p.quadro((_, dt) => {
    const v = (R * (dir.valor + esq.valor)) / 2, w = (R * (dir.valor - esq.valor)) / D, curva = v / w, c = Math.cos(psi), s = Math.sin(psi);
    robo.position.set(x, y, 0); robo.rotation.z = psi;
    rastro.pontos(trilha);
    setas.forEach(({ lado, seta }, i) => { // lado −1 é a direita
      const vr = R * [dir, esq][i].valor, a = [x - s * 0.24 * lado, y + c * 0.24 * lado, 0.1];
      seta.mover(a, [a[0] + c * vr * 0.8, a[1] + s * vr * 0.8, 0.1]);
    });
    const perto = Math.abs(w) > 1e-9 && Math.abs(curva) < 2.5, px = x - s * curva, py = y + c * curva;
    poste.visible = nome.visible = perto;
    raio.pontos(perto ? [[x, y, 0.01], [px, py, 0.01]] : []);
    if (perto) { poste.position.set(px, py, 0.125); nome.position.set(px, py, 0.34); }
    // Em curva fechada a câmera fica parada no centro; em reta, acompanha.
    if (perto) olhar(px, py - 0.35, dt); else olhar(x, y, dt);
    lerV(`${br(v, 2)} m/s`); lerW(`${br(w, 2)} rad/s`); lerR(Math.abs(w) < 1e-9 ? 'reta' : `${br(curva, 2)} m`);
  });
}
