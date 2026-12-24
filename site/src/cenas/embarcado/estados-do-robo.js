import { br } from '../palco.js';
import { carregarR180 } from '../r180/cad.js';
import { R180 } from '../r180/modelo.js';
import { acompanhar, posar } from '../r180/_camera.js';

export const descricao = 'O R180 em pé, com três placas atrás dele: parado, ligado e falha. A placa acesa é o estado atual. Quando ele cai, a falha acende e as rodas param.';
export const dica = 'Empurre: ele cai e se desliga. Levante, e ele espera um pouco antes de voltar. Depois tire a máquina de estados e empurre de novo: olhe as rodas.';
export const opcoes = { camera: [0.3, -0.5, 0.24], alvo: [0, 0, 0.09], proporcao: 1.4 };

const NOMES = ['parado', 'ligado', 'falha'];

export default async function (p) {
  const { COR, THREE } = p, cad = await carregarR180(p), modelo = new R180(), seguir = acompanhar(p, { tamanho: 2, divisoes: 40 });
  const grupo = p.adicionar(new THREE.Group()), placas = NOMES.map((n, i) => {
    const c = p.caixote(0.11, 0.006, 0.036, COR.risco), r = p.rotulo(n, [0.125 * (i - 1), 0.13, 0.235], COR.claro); c.position.set(0.125 * (i - 1), 0.14, 0.235); grupo.add(c, r); return c;
  });
  let maquina = true, modo, relogio, roda;
  p.botao('Empurrar a cabeça', () => { if (modo === 1) modelo.empurrar(0.12, 0.17); }, { destaque: true });
  p.botao('Levantar e rearmar', () => { const x = modelo.x; modelo.zerar(); modelo.x = x; roda = 0; relogio = 0; modo = maquina ? 0 : 1; });
  const bm = p.botao('Tirar a máquina de estados', () => { maquina = !maquina; bm.textContent = maquina ? 'Tirar a máquina de estados' : 'Pôr a máquina de estados'; p.recomecar(); });
  const lm = p.leitura('Modo'), lt = p.leitura('Comando em cada roda'), lr = p.leitura('Rodas');
  p.inicio(() => { modelo.zerar(); modo = 1; relogio = roda = 0; seguir.voltar(); });
  p.fisica(0.001, (h) => {
    if (modo === 0) { relogio += h; if (relogio > 1.2) modo = 1; return; } // parado: a mão ainda segura o robô
    modelo.passo();
    if (!modelo.caido) { roda = modelo.v / 0.03; return; }
    if (maquina) modo = 2;
    // No chão, a roda está solta: com torque no limite ela dispara, sem torque o atrito a segura. O teto de 60 rad/s é inventado.
    roda += ((maquina ? 0 : 60 * Math.sign(modelo.phi)) - roda) * h * 4; modelo.giro += roda * h;
  });
  p.quadro((_, dt) => {
    posar(cad, modelo); seguir(modelo.x, dt); grupo.position.x = modelo.x;
    placas.forEach((c, i) => c.material.color.setHex(i !== modo ? COR.risco : i === 2 ? COR.vermelho : i ? COR.turquesa : COR.laranja));
    const u = modo !== 1 ? 0 : modelo.caido ? 25 : 1000 * Math.abs(modelo.torque);
    lm(maquina ? NOMES[modo] : modelo.caido ? 'ligado, no chão' : 'ligado'); lt(`${br(u, 0)} mN·m`); lr(`${br(Math.abs(modo ? roda : 0), 0)} rad/s`);
  });
}
