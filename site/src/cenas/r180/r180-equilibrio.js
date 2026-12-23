import { br } from '../palco.js';
import { R180 } from './modelo.js';
import { carregarR180 } from './cad.js';
import { acompanhar, posar } from './_camera.js';

export const descricao = 'O robô R180, com duas rodas e pernas, equilibra-se em pé. Você pode empurrá-lo e desligar o controle para vê-lo cair.';
export const dica = 'Arraste para girar a câmera. A física e os ganhos são os dos capítulos 7.3 a 7.5.';
export const opcoes = { camera: [0.27, -0.34, 0.2], alvo: [0, 0, 0.078] };

export default async function (p) {
  const cad = await carregarR180(p);
  const seguir = acompanhar(p, { rapidez: 4 });
  const modelo = new R180();

  const forca = p.faixa('Empurrão', { min: 20, max: 240, passo: 20, valor: 100, unidade: 'mN·s' });
  p.botao('Empurrar', () => modelo.empurrar(forca.valor / 1000, 0.12), { destaque: true });
  const chave = p.botao('Desligar o controle', () => {
    if (modelo.caido) p.recomecar();
    else modelo.ligado = !modelo.ligado;
    rotular();
  });
  const rotular = () => { chave.textContent = modelo.caido ? 'Levantar o robô' : modelo.ligado ? 'Desligar o controle' : 'Religar o controle'; };
  const inclinacao = p.leitura('Inclinação'), torque = p.leitura('Torque por roda');

  p.inicio(() => { modelo.zerar(3); modelo.ligado = true; seguir.voltar(); rotular(); });
  p.fisica(0.001, () => modelo.passo());
  p.quadro((_, dt) => {
    if (modelo.caido) rotular();
    posar(cad, modelo);
    seguir(modelo.x, dt);
    inclinacao(`${br((modelo.pitch * 180) / Math.PI, 1)}°`);
    torque(`${br(modelo.torque * 1000, 1)} mN·m`);
  });
}
