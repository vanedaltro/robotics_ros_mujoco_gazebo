// Abre toda cena de dist/ em computador e celular, mexe em cada controle e procura erros.
// TELA=celular ou TELA=computador testa só uma das telas.
// Antes: npm run build && npm run preview. NAVEGADOR aponta para um Chromium instalado (opcional).
import { mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { chromium } from 'playwright';

// No Mac o 3D usa a placa de vídeo; em servidor sem placa, a CPU.
const argumentosGpu = ['--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])];

const url = (process.env.URL_SITE ?? 'http://localhost:4322') + (process.env.BASE ?? '').replace(/\/$/, '');
const saida = process.argv[2];
if (saida) mkdirSync(saida, { recursive: true });
const paginas = readdirSync('dist', { recursive: true }).filter((f) => f.endsWith('index.html') && readFileSync(`dist/${f}`, 'utf8').includes('<cena-3d')).map((f) => `/${f.replace('index.html', '')}`);
const defeitos = [];
let vistas = 0;
const navegador = await chromium.launch({ executablePath: process.env.NAVEGADOR || undefined, args: argumentosGpu });

async function mexer(cena) {
  const invalido = async () => /NaN|undefined|∞/.test(await cena.locator('.cena-painel').innerText());
  let ruim = false;
  // Uma escolha pode trocar os controles que aparecem: passa por todas as opções antes de mexer no resto.
  for (const lista of await cena.locator('select').all()) {
    for (const valor of await lista.locator('option').evaluateAll((os) => os.map((o) => o.value))) {
      if (!await lista.locator(`option[value="${valor}"]`).count()) continue;
      await lista.selectOption(valor); await cena.page().waitForTimeout(80); ruim ||= await invalido();
    }
  }
  for (const faixa of await cena.locator('input[type=range]:visible').all()) {
    for (const tecla of ['End', 'Home']) { await faixa.press(tecla); await cena.page().waitForTimeout(80); }
  }
  const botoes = cena.locator('.cena-painel button:enabled');
  for (let i = 0; i < await botoes.count(); i++) { await botoes.nth(i).click(); await cena.page().waitForTimeout(80); }
  // Pausar, Continuar e Recomeçar, com a cena parada e andando.
  const gerais = cena.locator('.cena-geral button');
  if (await gerais.count()) for (const i of [0, 1, 0, 1]) { await gerais.nth(i).click(); await cena.page().waitForTimeout(40); }
  return ruim || invalido();
}

async function testar(tela, caminho) {
  const pagina = await navegador.newPage({ viewport: tela.tamanho });
  const anotar = (texto) => defeitos.push(`${tela.nome} ${caminho}: ${texto}`);
  pagina.on('pageerror', (e) => anotar(e.message));
  pagina.on('console', (m) => m.type() === 'error' && anotar(m.text().slice(0, 200)));
  await pagina.goto(url + caminho, { waitUntil: 'load' });
  for (const cena of await pagina.locator('cena-3d').all()) {
    const nome = await cena.getAttribute('nome');
    try {
      await cena.scrollIntoViewIfNeeded();
      await cena.and(pagina.locator('[data-pronta], [data-erro]')).waitFor({ timeout: 25000 });
      await pagina.waitForTimeout(700);
      if (saida) await cena.screenshot({ path: `${saida}/${nome}-${tela.nome}.png` });
      if (await mexer(cena)) anotar(`${nome}: número inválido no painel`);
      vistas++;
    } catch (e) { anotar(`${nome}: ${e.message.split('\n')[0]}`); }
  }
  const sobra = await pagina.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (sobra > 0) anotar(`página ${sobra} px mais larga que a tela`);
  await pagina.close();
}

/** Em um computador ocupado, o navegador junta dois avisos: "fora da tela" e "entrou na tela". A cena precisa abrir pelo último. */
async function testarAvisosJuntos(caminho) {
  const pagina = await navegador.newPage();
  await pagina.addInitScript(() => {
    window.IntersectionObserver = class {
      constructor(avisar) { this.avisar = avisar; }
      observe(alvo) { setTimeout(() => this.avisar([{ target: alvo, isIntersecting: false }, { target: alvo, isIntersecting: true }], this)); }
      unobserve() {}
      disconnect() {}
    };
  });
  await pagina.goto(url + caminho, { waitUntil: 'load' });
  await pagina.locator('cena-3d[data-pronta]').first().waitFor({ timeout: 15000 }).catch(() => defeitos.push(`${caminho}: a cena não abre quando dois avisos chegam juntos`));
  await pagina.close();
}

const telas = [{ nome: 'computador', tamanho: { width: 1280, height: 900 } }, { nome: 'celular', tamanho: { width: 390, height: 844 } }].filter((t) => !process.env.TELA || t.nome === process.env.TELA);
// SO=/fisica/ testa só as páginas com esse trecho no endereço.
const fila = telas.flatMap((t) => paginas.filter((p) => p.includes(process.env.SO ?? '')).map((p) => [t, p]));
await Promise.all(Array.from({ length: 4 }, async () => { while (fila.length) await testar(...fila.shift()); }));
await testarAvisosJuntos(paginas[0]);
await navegador.close();
console.log(`${paginas.length} páginas, ${vistas} aberturas de cena, ${defeitos.length} defeitos`);
if (defeitos.length) { console.log(defeitos.join('\n')); process.exit(1); }
