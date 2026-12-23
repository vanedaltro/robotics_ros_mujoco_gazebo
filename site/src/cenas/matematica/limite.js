import { br } from '../palco.js';

export const descricao = 'Uma reta com um buraco no ponto x igual a 2. Dois pontos se aproximam do buraco pelos dois lados, e a altura deles chega perto de 4.';
export const dica = 'f(x) = (x² − 4)/(x − 2). Em x = 2 a conta é 0/0, mas os dois lados concordam: a altura vai para 4.';
export const opcoes = { plano: true, altura: 6.6, alvo: [2, 0, 2.7] };
export const estatica = true;

const f = (x) => x + 2; // igual a (x² − 4)/(x − 2) em todo ponto menos x = 2

export default function (p) {
  const { COR } = p;
  p.linha([[-2, 0, 0], [6.5, 0, 0]], COR.apagado, 1.5);
  p.linha([[0, 0, -0.5], [0, 0, 6]], COR.apagado, 1.5);
  p.linha([[-2, 0, f(-2)], [4, 0, f(4)]], COR.claro, 3);
  const buraco = p.adicionar(new p.THREE.Mesh(new p.THREE.RingGeometry(0.07, 0.12, 32), new p.THREE.MeshBasicMaterial({ color: COR.claro })));
  buraco.position.set(2, -1.5, 4); buraco.rotation.x = Math.PI / 2;
  const miolo = p.adicionar(new p.THREE.Mesh(new p.THREE.CircleGeometry(0.07, 32), new p.THREE.MeshBasicMaterial({ color: COR.fundo })));
  miolo.position.set(2, -1.4, 4); miolo.rotation.x = Math.PI / 2;
  p.rotulo('2', [2, 0, -0.3]); p.rotulo('4', [-0.25, 0, 4]);

  const lados = [[-1, COR.turquesa], [1, COR.laranja]].map(([sinal, cor]) => ({
    sinal, ponto: p.bola(0.11, cor), guia: p.linha([], cor, 1.5, { tracejada: true }), nome: p.rotulo('', [0, 0, 0], cor),
  }));
  const h = p.faixa('Distância até 2 (h)', { min: 0.01, max: 1.8, passo: 0.01, valor: 1.4, aoMudar: atualizar });
  const esquerda = p.leitura('f(2 − h)'), direita = p.leitura('f(2 + h)');

  function atualizar() {
    for (const { sinal, ponto, guia, nome } of lados) {
      const x = 2 + sinal * h.valor, y = f(x);
      ponto.position.set(x, -1, y);
      guia.pontos([[x, 0, 0], [x, 0, y], [0, 0, y]]);
      nome.texto(br(y, 2)); nome.position.set(x + (sinal < 0 ? -0.15 : 0.45), 0, y + (sinal < 0 ? 0.4 : -0.3));
    }
    esquerda(br(f(2 - h.valor), 2)); direita(br(f(2 + h.valor), 2));
    p.desenhar();
  }
  atualizar();
}
