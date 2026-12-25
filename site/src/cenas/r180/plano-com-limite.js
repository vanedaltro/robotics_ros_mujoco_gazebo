import { br } from '../palco.js';
import { grafico, repetir } from '../controle/_comum.js';
import { planejar, custo, preverLinear, mover, N } from './_mpc.js';

export const descricao = 'Dois robôs iguais são soltos inclinados e executam um plano de 12 comandos. Um cortou o plano no limite do motor; o outro planejou sabendo do limite. A cena mostra os comandos e a queda em câmera lenta.';
export const dica = 'Baixe a soltura para 4° e os dois planos ficam iguais. Suba e veja o de cima aliviar cedo demais. A linha tracejada é a previsão do modelo linear.';
export const opcoes = { plano: true, altura: 3.55, alvo: [0, 0, 0.16], proporcao: 1.3 };

const G = Math.PI / 180, DUR = 0.12;
export function comparar(graus, limite) {
  const z0 = [0, 0, graus * G, 0], livre = planejar(z0, 10), corte = livre.map((u) => Math.max(-limite, Math.min(limite, u))), plano = planejar(z0, limite);
  return [corte, plano].map((u) => ({ u, livre, custo: custo(z0, u), linear: [z0, ...preverLinear(z0, u)].map((z) => z[2] / G), real: mover(z0, u) }));
}

export default function (p) {
  const { COR, THREE } = p, NOMES = ['corta depois', 'planeja com o limite'], CORES = [COR.laranja, COR.turquesa];
  const linhas = [0, 1].map((i) => {
    const z = i ? -1.35 : 0.42, cor = CORES[i], robo = p.adicionar(new THREE.Group()), corpo = p.caixote(0.2, 0.08, 0.5, cor), roda = p.roda(0.13, 0.05, COR.apagado), raio = p.caixote(0.02, 0.06, 0.24, COR.fundo ?? COR.risco);
    corpo.position.z = 0.36; const inclina = new THREE.Group(); inclina.add(corpo); const giro = new THREE.Group(); giro.add(raio); robo.add(inclina, roda, giro);
    p.linha([[-1.85, 0, z - 0.02], [-0.95, 0, z - 0.02]], COR.apagado, 2); p.rotulo(NOMES[i], [-1.85, 0, z + 1.32], cor).center.set(0, 0.5);
    const g = grafico(p, { em: [-0.62, 0, z], largura: 1.05, altura: 0.95, t: [0, 120], v: [-12, 70] }), a = grafico(p, { em: [0.72, 0, z], largura: 0.95, altura: 0.95, t: [0, 120], v: [-10, 60] });
    p.rotulo('comandos', [-0.62, 0, z + 1.12]).center.set(0, 0.5); p.rotulo('inclinação', [0.72, 0, z + 1.12]).center.set(0, 0.5);
    p.linha([g.ponto(0, 0), g.ponto(120, 0)], COR.risco, 1.5); a.nivel(0, COR.apagado); const fio = g.nivel(25, COR.vermelho);
    const barras = Array.from({ length: N }, () => [p.caixote(1, 0.01, 1, COR.apagado), p.caixote(1, 0.02, 1, cor)]); barras.forEach(([b]) => { b.material.transparent = true; b.material.opacity = 0.35; });
    return { z, robo, inclina, giro, g, a, fio, barras, reta: a.curva(COR.claro, 2, { tracejada: true }), curva: a.curva(cor, 4), marca: a.marca(COR.claro, 0.022), fim: p.rotulo('', [0, 0, 0], cor) };
  });
  const barra = (b, g, k, de, ate) => { const [xa, , za] = g.ponto(k * 10 + 1, de), [xb, , zb] = g.ponto(k * 10 + 9, ate); b.scale.set(xb - xa, 1, Math.max(0.004, Math.abs(zb - za))); b.position.set((xa + xb) / 2, b.position.y, (za + zb) / 2); };
  let planos;
  const muda = { aoMudar: () => p.recomecar() }, solto = p.faixa('Solto a', { min: 0, max: 20, passo: 1, valor: 18, unidade: '°', ...muda }), limite = p.faixa('Motor entrega até', { min: 10, max: 60, passo: 5, valor: 25, unidade: 'mN·m', ...muda });
  const lp = p.leitura('Primeiro comando sem limite'), lc = p.leitura('Custo de cortar depois'), lq = p.leitura('Custo de planejar');
  p.inicio(() => {
    planos = comparar(solto.valor, limite.valor / 1000); lp(`${br(1000 * planos[0].livre[0], 0)} mN·m`); lc(br(planos[0].custo, 0)); lq(br(planos[1].custo, 0));
    linhas.forEach((l, i) => {
      const q = planos[i]; l.fio.em(limite.valor); l.barras.forEach(([sombra, b], k) => { barra(sombra, l.g, k, 0, 1000 * q.livre[k]); b.position.y = -0.02; barra(b, l.g, k, 0, 1000 * q.u[k]); });
      l.reta.dados(q.linear.map((v, k) => [k * 10, v])); l.curva.dados(q.real.map((z, k) => [k, z[2] / G]));
      const fim = q.real.at(-1)[2] / G; l.fim.texto(`${br(fim, 1)}°`); l.fim.position.set(...l.a.ponto(120, fim)); l.fim.center.set(-0.1, 0.5);
    });
  });
  repetir(p, DUR, (t) => linhas.forEach((l, i) => {
    const z = planos[i].real[Math.min(120, Math.round(t * 1000))]; l.robo.position.set(-1.45 + z[0] * 4.3, 0, l.z + 0.11); l.inclina.rotation.y = z[2]; l.giro.rotation.y = z[0] / 0.03; l.marca.em(t * 1000, z[2] / G);
  }), { ritmo: 0.03, pausa: 1.5 });
}
