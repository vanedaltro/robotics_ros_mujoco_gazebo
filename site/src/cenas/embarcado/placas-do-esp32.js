import { br } from '../palco.js';
import { montarPlaca } from './_placa.js';

export const descricao = 'Seis placas da família ESP32 deitadas lado a lado, na mesma escala, com uma moeda de um real para comparar. A placa escolhida levanta e gira devagar.';
export const dica = 'Passe pelas placas e compare com a moeda de 1 real, de 27 mm. Repare que as pequenas têm menos pinos, e não menos processador: a XIAO tem o mesmo S3 da maior.';
export const opcoes = { camera: [0, -12.6, 12.4], alvo: [0, -0.45, 0], proporcao: 1.6 };

const PLACAS = [
  { nome: 'DevKitC', chip: 'ESP32, 2 núcleos', mem: '4 MB de flash', para: 'aprender e equilibrar', c: 54.4, l: 27.9, fileira: 19, xy: [-3.7, 2.4] },
  { nome: 'S3-DevKitC-1', chip: 'S3, 2 núcleos', mem: 'até 16 + 16 MB', para: 'robô com rede neural', c: 62.7, l: 25.4, fileira: 22, xy: [3.3, 2.4] },
  { nome: 'ESP32-CAM', chip: 'ESP32, 2 núcleos', mem: '4 + 4 MB', para: 'câmera barata', c: 40.5, l: 27, fileira: 8, usb: false, camera: true, xy: [-4.3, -1.6] },
  { nome: 'C6-DevKitC-1', chip: 'C6, 1 núcleo', mem: '8 MB de flash', para: 'sensores da casa', c: 51.8, l: 25.4, fileira: 16, xy: [1.05, -1.6] },
  { nome: 'XIAO S3 Sense', chip: 'S3, 2 núcleos', mem: '8 + 8 MB', para: 'câmera em robô pequeno', c: 21, l: 17.8, fileira: 7, modulo: [11, 12], camera: true, usb: true, xy: [5.2, -0.9] },
  { nome: 'C3 SuperMini', chip: 'C3, 1 núcleo', mem: '4 MB de flash', para: 'um sensor sem fio', c: 22.5, l: 18, fileira: 8, modulo: [8, 9], xy: [3.4, -4] },
];

export default function (p) {
  const { COR } = p;
  p.piso(24, 24).position.z = -0.02;
  const placas = PLACAS.map((q) => {
    const m = montarPlaca(p, q); m.grupo.position.set(...q.xy, 0);
    const r = p.rotulo(q.nome, [q.xy[0], q.xy[1] - q.l / 20 - 0.42, 0], COR.apagado);
    return { ...q, ...m, r };
  });
  const moeda = p.roda(1.35, 0.19, COR.amarelo); moeda.rotation.x = Math.PI / 2; moeda.position.set(-1.6, -4.3, 0.1); p.rotulo('1 real', [0.5, -4.3, 0], COR.amarelo);
  const qual = p.faixa('Placa', { min: 1, max: PLACAS.length, passo: 1, valor: 1, casas: 0 }), saida = p.painel.querySelector('output');
  const lc = p.leitura('Chip'), lm = p.leitura('Flash + PSRAM'), lt = p.leitura('Tamanho'), lp = p.leitura('Boa para');
  p.quadro((t, dt) => {
    placas.forEach((q, i) => {
      const viva = i === qual.valor - 1, alvo = viva ? 1.1 : 0, g = q.grupo, passo = dt ? Math.min(1, 6 * dt) : 1;
      g.position.z += (alvo - g.position.z) * passo; g.rotation.x = viva ? 0.3 * (g.position.z / 1.1) : 0; g.rotation.z = viva ? 0.12 * Math.sin(1.2 * t) : 0;
      q.r.element.style.color = viva ? '#ff9f1c' : '#7d9199';
    });
    const q = PLACAS[qual.valor - 1]; saida.textContent = q.nome; lc(q.chip); lm(q.mem); lt(`${br(q.c, 0)} × ${br(q.l, 0)} mm`); lp(q.para);
  });
}
