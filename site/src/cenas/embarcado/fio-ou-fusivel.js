import { br } from '../palco.js';

export const descricao = 'Uma bateria, um fusível e um fio que sobe até um motor e volta. O fio muda de cor conforme esquenta. Quando o fusível abre, aparece uma falha no meio dele e a corrente para.';
export const dica = 'Comece com a ponte em curto e o fio de 22 AWG. Depois troque só o fio, e depois só o fusível. Qual das duas trocas é pior?';
export const opcoes = { camera: [0.2, -7, 3.2], alvo: [0, 0, 1.15], proporcao: 1.5 };

const CASOS = { andando: 1, travadas: 3.3, ponte: 10, curto: 84 };
const FIOS = { jumper: [0.081e-6, 0.9e-3], grosso: [0.326e-6, 1.6e-3] }; // cobre (m²), diâmetro com capa (m)
const PIOR = [[1.35, 600], [2, 5], [3.5, 0.5]]; // quantas vezes o fusível, tempo máximo da folha de dados

export function abreEm(corrente, fusivel) {
  const v = corrente / fusivel;
  if (!(v >= 1.35)) return Infinity;
  for (let k = 0; k < 2; k++) {
    const [a, ta] = PIOR[k], [b, tb] = PIOR[k + 1];
    if (v <= b) return ta * (tb / ta) ** (Math.log(v / a) / Math.log(b / a));
  }
  return 0.5 * (3.5 / v) ** 2;
}

export default function (p) {
  const { COR, THREE } = p;
  p.piso(10, 20);
  [-2.35, -1.75].forEach((x) => { const c = p.malha(new THREE.CylinderGeometry(0.26, 0.26, 1.3, 32), COR.azul); c.rotation.x = Math.PI / 2; c.position.set(x, 0, 0.65); });
  p.rotulo('bateria 2S', [-2.05, 0, -0.02], COR.claro).center.set(0.5, 0);
  const corpo = p.malha(new THREE.BoxGeometry(0.62, 0.22, 0.4), COR.laranja, { transparent: true, opacity: 0.35 }); corpo.position.set(-0.9, 0, 2);
  const elo = p.linha([[-1.2, 0, 2], [-0.9, 0, 2.1], [-0.6, 0, 2]], COR.claro, 4), nomeFusivel = p.rotulo('', [-0.9, 0, 2.42], COR.laranja);
  const motor = p.roda(0.42, 0.8, COR.apagado); motor.position.set(2.2, 0, 0.75); const eixo = p.roda(0.08, 0.5, COR.claro); eixo.position.set(2.2, -0.6, 0.75);
  const marca = p.caixote(0.5, 0.04, 0.07, COR.laranja); marca.position.set(2.2, -0.87, 0.75); p.rotulo('ponte e motores', [2.2, 0, -0.02], COR.claro).center.set(0.5, 0);
  const tubo = (pontos, raio) => { const c = new THREE.CurvePath(); pontos.slice(1).forEach((b, i) => c.add(new THREE.LineCurve3(new THREE.Vector3(...pontos[i]), new THREE.Vector3(...b)))); return new THREE.TubeGeometry(c, 60, raio, 12); };
  const ida = [[-0.6, 0, 2], [2.2, 0, 2], [2.2, 0, 1.1]], volta = [[2.2, 0, 0.35], [2.2, 0, 0.2], [-1.4, 0, 0.2]];
  p.linha([[-2.05, 0, 1.3], [-2.05, 0, 2], [-1.2, 0, 2]], COR.risco, 5);
  const fio = p.adicionar(new THREE.Mesh(tubo(ida, 0.05), p.material(COR.turquesa))), retorno = p.adicionar(new THREE.Mesh(tubo(volta, 0.05), fio.material));
  const aviso = p.rotulo('', [0.9, 0, 2.42]);
  const caso = p.escolha('O que acontece', [['ponte', 'ponte H em curto: 10 A'], ['andando', 'robô andando: 1 A'], ['travadas', 'rodas travadas: 3,3 A'], ['curto', 'curto na bateria: 84 A']], { aoMudar: () => p.recomecar() });
  const qual = p.escolha('Fio', [['grosso', '22 AWG'], ['jumper', 'jumper de protoboard']], { aoMudar: () => p.recomecar() });
  const fus = p.escolha('Fusível', [['5', '5 A'], ['15', '15 A'], ['0', 'nenhum']], { aoMudar: () => p.recomecar() });
  const lt = p.leitura('Fio agora'), lp = p.leitura('No pior momento'), li = p.leitura('Corrente'), lq = p.leitura('Tempo de verdade');
  const frio = new THREE.Color(COR.turquesa), morno = new THREE.Color(COR.amarelo), brasa = new THREE.Color(COR.vermelho);
  let agora, temp, pior, aberto, derreteu, giro = 0;
  p.inicio(() => {
    agora = 0; temp = pior = 25; aberto = derreteu = false;
    const raio = qual.valor === 'grosso' ? 0.075 : 0.035;
    fio.geometry.dispose(); fio.geometry = tubo(ida, raio); retorno.geometry.dispose(); retorno.geometry = tubo(volta, raio);
  });
  p.quadro((_, dt) => {
    const [area, diametro] = FIOS[qual.valor], fusivel = Number(fus.valor), pedida = CASOS[caso.valor], abre = fusivel ? abreEm(pedida, fusivel) : Infinity;
    const ritmo = caso.valor === 'curto' ? 0.02 : 2; // o curto passa 50 vezes mais devagar; o resto, 2 vezes mais depressa
    const solta = 15 * Math.PI * diametro, guarda = 3.45e6 * area;
    for (let k = 0, h = (dt * ritmo) / 40; k < 40 && agora < 90; k++) {
      agora += h; if (!aberto && !derreteu && agora >= abre) aberto = true;
      const i = aberto || derreteu ? 0 : pedida;
      temp += (h * ((i * i * 1.72e-8) / area - solta * (temp - 25))) / guarda;
      if (temp >= 1085) { temp = 1085; derreteu = true; }
    }
    const i = aberto || derreteu ? 0 : pedida;
    fio.material.color.copy(temp < 80 ? frio.clone().lerp(morno, (temp - 25) / 55) : morno.clone().lerp(brasa, Math.min(1, (temp - 80) / 200)));
    fio.material.emissive.copy(brasa).multiplyScalar(Math.min(1, Math.max(0, (temp - 200) / 500)));
    elo.pontos(!fusivel ? [[-1.2, 0, 2], [-0.6, 0, 2]] : aberto ? [[-1.2, 0, 2], [-1.02, 0, 2.07]] : [[-1.2, 0, 2], [-0.9, 0, 2.1], [-0.6, 0, 2]]); corpo.visible = !!fusivel;
    nomeFusivel.texto(!fusivel ? 'sem fusível' : aberto ? `fusível abriu em ${br(abre, 2)} s` : `fusível de ${fusivel} A`);
    aviso.texto(derreteu ? 'o cobre derreteu' : temp > 80.5 ? 'a capa do fio não aguenta' : '');
    giro += (caso.valor === 'andando' ? 5 : 0) * dt; marca.rotation.y = giro;
    pior = Math.max(pior, temp); lt(`${br(temp, 0)} °C`); lp(`${br(pior, 0)} °C`); li(`${br(i, 1)} A`); lq(`${br(agora, caso.valor === 'curto' ? 2 : 0)} s`);
  });
}
