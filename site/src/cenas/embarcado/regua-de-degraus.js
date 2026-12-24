import { br } from '../palco.js';
import { sorteador } from '../estimacao/_comum.js';
import { passo } from './_rede-quantizada.js';

export const descricao = 'Quarenta pesos aparecem como pontos laranja em uma linha. Embaixo, uma régua de marcas. Cada peso cai até a marca mais próxima e vira um ponto turquesa. Os que não cabem na régua param na ponta, em vermelho.';
export const dica = 'Deixe 4 bits e diminua o passo aos poucos: o erro típico cai enquanto os pequenos ganham marcas e volta a subir quando os grandes são cortados. Depois tire os dois pesos grandes e veja a régua inteira voltar a servir.';
export const opcoes = { plano: true, altura: 4.4, alvo: [0, 0, 0], proporcao: 1.75 };
export const estatica = true;

const s = sorteador(4), MIUDOS = Array.from({ length: 38 }, () => s.normal(0, 0.16)), GRANDES = [0.93, -0.86], X = (v) => 3.3 * v;

export default function (p) {
  const { COR, THREE } = p, CIMA = 1.15, BAIXO = -0.75;
  p.linha([[X(-1.05), 0, CIMA], [X(1.05), 0, CIMA]], COR.risco, 2); p.linha([[X(-1.05), 0, BAIXO], [X(1.05), 0, BAIXO]], COR.risco, 2);
  p.rotulo('pesos originais', [0, 0, CIMA + 0.45], COR.laranja); p.rotulo('pesos guardados', [0, 0, BAIXO - 0.72], COR.turquesa);
  for (const v of [-1, -0.5, 0, 0.5, 1]) p.rotulo(br(v, 1), [X(v), 0, BAIXO - 0.38], COR.apagado);
  const marcas = Array.from({ length: 257 }, () => p.linha([], COR.apagado, 1.2));
  const pontos = [...MIUDOS, ...GRANDES].map((v) => ({ v, cima: p.bola(0.05, COR.laranja), baixo: p.bola(0.06, COR.turquesa), fio: p.linha([], COR.risco, 1.2) }));
  const verde = new THREE.Color(COR.turquesa), rubro = new THREE.Color(COR.vermelho);
  let grandes = true;
  const bits = p.faixa('Bits', { min: 2, max: 8, passo: 1, valor: 4, aoMudar: mostrar });
  const menor = p.faixa('Diminuir o passo', { min: 0, max: 4, passo: 1, valor: 0, unidade: '×', aoMudar: mostrar });
  const troca = p.botao('Tirar os dois grandes', () => { grandes = !grandes; troca.textContent = grandes ? 'Tirar os dois grandes' : 'Pôr os dois grandes'; mostrar(); }, { destaque: true });
  const lp = p.leitura('Passo'), le = p.leitura('Erro típico'), lz = p.leitura('Viraram zero'), lc = p.leitura('Cortados');
  function mostrar() {
    const usados = pontos.filter((_, i) => grandes || i < MIUDOS.length), e = passo(Math.max(...usados.map((q) => Math.abs(q.v))), bits.valor) - menor.valor;
    const passoAtual = 2 ** e, topo = 2 ** (bits.valor - 1); let erro = 0, zeros = 0, cortes = 0;
    marcas.forEach((m, i) => { const q = i - 128, v = q * passoAtual; m.pontos(q >= -topo && q < topo && Math.abs(v) <= 1.05 ? [[X(v), 0, BAIXO - (q ? 0.1 : 0.2)], [X(v), 0, BAIXO + (q ? 0.1 : 0.2)]] : []); });
    for (const q of pontos) {
      const vivo = usados.includes(q), bruto = Math.round(q.v / passoAtual), n = Math.min(topo - 1, Math.max(-topo, bruto)), w = n * passoAtual, corte = n !== bruto;
      for (const o of [q.cima, q.baixo]) o.visible = vivo;
      q.fio.pontos(vivo ? [[X(q.v), 0.1, CIMA], [X(w), 0.1, BAIXO]] : []); if (!vivo) continue;
      q.cima.position.set(X(q.v), 0, CIMA); q.baixo.position.set(X(w), -0.2, BAIXO); q.baixo.material.color.copy(corte ? rubro : verde);
      erro += (w - q.v) ** 2; zeros += n === 0; cortes += corte;
    }
    lp(e >= 0 ? `${passoAtual}` : `1/${2 ** -e}`); le(br(Math.sqrt(erro / usados.length), 3)); lz(`${zeros} de ${usados.length}`); lc(`${cortes}`);
    p.desenhar();
  }
  mostrar();
}
