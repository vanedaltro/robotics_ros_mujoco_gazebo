// Fotografa páginas com o servidor de desenvolvimento ligado.
// node scripts/foto.mjs pasta-de-saida [--celular] [--claro] [--cenas] caminho...
// NAVEGADOR aponta para um Chromium já instalado (opcional).
// --cenas fotografa só as cenas 3D da página, depois de 2,5 s rodando.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

// No Mac o 3D usa a placa de vídeo; em servidor sem placa, a CPU.
const argumentosGpu = ['--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])];

const [saida, ...resto] = process.argv.slice(2);
const opcoes = new Set(resto.filter((a) => a.startsWith('--')));
const url = process.env.URL_SITE ?? 'http://localhost:4321';
mkdirSync(saida, { recursive: true });
const navegador = await chromium.launch({ executablePath: process.env.NAVEGADOR || undefined, args: argumentosGpu });
const contexto = await navegador.newContext({ viewport: opcoes.has('--celular') ? { width: 390, height: 844 } : { width: 1360, height: 900 }, colorScheme: opcoes.has('--claro') ? 'light' : 'dark' });
await Promise.all(resto.filter((a) => !a.startsWith('--')).map(async (caminho) => {
  const pagina = await contexto.newPage();
  const nome = `${caminho.replace(/^\/|\/$/g, '').replaceAll('/', '_') || 'inicio'}${[...opcoes].join('')}`;
  pagina.on('pageerror', (e) => console.log(nome, 'ERRO', e.message));
  pagina.on('console', (m) => m.type() === 'error' && console.log(nome, 'CONSOLE', m.text().slice(0, 300)));
  pagina.on('response', (r) => r.status() >= 400 && console.log(nome, r.status(), r.url()));
  await pagina.goto(url + caminho, { waitUntil: 'load' });
  const cenas = await pagina.locator('cena-3d').all();
  if (!opcoes.has('--cenas')) {
    await pagina.waitForTimeout(3500);
    await pagina.screenshot({ path: `${saida}/${nome}.png` });
    const sobra = await pagina.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (sobra > 0) console.log(nome, `página ${sobra} px mais larga que a tela`);
  } else for (const [i, cena] of cenas.entries()) {
    await cena.scrollIntoViewIfNeeded();
    await cena.and(pagina.locator('[data-pronta], [data-erro]')).waitFor({ timeout: 20000 });
    await pagina.waitForTimeout(2500);
    await cena.screenshot({ path: `${saida}/${nome}-${i + 1}.png` });
    console.log(nome, await cena.getAttribute('nome'), (await cena.getAttribute('data-erro')) === null ? 'ok' : 'FALHOU');
  }
}));
await navegador.close();
