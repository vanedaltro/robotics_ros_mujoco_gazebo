import { limitar } from '../palco.js';

export const descricao = 'Uma balança de dois pratos. No esquerdo há um peso de 1 e duas caixas t; no direito, sete pesos de 1. Você tira pesos ou divide os dois lados.';
export const dica = 'Mexa só de um lado e a igualdade quebra. Faça o mesmo nos dois e ela volta. Dá para deixar uma caixa t sozinha?';
export const opcoes = { camera: [0, -8.4, 3], alvo: [0, 0, 1.25] };

const T = 3; // o valor que a balança conhece e a gente quer descobrir
const BRACO = 2.1, ALTURA = 2.6, FIO = 1.5;

export default function (p) {
  const { THREE, COR } = p;
  p.piso(12, 24);
  p.caixote(1.6, 0.9, 0.12, COR.risco).position.z = 0.06;
  const poste = p.roda(0.07, ALTURA, COR.risco); poste.rotation.x = Math.PI / 2; poste.position.z = ALTURA / 2;
  const trave = p.caixote(2 * BRACO, 0.12, 0.1, COR.claro); trave.position.z = ALTURA;

  const peso = () => p.caixote(0.3, 0.3, 0.3, COR.turquesa);
  const caixa = () => { const c = p.caixote(0.55, 0.55, 0.55, COR.laranja); c.add(p.rotulo('t', [0, -0.3, 0])); return c; };
  const prato = (lado, unidades, caixas) => {
    const grupo = p.adicionar(new THREE.Group());
    const chapa = p.roda(0.95, 0.06, COR.apagado); chapa.rotation.x = Math.PI / 2;
    const fios = [-0.9, 0.9].map((x) => p.linha([[0, 0, FIO], [x, 0, 0]], COR.apagado, 2));
    const pesos = Array.from({ length: unidades }, (_, i) => {
      const m = peso();
      // Com caixas no prato, o peso vai para a ponta; sozinhos, os pesos formam uma pilha.
      m.position.set(caixas ? -0.68 : -0.54 + 0.36 * (i % 4), 0, 0.19 + 0.33 * Math.floor(i / 4));
      return m;
    });
    const ts = Array.from({ length: caixas }, (_, i) => { const c = caixa(); c.position.set(-0.15 + 0.64 * i, 0, 0.31); return c; });
    grupo.add(chapa, ...fios, ...pesos, ...ts);
    return { lado, grupo, pesos, ts };
  };
  const esquerdo = prato(-1, 1, 2), direito = prato(1, 7, 0);

  let e, d, n, angulo, giro;
  const tirarE = p.botao('Tirar 1 da esquerda', () => { e -= 1; mostrar(); });
  const tirarD = p.botao('Tirar 1 da direita', () => { d -= 1; mostrar(); });
  const dividir = p.botao('Dividir os dois por 2', () => { e /= 2; d /= 2; n /= 2; mostrar(); }, { destaque: true });
  const afirmacao = p.leitura('O que a balança diz'), estado = p.leitura('Situação');
  const permitir = (botao, pode) => { botao.disabled = !pode; botao.style.opacity = pode ? 1 : 0.4; };

  function mostrar() {
    esquerdo.pesos.forEach((m, i) => { m.visible = i < e; });
    esquerdo.ts.forEach((m, i) => { m.visible = i < n; m.children[0].visible = i < n; });
    direito.pesos.forEach((m, i) => { m.visible = i < d; });
    const falta = e + n * T - d, letra = n === 1 ? 't' : `${n}t`;
    afirmacao(`${e ? `${e} + ` : ''}${letra} ${falta === 0 ? '=' : falta > 0 ? '>' : '<'} ${d}`);
    estado(falta !== 0 ? 'Pendeu: os lados não são iguais' : n === 1 && e === 0 ? 'Resolvido: t = 3 s' : 'Equilibrada');
    permitir(tirarE, e > 0); permitir(tirarD, d > 0);
    permitir(dividir, n === 2 && e % 2 === 0 && d % 2 === 0);
  }
  const alvo = () => limitar((d - e - n * T) * 0.07, -0.24, 0.24);

  p.inicio(() => { e = 1; n = 2; d = 7; angulo = giro = 0; mostrar(); });
  p.fisica(0.005, (h) => { giro += h * (-40 * (angulo - alvo()) - 5 * giro); angulo += h * giro; });
  p.quadro(() => {
    trave.rotation.y = angulo;
    for (const { lado, grupo } of [esquerdo, direito]) grupo.position.set(lado * BRACO * Math.cos(angulo), 0, ALTURA - FIO - lado * BRACO * Math.sin(angulo));
  });
}
