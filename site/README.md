# Robótica em movimento

Curso completo de robótica em português: da primeira conta de álgebra a uma rede neural que mantém um robô em pé. Matemática, física, robôs móveis, braços, controle, estimação, o robô R180, Reinforcement Learning, robô real, visão, voo e aprofundamentos, com cenas 3D interativas.

## Rodar

```bash
cd site
npm install
npm run dev            # http://localhost:4321
npm run build && npm test
npm run preview -- --port 4322   # em outro terminal:
npm run test:cenas     # abre e mexe em todas as cenas (precisa de `npx playwright install chromium`)
python scripts/rodar_blocos.py bracos/quaternios   # roda os programas do capítulo e compara com a saída impressa
python scripts/gravar_base_mujoco.py > src/cenas/r180/_base-mujoco.js   # regrava as trajetórias da cena do 7.1 (pede mujoco)
python scripts/gravar_projetos_mujoco.py > src/cenas/projetos/_gravado.js   # o mesmo para as cenas do 10.3 e do 10.6
python scripts/gravar_pernas_mujoco.py > src/cenas/extras/_ensaios-pernas.js     # o mesmo para a cena do P4
python scripts/gravar_drone_estimado.py > src/cenas/voo/_voos-estimados.js      # voos da cena do V7
python scripts/gravar_cessna.py > src/cenas/voo/_voos-cessna.js                # voos da cena do V15; precisa do jsbsim
```

## Onde fica cada coisa

| Pasta | Conteúdo |
| --- | --- |
| `src/content/docs/` | capítulos em Markdown |
| `src/roteiro.json` | ordem dos capítulos no menu; `grupos` (nome e primeira página) divide uma parte longa em subpastas; `npm test` acusa pré-requisito que vem depois |
| `src/cenas/` | cenas em Three.js; como escrever uma está em [CENAS.md](CENAS.md) |
| `public/midia/` | vídeos, figuras e arquivos para baixar |
| `public/modelos/r180.glb` | CAD do R180, simplificado para a web |

Um push em `main` que mexa em `site/` constrói, confere e publica no GitHub Pages, pelo workflow `.github/workflows/site.yml`. Em *Settings → Pages*, a fonte precisa ser **GitHub Actions**.

## Créditos

Textos, figuras, vídeos e CAD do R180: Leonardo Araujo dos Santos. O CAD está sob [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
