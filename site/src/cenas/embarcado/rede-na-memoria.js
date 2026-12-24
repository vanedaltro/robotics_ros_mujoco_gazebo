import { br } from '../palco.js';

export const descricao = 'Uma caixa de vidro representa os 520 kB de RAM do ESP32. O fundo cinza já está ocupado pelo programa. A rede do R180 entra em blocos turquesa e, em 32 ou 16 bits, chega perto da borda ou transborda em vermelho.';
export const dica = 'Troque os bits. Em 32, transborda. Em 4, sobra espaço, mas o robô não para em pé: leia as quedas.';
export const opcoes = { camera: [3.4, -6.2, 3.7], alvo: [0.35, 0, 1.55], proporcao: 1.15 };
export const estatica = true;

// Tamanhos e quedas medidos: PLANO-REDE-UNICA, seção da rede em 8 bits. Rampa de 15°, 100 robôs simulados por versão.
const VERSOES = [
  { bits: 4, kB: 73, quedas: 100, tempo: 'não medi' }, { bits: 6, kB: 109, quedas: 12, tempo: 'não medi' },
  { bits: 8, kB: 145, quedas: 8, tempo: '2,5 ms' }, { bits: 16, kB: 287, quedas: 10, tempo: 'não medi' },
  { bits: 32, kB: 571, quedas: 10, tempo: '76,5 ms, na flash' },
];
const TOTAL = 520, USADO = 190, LADO = 5, BLOCO = 4; // 25 blocos de 4 kB por andar
const A = 0.4, andar = LADO * LADO * BLOCO, z = (kB) => (kB / andar) * A * 1.35;

export default function (p) {
  const { COR, THREE } = p, L = LADO * A, H = z(TOTAL);
  p.piso(9, 18);
  const vidro = p.malha(new THREE.BoxGeometry(L + 0.06, L + 0.06, H), COR.azul, { transparent: true, opacity: 0.1, depthWrite: false });
  vidro.position.z = H / 2;
  const h = L / 2 + 0.03;
  for (const alt of [0, H]) p.linha([[-h, -h, alt], [h, -h, alt], [h, h, alt], [-h, h, alt], [-h, -h, alt]], COR.claro, 2);
  for (const [x, y] of [[-h, -h], [h, -h], [h, h], [-h, h]]) p.linha([[x, y, 0], [x, y, H]], COR.risco, 2);
  p.caixote(L, L, z(USADO), COR.risco).position.z = z(USADO) / 2;

  const n = Math.ceil(571 / BLOCO), altura = z(andar) * 0.9;
  const blocos = new THREE.InstancedMesh(new THREE.BoxGeometry(A * 0.9, A * 0.9, altura), p.material(0xffffff), n), M = new THREE.Matrix4();
  p.adicionar(blocos); blocos.frustumCulled = false;
  const dentro = new THREE.Color(COR.turquesa), fora = new THREE.Color(COR.vermelho);
  for (let i = 0; i < n; i++) {
    const nivel = Math.floor(i / (LADO * LADO)), k = i % (LADO * LADO), c = z(USADO) + z(andar) * (nivel + 0.5);
    M.makeTranslation(((k % LADO) - (LADO - 1) / 2) * A, (Math.floor(k / LADO) - (LADO - 1) / 2) * A, c); blocos.setMatrixAt(i, M);
    blocos.setColorAt(i, USADO + (i + 1) * BLOCO > TOTAL ? fora : dentro);
  }
  const nota = (t, kB, cor) => { const r = p.rotulo(t, [h + 0.12, -h, z(kB)], cor); r.center.set(0, 0.5); return r; };
  nota('520 kB: fim da RAM', TOTAL, COR.claro); nota('programa e sistema', USADO / 2, COR.apagado);
  const nome = nota('', 0, COR.turquesa);

  const bits = p.faixa('Bits por peso', { min: 0, max: 4, passo: 1, valor: 4, aoMudar: mostrar });
  const lt = p.leitura('A rede pesa'), ls = p.leitura('Sobra na RAM'), lq = p.leitura('Quedas na rampa'), lm = p.leitura('Uma decisão');
  const saida = p.painel.querySelector('output');
  function mostrar() {
    const v = VERSOES[bits.valor], sobra = TOTAL - USADO - v.kB, cabe = sobra >= 0;
    saida.textContent = `${v.bits}`; blocos.count = Math.round(v.kB / BLOCO);
    nome.texto(`rede em ${v.bits} bits`); nome.position.z = z(USADO + Math.min(v.kB, TOTAL - USADO) / 2);
    nome.element.style.color = cabe ? '#2ec4b6' : '#ef5b5b';
    lt(`${v.kB} kB`); ls(cabe ? `${sobra} kB` : `falta ${br(-sobra, 0)} kB`); lq(`${v.quedas} em 100`); lm(v.tempo);
    p.desenhar();
  }
  mostrar();
}
