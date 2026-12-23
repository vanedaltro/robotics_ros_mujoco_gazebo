import { br } from '../palco.js';
import { angulos, braco, bytes, painel as quadroDaFoto } from './_braco.js';
import { EPISODIOS } from './_episodios-braco.js';

export const descricao = 'Um braço de cinco juntas com garra arruma três peças: copo na bandeja turquesa, caixas na laranja. Um quadro no fundo mostra a última foto da câmera do alto e as caixas que a rede encontrou.';
export const dica = 'Troque o dia: com a câmera esbarrada 1 cm, o copo escapa da garra várias vezes. Com a luz do abajur, ele põe as caixas na bandeja dos copos, esquece o copo e se dá por satisfeito.';
export const opcoes = { camera: [1.55, -1.22, 1.12], alvo: [0.2, 0.03, 0.33], proporcao: 1.45 };

const DIAS = [['certo', 'tudo certo'], ['esbarrada', 'câmera esbarrada'], ['abajur', 'luz do abajur']], LADO = 0.34;
export const abrir = (nome) => { const e = EPISODIOS[nome]; return { ...e, q: angulos(e.q), olhadas: e.olhadas.map((o) => ({ ...o, foto: bytes(o.foto) })) }; };

export default function (p) {
  const { COR } = p, dias = Object.fromEntries(DIAS.map(([n]) => [n, abrir(n)])); p.piso(2.4, 24);
  const robo = braco(p, [0, 1, 1]);
  [[0.4, COR.turquesa, 'copos'], [-0.4, COR.laranja, 'caixas']].forEach(([y, cor, nome]) => { const b = p.caixote(0.26, 0.2, 0.004, cor); b.position.set(0.1, y, 0.002); p.rotulo(nome, [0.27, y, 0.02], cor); });
  const olho = p.caixote(0.04, 0.04, 0.03, COR.claro); const campo = p.linha([], COR.amarelo, 1.5);
  // quadro com a última foto, de pé atrás do braço
  const { grupo: painel, pintar } = quadroDaFoto(p, LADO, [-0.32, 0.36, 0.56], [1.35, -1.05, 0.95]), legenda = p.rotulo('última foto', [-0.32, 0.36, 0.78], COR.apagado);
  const marcas = Array.from({ length: 4 }, () => { const l = p.linha([], COR.turquesa, 3); painel.add(l); return l; });

  let dia = 0, e, vista;
  const troca = p.botao(`Dia: ${DIAS[0][1]}`, () => { dia = (dia + 1) % 3; troca.textContent = `Dia: ${DIAS[dia][1]}`; p.recomecar(); }, { destaque: true }), ritmo = p.faixa('Velocidade', { min: 1, max: 4, passo: 1, valor: 2, unidade: '×' });
  const lv = p.leitura('A rede vê'), ld = p.leitura('Diário'), lt = p.leitura('Tempo');
  let relogio = 0;
  function mostrarFoto(k) {
    vista = k; const o = e.olhadas[k]; legenda.visible = painel.visible = !!o; if (!o) return;
    pintar(o.foto);
    const X = (u) => ((u - 32) * LADO) / 64, Y = (v) => ((32 - v) * LADO) / 64;
    marcas.forEach((m, i) => { const c = o.caixas[i]; if (!c) { m.pontos([]); return; } const [t, u, v, w, h] = c; m.material.color.setHex(t ? COR.laranja : COR.turquesa); m.pontos([[u - w / 2, v - h / 2], [u + w / 2, v - h / 2], [u + w / 2, v + h / 2], [u - w / 2, v + h / 2], [u - w / 2, v - h / 2]].map(([a, b]) => [X(a), Y(b), 0.003])); });
  }
  function pose() {
    robo.pose(e.q, relogio * 10);
    const n = e.olhadas.filter((o) => o.t <= relogio).length - 1; if (n !== vista) mostrarFoto(n);
    const fim = relogio * 10 >= e.passos - 1; lv(n < 0 ? '—' : `${e.olhadas[n].caixas.length} ${e.olhadas[n].caixas.length === 1 ? 'peça' : 'peças'}`); ld(n < 0 ? 'indo olhar' : fim ? e.diario.at(-1) : n > 0 ? e.diario[n - 1] : 'primeira pega'); lt(`${br(Math.min(relogio, e.passos / 10), 0)} s`);
  }
  p.inicio(() => {
    e = dias[DIAS[dia][0]]; relogio = 0; vista = undefined; const y = dia === 1 ? 0.01 : 0, m = 0.18; olho.position.set(0.42, y, 0.8);
    campo.pontos([[0.42, y, 0.8], [0.42 - m, y - m, 0], [0.42 + m, y - m, 0], [0.42, y, 0.8], [0.42 + m, y + m, 0], [0.42 - m, y + m, 0], [0.42, y, 0.8], [0.42 - m, y + m, 0], [0.42 - m, y - m, 0]]); campo.material.transparent = true; campo.material.opacity = 0.35;
    pose();
  });
  p.quadro((_, dt) => { if (dt > 0) { relogio += dt * ritmo.valor; pose(); } });
}
