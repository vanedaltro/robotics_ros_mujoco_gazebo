import { br } from '../palco.js';
import { FISICA } from '../r180/modelo.js';
import { discreto, lqr } from '../r180/_lqr.js';
import { sorteador, rad } from '../estimacao/_comum.js';

export const descricao = 'Cem robôs parecidos com o R180, cada um com massa, motor e atraso sorteados, tentam ficar em pé com o mesmo controle. Os que caem ficam vermelhos.';
export const dica = 'Na faixa 0 todos são o robô do projeto; 1 é a faixa em que se acredita; 2 é o dobro. Na tela há 100 robôs; as contas usam 500, sempre os mesmos para os dois ajustes.';
export const opcoes = { camera: [1.3, -2.25, 1.75], alvo: [0, 0.05, 0] };

const { M, m, r, l, I, g } = FISICA, DT = 0.004, LIMITE = 0.025, PASSOS = 1250, N = 500, VISTOS = 100;
const planta = discreto(DT, 0);
export const AJUSTES = { 'só o robô do projeto': lqr([0.005, 0.2, rad(3), 1], 0.4, planta), 'robôs sorteados': lqr([0.01, 0.2, rad(3), 1], 0.4, planta) };

export function mundos(faixa, semente, n = N) {
  const s = sorteador(semente), u = s.uniforme;
  return Array.from({ length: n }, () => ({
    massa: m * (1 + faixa * u(-0.2, 0.2)), altura: l + faixa * u(-0.008, 0.008), vies: rad(faixa * u(-1.5, 1.5)), motor: 1 - faixa * u(0, 0.25),
    atraso: Math.round(faixa * u(0, 3)), atrito: faixa * u(0, 2e-4), inclina: rad(u(-6, 6)), empurra: u(-0.25, 0.25),
  }));
}
/** Ensaio de 5 s com um empurrão aos 1,6 s. Guarda a história [x, φ] se pedirem. */
export function ensaiar(K, w, guardar) {
  let x = 0, v = 0, phi = w.inclina, om = 0, soma = 0, caiu = false; const fila = new Array(w.atraso).fill(0), h = [];
  const a11 = w.massa + 1.5 * M, a22 = I + w.massa * w.altura ** 2;
  for (let k = 0; k < PASSOS; k++) {
    if (!caiu) {
      fila.push(Math.max(-LIMITE, Math.min(LIMITE, -(K[0] * x + K[1] * v + K[2] * (phi + w.vies) + K[3] * om))));
      const U = 2 * (w.motor * fila.shift() - w.atrito * (v / r - om)), a12 = w.massa * w.altura * Math.cos(phi);
      const f1 = U / r + w.massa * w.altura * Math.sin(phi) * om * om, f2 = w.massa * g * w.altura * Math.sin(phi) - U, det = a11 * a22 - a12 * a12;
      v += (DT * (a22 * f1 - a12 * f2)) / det + (k === 400 ? w.empurra : 0); om += (DT * (a11 * f2 - a12 * f1)) / det;
      x += v * DT; phi += om * DT; caiu = Math.abs(phi) >= rad(35);
    }
    soma += Math.min(Math.abs(x), 0.3);
    if (guardar) h.push([x, phi]);
  }
  return { caiu, erro: soma / PASSOS, h };
}

export default function (p) {
  const { COR, THREE } = p;
  p.piso(6, 40);
  const pecas = (geo, cor, n) => { const o = p.adicionar(new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: cor, roughness: 0.6 }), n)); o.frustumCulled = false; return o; };
  // Corpo com a origem no eixo das rodas, para girar em torno dele.
  const corpo = pecas(new THREE.BoxGeometry(0.05, 0.08, 0.13).translate(0, 0, 0.075), 0xffffff, VISTOS), rodas = pecas(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 24), 0x39464d, 2 * VISTOS);
  const casa = (i) => [(i % 10) * 0.2 - 0.9, Math.floor(i / 10) * 0.2 - 0.9], mat = new THREE.Matrix4(), cor = new THREE.Color();
  corpo.setColorAt(0, cor);

  let nome = 'só o robô do projeto', provas;
  const faixa = p.faixa('Faixa do sorteio', { min: 0, max: 2, passo: 0.1, valor: 1, unidade: '×', aoMudar: calcular });
  const troca = p.botao('', () => { nome = Object.keys(AJUSTES).find((n) => n !== nome); calcular(); }, { destaque: true });
  const lq = p.leitura('Quedas em 500 robôs'), le = p.leitura('Erro de quem ficou em pé');
  function calcular() {
    // A mesma semente para os dois ajustes: a comparação é com os mesmos robôs.
    provas = mundos(faixa.valor, 12345).map((w, i) => ensaiar(AJUSTES[nome], w, i < VISTOS));
    const emPe = provas.filter((q) => !q.caiu);
    troca.textContent = `Ajustado com: ${nome}`;
    lq(`${br((100 * (N - emPe.length)) / N, 1)}%`); le(`${br((1000 * emPe.reduce((s, q) => s + q.erro, 0)) / Math.max(1, emPe.length), 1)} mm`);
    p.recomecar();
  }
  p.inicio(() => {});
  calcular();
  p.quadro((t) => {
    const k = Math.min(PASSOS - 1, Math.max(0, Math.floor((t % 6.5) / DT)));
    for (let i = 0; i < VISTOS; i++) {
      const [x, phi] = provas[i].h[k], [cx, cy] = casa(i), caiu = Math.abs(phi) >= rad(35), X = cx + Math.max(-0.12, Math.min(0.12, x));
      mat.makeRotationY(caiu ? Math.sign(phi) * 1.35 : phi).setPosition(X, cy, 0.03); corpo.setMatrixAt(i, mat);
      corpo.setColorAt(i, cor.setHex(caiu ? COR.vermelho : COR.turquesa));
      [-1, 1].forEach((l2, j) => rodas.setMatrixAt(2 * i + j, mat.makeTranslation(X, cy + l2 * 0.05, 0.03)));
    }
    corpo.instanceMatrix.needsUpdate = corpo.instanceColor.needsUpdate = rodas.instanceMatrix.needsUpdate = true;
  });
}
