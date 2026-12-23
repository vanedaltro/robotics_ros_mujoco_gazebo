import { br, limitar } from '../palco.js';

export const descricao = 'Um robô de quatro rodas acelera. Um ponto no chão, o ZMP, mostra onde o piso empurra e sai do retângulo de apoio quando o robô tomba.';
export const dica = 'A seta é a força do chão, que aponta para o centro de massa. Acelere até o ponto encostar na borda, depois abaixe o centro de massa e tente de novo. Quando ele tomba, a inclinação é só um desenho.';
export const opcoes = { camera: [0.85, -1.55, 1], alvo: [0, 0, 0.36] };
export const estatica = true;

const G = 9.81, BASE = 0.2, LADO = 0.18;
export const zmp = (a, h) => (-h * a) / G;

export default function (p) {
  const { THREE, COR } = p;
  p.piso(4, 40);
  p.linha([[-BASE, -LADO, 0.004], [BASE, -LADO, 0.004], [BASE, LADO, 0.004], [-BASE, LADO, 0.004], [-BASE, -LADO, 0.004]], COR.turquesa, 4);
  const robo = p.adicionar(new THREE.Group()), peca = (o, x, y, z) => { o.position.set(x, y, z); robo.add(o); return o; };
  for (const x of [-BASE, BASE]) for (const y of [-LADO, LADO]) peca(p.roda(0.05, 0.03, COR.apagado), x, y, 0.05);
  peca(p.caixote(0.46, 0.3, 0.04, COR.claro), 0, 0, 0.09);
  const coluna = peca(p.caixote(0.04, 0.04, 1, COR.apagado), 0, 0, 0), massa = peca(p.bola(0.075, COR.claro), 0, 0, 0.6);
  const ponto = p.malha(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 32), COR.turquesa); ponto.rotation.x = Math.PI / 2;
  ponto.material.depthTest = false; ponto.renderOrder = 5; // aparece através do chassi
  const nome = p.rotulo('ZMP', [0, 0, 0]), forca = p.seta([0, 0, 0], [0, 0, 1], COR.turquesa, 0.013), pedido = p.seta([0, 0, 0], [1, 0, 0], COR.laranja, 0.013), nomeA = p.rotulo('aceleração', [0, 0, 0], COR.laranja);
  const a = p.faixa('Aceleração', { min: -6, max: 6, passo: 0.1, valor: 2, unidade: 'm/s²', aoMudar: atualizar });
  const h = p.faixa('Altura do centro', { min: 0.3, max: 0.9, passo: 0.05, valor: 0.6, unidade: 'm', aoMudar: atualizar });
  const lerZmp = p.leitura('ZMP'), margem = p.leitura('Margem'), limite = p.leitura('Tomba a partir de');

  function atualizar() {
    const x = zmp(a.valor, h.valor), sobra = BASE - Math.abs(x), tomba = sobra < 0, cor = tomba ? COR.vermelho : COR.turquesa, borda = BASE * Math.sign(x);
    coluna.scale.z = h.valor - 0.1; coluna.position.z = 0.1 + (h.valor - 0.1) / 2; massa.position.z = h.valor;
    const giro = tomba ? Math.sign(x) * Math.min(0.22, 0.06 - sobra) : 0;
    robo.rotation.y = giro; robo.position.set(borda * (1 - Math.cos(giro)), 0, borda * Math.sin(giro)); // gira em torno da borda
    ponto.position.set(x, 0, 0.008); ponto.material.color.set(cor); nome.position.set(x, -0.3, 0); nome.texto(tomba ? 'fora do apoio' : 'ZMP');
    // A força do chão só pode sair de dentro do apoio.
    const pe = limitar(x, -BASE, BASE), k = 0.045;
    forca.mover([pe, 0, 0.01], [pe + k * a.valor, 0, 0.01 + k * G]); forca.children.forEach((o) => o.material.color.set(cor));
    const topo = h.valor + 0.14; pedido.mover([0, 0, topo], [0.08 * a.valor, 0, topo]);
    nomeA.position.set(0.04 * a.valor, 0, topo + 0.07); nomeA.visible = Math.abs(a.valor) > 0.05;
    lerZmp(`${br(x, 3)} m`); margem(`${br(sobra, 3)} m`); limite(`${br((BASE * G) / h.valor, 2)} m/s²`);
    p.desenhar();
  }
  atualizar();
}
