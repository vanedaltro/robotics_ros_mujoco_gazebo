import { montarPlaca } from './_placa.js';

export const descricao = 'Uma placa DevKitC com 38 pinos coloridos. Turquesa é livre, azul só recebe, amarelo pede cuidado na hora de ligar, vermelho é da memória e cinza é alimentação ou USB. O pino escolhido sobe e mostra para que serve.';
export const dica = 'Passe pelos pinos. G é o terra. Os vermelhos estão na placa, têm furo e número, e mesmo assim não podem ser usados. Depois marque "Só os livres" e conte quantos sobram para o seu robô.';
export const opcoes = { camera: [0, -3.2, 7], alvo: [0, 0, 0], proporcao: 1.6 };
export const estatica = true;

// Ordem dos pinos da DevKitC, da antena para o USB.
const CIMA = ['3V3', 'EN', 36, 39, 34, 35, 32, 33, 25, 26, 27, 14, 12, 'GND', 13, 9, 10, 11, '5V'];
const BAIXO = ['GND', 23, 22, 1, 3, 21, 'GND', 19, 18, 5, 17, 16, 4, 0, 2, 15, 8, 7, 6];
const TIPO = (n) => (typeof n === 'string' ? 'forca' : n >= 6 && n <= 11 ? 'flash' : n >= 34 ? 'entrada' : [0, 2, 5, 12, 15].includes(n) ? 'cuidado' : n === 1 || n === 3 ? 'usb' : 'livre');
const TEXTO = { forca: 'alimentação', flash: 'nada: é da flash', entrada: 'só entrada', cuidado: 'saída, com cuidado', usb: 'monitor pelo USB', livre: 'o que você quiser' };
const NOTA = { 0: 'em 0 ao ligar, espera gravação', 2: 'solto ou em 0 para gravar', 5: 'em 1 ao ligar', 12: 'em 1 ao ligar, a placa não liga', 15: 'em 1 ao ligar', 21: 'SDA do I2C no Arduino', 22: 'SCL do I2C no Arduino', 18: 'SCK do SPI no Arduino', 19: 'MISO do SPI no Arduino', 23: 'MOSI do SPI no Arduino', 16: 'ocupado se houver PSRAM', 17: 'ocupado se houver PSRAM', 25: 'tem saída analógica', 26: 'tem saída analógica', 13: 'depuração JTAG', 14: 'depuração JTAG', 1: 'fala com o computador', 3: 'ouve o computador' };
const ADC1 = [32, 33, 34, 35, 36, 39], ADC2 = [0, 2, 4, 12, 13, 14, 15, 25, 26, 27];

export default function (p) {
  const { COR, THREE } = p, COR_DE = { forca: COR.risco, flash: COR.vermelho, entrada: COR.azul, cuidado: COR.amarelo, usb: COR.apagado, livre: COR.turquesa };
  const { pinos } = montarPlaca(p, { c: 54.4, l: 27.9, fileira: 19, cor: 0x22343c });
  const nomes = [...CIMA, ...BAIXO], todos = nomes.map((n, i) => {
    const m = pinos[i], tipo = TIPO(n), alto = i < 19; m.material = p.material(COR_DE[tipo]);
    const r = p.rotulo(`${{ GND: 'G', '3V3': '3V' }[n] ?? n}`, [m.position.x, m.position.y + (alto ? 0.36 : -0.36), 0.2], COR_DE[tipo]); r.element.style.fontSize = 'clamp(0.5rem, 1.6vw, 0.72rem)'; r.element.style.background = 'none'; r.element.style.padding = '0';
    return { n, m, tipo, r, z: m.position.z };
  });
  const usaveis = todos.filter((q) => typeof q.n === 'number').sort((a, b) => a.n - b.n), haste = p.linha([], COR.claro, 3);
  let livres = false;
  const qual = p.faixa('Pino', { min: 0, max: usaveis.length - 1, passo: 1, valor: usaveis.findIndex((q) => q.n === 12), aoMudar: mostrar }), saida = p.painel.querySelector('output');
  const troca = p.botao('Só os livres', () => { livres = !livres; troca.textContent = livres ? 'Mostrar todos' : 'Só os livres'; mostrar(); }, { destaque: true });
  const lu = p.leitura('Serve para'), la = p.leitura('Analógico'), ln = p.leitura('Repare');
  const apagado = new THREE.Color(0x2a3a42);
  function mostrar() {
    const q = usaveis[qual.valor]; saida.textContent = `GPIO ${q.n}`;
    for (const o of todos) {
      const some = livres && o.tipo !== 'livre' && o !== q; o.m.material.color.copy(some ? apagado : new THREE.Color(COR_DE[o.tipo])); o.r.visible = !some;
      o.m.scale.z = o === q ? 4 : 1; o.m.position.z = o.z + (o === q ? 0.21 : 0);
    }
    haste.pontos([[q.m.position.x, q.m.position.y, 0.6], [q.m.position.x, q.m.position.y, 1.15]]);
    lu(TEXTO[q.tipo]); la(ADC1.includes(q.n) ? 'sim, ADC1' : ADC2.includes(q.n) ? 'só sem Wi-Fi' : 'não'); ln(NOTA[q.n] ?? (q.tipo === 'entrada' ? 'sem pull-up por dentro' : q.tipo === 'flash' ? 'a placa trava' : 'nada de especial'));
    p.desenhar();
  }
  mostrar();
}
