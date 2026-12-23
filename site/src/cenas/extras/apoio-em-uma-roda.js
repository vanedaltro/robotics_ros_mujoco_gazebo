import { br } from '../palco.js';

export const descricao = 'Um robô de duas pernas com rodas, visto por trás. Você desloca o centro de massa e tenta levantar a roda direita sem que ele tombe.';
export const dica = 'Levante a roda com o corpo no meio e conte o tempo. Depois leve o corpo até 0,25 m, em cima da roda esquerda, e tente de novo. A queda passa dez vezes mais devagar.';
export const opcoes = { camera: [-1.65, -0.5, 0.75], alvo: [0, 0, 0.3] };

const M = 10, G = 9.81, B = 0.25, H = 0.5, INERCIA = 0.3, LIMITE = 0.45;
export const normais = (y) => [M * G * (0.5 + y / (2 * B)), M * G * (0.5 - y / (2 * B))];
/** Bloco rígido girando sobre a roda que ficou. Mesma integração do capítulo P4. */
export function tombar([ang, taxa], y, h) {
  const braco = (B - y) * Math.cos(ang) + H * Math.sin(ang), novo = taxa + (h * M * G * braco) / (INERCIA + M * ((B - y) ** 2 + H * H));
  return [ang + h * novo, novo];
}

export default function (p) {
  const { THREE, COR } = p, R = 0.1;
  p.piso(4, 40);
  // O grupo gira em torno do contato da roda esquerda, em y = +B.
  const robo = p.adicionar(new THREE.Group()); robo.position.y = B;
  const peca = (o, y, z) => { o.position.set(0, y - B, z); robo.add(o); return o; };
  const rodas = [B, -B].map((y) => peca(p.roda(R, 0.05, COR.apagado), y, R)), pernas = [B, -B].map((y) => peca(p.caixote(0.04, 0.04, 1, COR.apagado), y, 0.3));
  peca(p.caixote(0.1, 0.62, 0.05, COR.claro), 0, 0.45);
  const massa = peca(p.bola(0.085, COR.turquesa), 0, H + 0.05), prumo = p.linha([], COR.turquesa, 2, { tracejada: true });
  const setas = [COR.claro, COR.laranja].map((c) => p.seta([0, 0, 0], [0, 0, 1], c, 0.014)), nomes = [COR.claro, COR.laranja].map((c) => p.rotulo('', [0, 0, 0], c));
  const lado = p.faixa('Corpo à esquerda', { min: 0, max: 0.25, passo: 0.01, valor: 0, unidade: 'm', aoMudar: () => { solta = false; zerar(); } });
  const chave = p.botao('Levantar a roda direita', () => { solta = !solta; zerar(); }, { destaque: true });
  const carga = p.leitura('Roda direita'), inclina = p.leitura('Inclinação'), tempo = p.leitura('Tempo sem a roda');
  let solta = false, x = [0, 0], t = 0, altura = 0;
  function zerar() { x = [0, 0]; t = 0; altura = 0; chave.textContent = solta ? 'Pousar a roda' : 'Levantar a roda direita'; }

  p.inicio(() => { solta = false; zerar(); });
  p.fisica(0.01, () => { if (solta && x[0] < LIMITE) { x = tombar(x, lado.valor, 0.001); t += 0.001; altura = Math.min(0.25, altura + 0.004); } });
  p.quadro(() => {
    const y = lado.valor, [e, d] = solta ? [M * G, 0] : normais(y), k = 0.0035, caiu = x[0] >= LIMITE;
    robo.rotation.x = x[0]; massa.position.y = y - B; massa.material.color.set(caiu ? COR.vermelho : COR.turquesa);
    [0, altura].forEach((s, i) => { rodas[i].position.z = R + s; pernas[i].scale.z = 0.45 - R - s; pernas[i].position.z = (0.45 + R + s) / 2; });
    const c = robo.localToWorld(massa.position.clone()); prumo.pontos([[0, c.y, c.z], [0, c.y, 0.005]]);
    [[B, e], [-B, d]].forEach(([yy, n], i) => {
      setas[i].mover([-0.16, yy, 0], [-0.16, yy, k * n]); nomes[i].position.set(-0.16, yy + (i ? -0.17 : 0.17), Math.max(0.05, k * n * 0.6)); nomes[i].texto(`${br(n, 1)} N`);
    });
    carga(`${br(d, 2)} N`); inclina(`${br((x[0] * 180) / Math.PI, 1)}°${caiu ? ' (caiu)' : ''}`); tempo(`${br(1000 * t, 0)} ms`);
  });
}
