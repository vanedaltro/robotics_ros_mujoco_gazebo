import { br } from '../palco.js';
import { etiqueta } from './_comum.js';

export const descricao = 'Três faixas de tempo: as tarefas alta, média e baixa. A baixa segura a chave do I2C, a alta espera por ela em vermelho, e a média ocupa o processador no meio.';
export const dica = 'Aumente o trabalho da média: a espera da alta cresce junto, e as duas nem usam a mesma coisa. Agora ligue a herança.';
export const opcoes = { plano: true, altura: 4.4, alvo: [0, 0, 0], proporcao: 1.75 };
export const estatica = true;

const FIM = 22, H = 0.25, X = (t) => -2.55 + (6 * t) / FIM, Z = { alta: 1.15, media: 0.2, baixa: -0.75 };

/** Um núcleo só. A baixa segura a chave por 4 ms desde t = 0; a alta acorda em 2 ms e precisa da chave por 1 ms; a média acorda em 3 ms. */
function simular(media, heranca) {
  const falta = { alta: 1, media, baixa: 4 }, trechos = [];
  let espera = 0;
  for (let t = 0; t < FIM; t += H) {
    const presa = t >= 2 && falta.alta > 0 && falta.baixa > 0;
    let quem = t >= 2 && falta.alta > 0 && !presa ? 'alta' : t >= 3 && falta.media > 0 && !(presa && heranca) ? 'media' : falta.baixa > 0 ? 'baixa' : null;
    if (presa) espera += H;
    if (quem) falta[quem] -= H;
    trechos.push([quem, presa]);
  }
  return { trechos, espera };
}

export default function (p) {
  const { COR, THREE } = p, cor = { alta: COR.turquesa, media: COR.azul, baixa: COR.laranja };
  for (const [q, nome] of [['alta', 'alta'], ['media', 'média'], ['baixa', 'baixa']]) { p.linha([[X(0), 0, Z[q] - 0.3], [X(FIM), 0, Z[q] - 0.3]], COR.risco, 2); etiqueta(p, nome, [X(0) - 1.05, 0, Z[q]], cor[q]); }
  for (let t = 0; t <= 20; t += 5) { p.linha([[X(t), 0.4, -1.05], [X(t), 0.4, 1.55]], COR.risco, 1); p.rotulo(`${t} ms`, [X(t), 0, -1.35], COR.apagado); }
  const N = FIM / H, fazer = (c, alto) => { const m = p.adicionar(new THREE.InstancedMesh(new THREE.PlaneGeometry((6 / N) * 1.03, alto), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }), N)); m.frustumCulled = false; return m; };
  const malhas = { alta: fazer(cor.alta, 0.5), media: fazer(cor.media, 0.5), baixa: fazer(cor.baixa, 0.5), espera: fazer(COR.vermelho, 0.12) };
  const M = new THREE.Matrix4(), giro = new THREE.Matrix4().makeRotationX(Math.PI / 2), nota = p.rotulo('', [0, 0, 1.62], COR.vermelho);
  let heranca = false;
  const media = p.faixa('Trabalho da média', { min: 1, max: 14, passo: 1, valor: 10, unidade: 'ms', aoMudar: mostrar });
  const bh = p.botao('Ligar a herança', () => { heranca = !heranca; mostrar(); }, { destaque: true });
  const le = p.leitura('A alta esperou'), lc = p.leitura('A baixa roda com prioridade');

  function mostrar() {
    const { trechos, espera } = simular(media.valor, heranca), n = { alta: 0, media: 0, baixa: 0, espera: 0 };
    const por = (q, i, z) => { M.copy(giro).setPosition(X((i + 0.5) * H), 0, z); malhas[q].setMatrixAt(n[q]++, M); };
    trechos.forEach(([quem, presa], i) => { if (quem) por(quem, i, Z[quem]); if (presa) por('espera', i, Z.alta); });
    for (const q in malhas) { malhas[q].count = n[q]; malhas[q].instanceMatrix.needsUpdate = true; }
    nota.texto('esperando a chave'); nota.position.x = Math.max(X(3.4), X(2 + espera / 2));
    bh.textContent = heranca ? 'Desligar a herança' : 'Ligar a herança'; le(`${br(espera, 0)} ms`); lc(heranca ? 'da alta, com a chave' : 'dela mesma'); p.desenhar();
  }
  mostrar();
}
