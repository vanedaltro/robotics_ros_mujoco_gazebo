import { br } from '../palco.js';

export const descricao = 'Uma haste gira e estica ao mesmo tempo. Na ponta, uma seta mostra a velocidade de esticar, outra a de girar, e a branca é a soma das duas.';
export const dica = 'A seta turquesa cresce sozinha: com o mesmo giro, ponta mais longe anda mais rápido. Zere um dos dois e veja o que sobra.';
export const opcoes = { camera: [0, -4.2, 6], alvo: [0, 0, 0] };

const POR_MS = 0.5; // metros de seta para cada m/s

export default function (p) {
  const { THREE, COR } = p;
  p.piso(12, 24);
  const braco = p.adicionar(new THREE.Group()); braco.position.z = 0.25;
  const tubo = p.caixote(1, 0.16, 0.16, COR.risco); tubo.position.x = 0.5;
  const miolo = p.caixote(1, 0.09, 0.09, COR.claro), eixo = p.roda(0.16, 0.5, COR.apagado); eixo.rotation.x = Math.PI / 2;
  braco.add(tubo, miolo, eixo);
  const ponta = p.bola(0.065, COR.claro), rastro = p.linha([], COR.apagado, 2);
  const esticar = p.seta([0, 0, 0], [1, 0, 0], COR.laranja, 0.035), girar = p.seta([0, 0, 0], [1, 0, 0], COR.turquesa, 0.035), soma = p.seta([0, 0, 0], [1, 0, 0], COR.claro, 0.03);

  const rp = p.faixa('Esticar (ṙ)', { min: 0, max: 1, passo: 0.05, valor: 0.25, unidade: 'm/s' });
  const tp = p.faixa('Girar (θ̇)', { min: 0, max: 2.5, passo: 0.1, valor: 2, unidade: 'rad/s' });
  const compr = p.leitura('Comprimento r'), parteGiro = p.leitura('Parcela do giro (r·θ̇)'), rapidez = p.leitura('Rapidez da ponta');

  let r, a, pontos;
  p.inicio(() => { r = 1; a = 0; pontos = []; });
  p.quadro((_, passou) => {
    const dt = Math.max(0, passou);
    if (r >= 2) { r = 1; pontos = []; } // fim de curso da haste: recolhe e continua
    r = Math.min(2, r + rp.valor * dt); a += tp.valor * dt;
    const c = Math.cos(a), s = Math.sin(a), z = 0.25, P = [r * c, r * s, z];
    const daHaste = [rp.valor * c, rp.valor * s], doGiro = [-r * s * tp.valor, r * c * tp.valor];
    const ate = (v) => [P[0] + POR_MS * v[0], P[1] + POR_MS * v[1], z];
    braco.rotation.z = a; miolo.position.x = r - 0.5; ponta.position.set(...P);
    pontos.push([P[0], P[1], 0.02]); if (pontos.length > 240) pontos.shift();
    rastro.pontos(pontos);
    esticar.mover(P, ate(daHaste)); girar.mover(P, ate(doGiro)); soma.mover(P, ate([daHaste[0] + doGiro[0], daHaste[1] + doGiro[1]]));
    compr(`${br(r, 2)} m`); parteGiro(`${br(r * tp.valor, 3)} m/s`); rapidez(`${br(Math.hypot(rp.valor, r * tp.valor), 3)} m/s`);
  });
}
