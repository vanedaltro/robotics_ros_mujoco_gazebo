import { br } from '../palco.js';

export const descricao = 'Um pneu visto de cima, com um círculo no chão que marca a maior força possível. As setas mostram a freada, a força lateral e a soma das duas.';
export const dica = 'O raio do círculo é μN = 4 kN. Freie com 3 kN e ainda sobram 2,65 kN para o lado. Freie com 4 e o volante vira enfeite.';
export const opcoes = { proporcao: 1.45, camera: [-2.4, -5.2, 6], alvo: [0, 0.1, 0] };
export const estatica = true;

const LIMITE = 4, ESCALA = 0.6; // kN, metros de desenho por kN

export default function (p) {
  const { THREE, COR } = p, raio = LIMITE * ESCALA, z = 0.06;
  p.piso(12, 12);
  const disco = p.adicionar(new THREE.Mesh(new THREE.CircleGeometry(raio, 72), new THREE.MeshBasicMaterial({ color: COR.turquesa, transparent: true, opacity: 0.14, depthWrite: false })));
  disco.position.z = 0.02;
  const borda = p.linha(Array.from({ length: 73 }, (_, i) => [raio * Math.cos((i * Math.PI) / 36), raio * Math.sin((i * Math.PI) / 36), 0.03]), COR.turquesa, 3.5);
  p.rotulo('μN = 4 kN', [raio * 0.75, -raio * 0.85, 0], COR.turquesa);
  // O pneu fica transparente para não esconder as forças no contato.
  const pneu = p.malha(new THREE.TorusGeometry(0.62, 0.22, 18, 48), COR.claro, { transparent: true, opacity: 0.35, depthWrite: false });
  pneu.rotation.x = Math.PI / 2; pneu.position.z = 0.86;
  p.seta([raio + 0.2, 0, z], [raio + 1.2, 0, z], COR.claro, 0.045); p.rotulo('sentido do carro', [raio + 0.5, -0.45, 0]);

  const freio = p.seta([0, 0, 0], [1, 0, 0], COR.azul, 0.05), lado = p.seta([0, 0, 0], [1, 0, 0], COR.azul, 0.05);
  const pedido = p.linha([], COR.laranja, 3, { tracejada: true }), alvo = p.bola(0.1, COR.laranja), total = p.seta([0, 0, 0], [1, 0, 0], COR.turquesa, 0.07);
  const nomeF = p.rotulo('freada', [0, 0, 0], COR.azul), nomeL = p.rotulo('lado', [0, 0, 0], COR.azul), nomeP = p.rotulo('pedido', [0, 0, 0], COR.laranja);

  const fx = p.faixa('Freada pedida', { min: 0, max: 5, passo: 0.1, valor: 3, unidade: 'kN', aoMudar: atualizar });
  const fy = p.faixa('Força lateral pedida', { min: 0, max: 5, passo: 0.1, valor: 2, unidade: 'kN', aoMudar: atualizar });
  const lerT = p.leitura('Pedido total'), lerS = p.leitura('Sobra para o lado'), lerC = p.leitura('O pneu');

  function atualizar() {
    const F = fx.valor, L = fy.valor, junto = Math.hypot(F, L), cabe = junto <= LIMITE + 1e-9, k = cabe ? 1 : LIMITE / junto;
    const x = -F * ESCALA, y = L * ESCALA;
    freio.mover([0, 0, z], [x, 0, z]); lado.mover([0, 0, z], [0, y, z]);
    total.mover([0, 0, z + 0.05], [x * k, y * k, z + 0.05]);
    pedido.pontos([[x, 0, z], [x, y, z], [0, y, z]]); alvo.position.set(x, y, z + 0.05);
    nomeF.position.set(x / 2, -0.35, 0); nomeF.visible = F > 0.6; nomeL.position.set(0.4, y / 2, 0); nomeL.visible = L > 0.6;
    nomeP.position.set(x - 0.3, y + 0.25, 0);
    for (const o of total.children) o.material.color.set(cabe ? COR.turquesa : COR.vermelho);
    borda.material.color.set(cabe ? COR.turquesa : COR.vermelho);
    lerT(`${br(junto, 2)} kN`); lerS(`${br(Math.sqrt(Math.max(0, LIMITE ** 2 - F ** 2)), 2)} kN`); lerC(cabe ? 'segura' : 'escorrega');
    p.desenhar();
  }
  atualizar();
}
