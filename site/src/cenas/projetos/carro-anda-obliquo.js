import { br, limitar, rk4 } from '../palco.js';
import { grafico, repetir, ralear } from '../controle/_comum.js';

export const descricao = 'Um carro de 1.200 kg faz uma curva de 32 metros, visto de cima. A seta mostra para onde ele anda e o nariz mostra para onde ele aponta. O gráfico compara o erro com e sem integral.';
export const dica = 'Zere a integral e espere: o carro estaciona fora da faixa, torto e satisfeito. Depois endureça os pneus e veja o erro crescer, e não sumir.';
export const opcoes = { plano: true, altura: 2.7, alvo: [0, 0, 0], proporcao: 1.5 };

const M = 1200, IZ = 1800, A = 1.1, B = 1.4, RAIO = 32, H = 0.002, DUR = 10;
/** O modelo do capítulo. Estado: desvio, rumo, velocidade lateral, giro, volante, integral. */
export function curva(ganho, rigidez = 1, U = 8, dura = DUR) {
  const campo = ([e, psi, v, r, d, i]) => {
    const arco = (U * Math.cos(psi) - v * Math.sin(psi)) / (1 - e / RAIO), pede = limitar(Math.atan((A + B) / RAIO) - 0.18 * e - 1.25 * psi - 0.1 * (r - U / RAIO) - ganho * i, -0.4, 0.4);
    const F = limitar(60000 * rigidez * (d - Math.atan2(v + A * r, U)), -5000, 5000), T = limitar(-65000 * rigidez * Math.atan2(v - B * r, U), -4000, 4000);
    return [U * Math.sin(psi) + v * Math.cos(psi), r - arco / RAIO, (F * Math.cos(d) + T) / M - U * r, (A * F * Math.cos(d) - B * T) / IZ, limitar((pede - d) / 0.12, -0.8, 0.8), e];
  };
  const linhas = [[1, 0, 0, 0, 0, 0]];
  for (let k = 0; k < dura / H; k++) linhas.push(rk4(campo, linhas.at(-1), H));
  return ralear(linhas, 10); // uma linha a cada 20 ms
}

const VER = 0.85, ANG = 4; // 1 m de desvio vira 0,85 no desenho; ângulos aparecem quatro vezes maiores
export default function (p) {
  const { COR, THREE } = p, CX = -1.15;
  const faixa = (d, cor, grossura, o) => p.linha([[CX - 0.95, 0.1, d], [CX + 0.95, 0.1, d]], cor, grossura, o);
  faixa(0, COR.claro, 2, { tracejada: true }); faixa(1.05, COR.risco, 3); faixa(-1.05, COR.risco, 3);
  p.rotulo('dentro da curva', [CX, 0, 1.18]); p.rotulo('fora da curva', [CX, 0, -1.18]);
  const carro = p.adicionar(new THREE.Group()), corpo = p.caixote(0.74, 0.02, 0.3, COR.turquesa), vidro = p.caixote(0.16, 0.03, 0.24, COR.fundo), pneus = [[0.24, 0.17], [0.24, -0.17], [-0.24, 0.17], [-0.24, -0.17]].map(([x, z]) => { const r = p.caixote(0.15, 0.05, 0.05, COR.claro); r.position.set(x, -0.02, z); return r; });
  vidro.position.set(0.12, -0.02, 0); carro.add(corpo, vidro, ...pneus);
  const vai = p.seta([0, 0, 0], [1, 0, 0], COR.laranja, 0.016), nota = p.rotulo('anda para cá', [0, 0, 0], COR.laranja);
  const g = grafico(p, { em: [0.42, 0, -0.95], largura: 1.35, altura: 1.8, t: [0, DUR], v: [-20, 100] });
  g.nivel(0, COR.claro); const sem = g.curva(COR.laranja, 3), com = g.curva(COR.turquesa, 4), marca = g.marca(COR.claro, 0.03);
  p.rotulo('erro em 10 s', [0.42, 0, 1.18]).center.set(0, 0.5); p.rotulo('sem integral', [0.42, 0, -1.12], COR.laranja).center.set(0, 0.5); const nCom = p.rotulo('com', [1.77, 0, -1.12], COR.turquesa); nCom.center.set(1, 0.5);
  const muda = { aoMudar: () => p.recomecar() }, ganho = p.faixa('Ganho da integral', { min: 0, max: 0.1, passo: 0.005, valor: 0.055, ...muda }), rigidez = p.faixa('Pneu mais rígido', { min: 1, max: 20, passo: 1, valor: 1, unidade: '×', ...muda }), veloz = p.faixa('Velocidade', { min: 5, max: 14, passo: 1, valor: 8, unidade: 'm/s', ...muda });
  const le = p.leitura('Erro aos 10 s'), lf = p.leitura('Passou para fora'), lv = p.leitura('Volante');
  let q;
  p.inicio(() => {
    q = curva(ganho.valor, rigidez.valor, veloz.valor); const s = curva(0, rigidez.valor, veloz.valor), pares = (c) => ralear(c, 5).map((x, k) => [k * 0.1, 100 * x[0]]), pior = Math.min(...q.map((x) => x[0]), ...s.map((x) => x[0]));
    g.v = [Math.min(-20, 105 * pior), 100]; sem.dados(pares(s)); com.dados(pares(q)); com.visible = ganho.valor > 0;
    const fc = 100 * q.at(-1)[0]; nCom.texto(`com ${br(ganho.valor, 3)}`); nCom.visible = ganho.valor > 0;
    le(`${br(fc, 1)} cm`); lf(`${br(Math.max(0, -100 * Math.min(...q.map((x) => x[0]))), 1)} cm`);
  });
  repetir(p, DUR, (t) => {
    const x = q[Math.min(q.length - 1, Math.round(t / 0.02))], z = limitar(VER * x[0], -1.1, 1.1), anda = ANG * (x[1] + Math.atan2(x[2], veloz.valor));
    carro.position.set(CX, 0, z); carro.rotation.y = -ANG * x[1]; pneus[0].rotation.y = pneus[1].rotation.y = -ANG * x[4];
    const ponta = [CX + 0.8 * Math.cos(anda), -0.1, z + 0.8 * Math.sin(anda)]; vai.mover([CX, -0.1, z], ponta); nota.position.set(CX + 0.62, 0, z + 0.36);
    marca.em(t, 100 * x[0]); lv(`${br(x[4], 3)} rad`);
  }, { ritmo: 1.4, pausa: 2 });
}
