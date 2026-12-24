import { br } from '../palco.js';
import { carregarR180 } from '../r180/cad.js';
import { R180 } from '../r180/modelo.js';
import { acompanhar, posar } from '../r180/_camera.js';
import { redeQuantizada } from './_rede-quantizada.js';

export const descricao = 'O R180 em pé, dirigido por uma rede neural pequena com pesos arredondados. Com 8 bits ele fica no lugar. Com 4 bits e sem nivelar, cai. Nivelada, a mesma rede de 4 bits o segura.';
export const dica = 'Desça até 4 bits: ele cai. Aperte "Nivelar a entrada" sem mudar os bits e veja o mesmo tamanho de rede segurar o robô.';
export const opcoes = { camera: [0.22, -0.47, 0.2], alvo: [0, 0, 0.075], proporcao: 1.35 };

const TETO = 0.025;

export default async function (p) {
  const { COR } = p, cad = await carregarR180(p), modelo = new R180(), seguir = acompanhar(p, { tamanho: 2, divisoes: 40 });
  const alvo = p.linha([[0, -0.13, 0.001], [0, 0.13, 0.001]], COR.laranja, 4), nota = p.rotulo('lugar pedido', [0, -0.16, 0.001], COR.laranja);
  let nivelada = false, rede;
  const monta = () => { rede = redeQuantizada(bits.valor, nivelada); };
  const bits = p.faixa('Bits por peso', { min: 3, max: 16, passo: 1, valor: 8, aoMudar: () => { monta(); p.recomecar(); } });
  const chave = p.botao('Nivelar a entrada', () => { nivelada = !nivelada; chave.textContent = nivelada ? 'Desfazer o nivelamento' : 'Nivelar a entrada'; monta(); p.recomecar(); }, { destaque: true });
  p.botao('Empurrar', () => modelo.empurrar(0.02));
  const lx = p.leitura('Fora do lugar'), li = p.leitura('Inclinação'), lt = p.leitura('A rede pesa');
  monta();
  modelo.lei = (m) => TETO * rede([m.x, m.v, m.phi, m.w]);
  p.inicio(() => { modelo.zerar(4); seguir.voltar(); });
  p.fisica(0.001, () => modelo.passo());
  p.quadro((_, dt) => {
    posar(cad, modelo); seguir(modelo.x, dt);
    const caiu = modelo.caido;
    lx(caiu ? 'caiu' : `${br(1000 * modelo.x, 1)} mm`); li(caiu ? 'no chão' : `${br((modelo.pitch * 180) / Math.PI, 2)}°`);
    lt(`${br((1184 * bits.valor) / 8 + 260, 0)} bytes`);
    alvo.visible = nota.visible = Math.abs(modelo.x) < 0.6;
  });
}
