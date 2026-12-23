import { br } from '../palco.js';

export const descricao = 'Dois dedos seguram um copo que vai enchendo de água. Setas mostram o aperto, o atrito e o peso. Se o atrito não dá conta, o copo escorrega; se o aperto passa de 6 newtons, amassa.';
export const dica = 'Com força fixa de 3 N, o copo cai no meio do caminho. Ligue o reflexo: a garra aperta só quando sente escorregar. Depois baixe o atrito para 0,30 e veja que nem reflexo resolve.';
export const opcoes = { camera: [0.6, -4.2, 1.5], alvo: [0, 0, 0.72] };

export const G = 9.81, AMASSA = 6, SOLTA = 0.04;
export const massaEm = (t) => 0.05 + 0.05 * Math.min(6, t);
export const novo = (forca) => ({ k: 0, v: 0, y: 0, forca, fim: '' });
/** Um milissegundo de aperto. Mesma conta do programa reflexo.py. */
export function passo(e, atrito, reflexo) {
  const h = 0.001, massa = massaEm(e.k * h), k = e.k++;
  if (e.fim || (e.v === 0 && massa * G <= 2 * atrito * e.forca)) return;
  e.v = Math.max(0, e.v + h * (G - (2 * 0.8 * atrito * e.forca) / massa)); e.y += h * e.v;
  if (reflexo && k % 10 === 0 && e.v > 0.002) e.forca += 0.4;
  if (e.forca > AMASSA) e.fim = 'amassou'; else if (e.y > SOLTA) e.fim = 'caiu';
}

export default function (p) {
  const { COR, THREE } = p, ALTO = 0.95, RAIO = 0.36, ESCALA = 7; // desenho: 1 cm = 0,07; o deslizamento é real nessa escala
  p.piso(5, 20);
  const copo = p.adicionar(new THREE.Group()), parede = new THREE.Mesh(new THREE.CylinderGeometry(RAIO, RAIO * 0.8, ALTO, 40, 1, true), p.material(COR.claro, { transparent: true, opacity: 0.35, side: 2, depthWrite: false }));
  const agua = new THREE.Mesh(new THREE.CylinderGeometry(RAIO * 0.86, RAIO * 0.78, 1, 40), p.material(COR.azul, { transparent: true, opacity: 0.75 })); parede.rotation.x = agua.rotation.x = Math.PI / 2; copo.add(parede, agua);
  const dedos = [-1, 1].map(() => p.caixote(0.12, 0.26, 0.34, COR.apagado)), punho = p.caixote(1.5, 0.2, 0.12, COR.apagado), hastes = [-1, 1].map(() => p.caixote(0.1, 0.16, 0.8, COR.apagado));
  const aperto = [-1, 1].map(() => p.seta([0, 0, 0], [0, 0, 1], COR.turquesa, 0.022)), sobe = [-1, 1].map(() => p.seta([0, 0, 0], [0, 0, 1], COR.laranja, 0.022)), peso = p.seta([0, 0, 0], [0, 0, -1], COR.vermelho, 0.022);
  p.rotulo('aperto', [-1.15, 0, 0.98], COR.turquesa); const nAtrito = p.rotulo('atrito', [0, 0, 0], COR.laranja), nPeso = p.rotulo('peso', [0, 0, 0], COR.vermelho);

  const refazer = { aoMudar: () => p.recomecar() }; let reflexo = false, e;
  const forca = p.faixa('Aperto inicial', { min: 1, max: 7, passo: 0.1, valor: 3, unidade: 'N', ...refazer }), atrito = p.faixa('Atrito μ', { min: 0.2, max: 0.8, passo: 0.05, valor: 0.45, ...refazer });
  const troca = p.botao('Ligar o reflexo', () => { reflexo = !reflexo; troca.textContent = reflexo ? 'Desligar o reflexo' : 'Ligar o reflexo'; p.recomecar(); }, { destaque: true });
  const lf = p.leitura('Aperto · mínimo agora'), ly = p.leitura('Escorregou'), lr = p.leitura('Resultado');

  function mostrar() {
    const massa = massaEm(e.k / 1000), nivel = ((massa - 0.05) / 0.3) * ALTO * 0.85, cai = Math.min(e.y * ESCALA, 0.62), z = 0.75 - cai, amassado = e.fim === 'amassou' ? 0.72 : 1, x = RAIO * 0.9 * amassado + 0.06, solto = e.fim === 'caiu';
    copo.position.z = z; copo.scale.x = amassado; agua.scale.y = Math.max(0.005, nivel); agua.position.z = -ALTO / 2 + nivel / 2 + 0.01; parede.material.color.setHex(e.fim === 'amassou' ? COR.vermelho : COR.claro);
    [-1, 1].forEach((s, i) => {
      dedos[i].position.set(s * x, 0, 0.78); hastes[i].position.set(s * (x + 0.05), 0, 1.3); const borda = s * (x + 0.06);
      aperto[i].mover([borda + s * (0.08 + 0.1 * e.forca), -0.16, 0.78], [borda, -0.16, 0.78]);
      const f = solto ? 0 : Math.min(massa * G, 2 * atrito.valor * e.forca) / 2; sobe[i].mover([s * (x - 0.08), -0.42, 0.78], [s * (x - 0.08), -0.42, 0.78 + 0.22 * f]); if (i) nAtrito.position.set(x + 0.12, -0.42, 0.9 + 0.22 * f);
    });
    nAtrito.visible = !solto; punho.position.set(0, 0, 1.74); peso.mover([0, -0.45, z - 0.1], [0, -0.45, z - 0.1 - 0.22 * massa * G]); nPeso.position.set(0.2, -0.45, z - 0.15 - 0.2 * massa * G);
    lf(`${br(e.forca, 1)} · ${br((massa * G) / (2 * atrito.valor), 1)} N`); ly(`${br(1000 * e.y, 1)} mm`); lr(e.fim || (e.k >= 6000 ? 'segurou' : 'enchendo'));
  }
  p.inicio(() => { e = novo(forca.valor); mostrar(); });
  p.fisica(0.001, () => { if (e.k < 8000 && !e.fim) passo(e, atrito.valor, reflexo); });
  p.quadro((_, dt) => { if (dt > 0) mostrar(); });
}
