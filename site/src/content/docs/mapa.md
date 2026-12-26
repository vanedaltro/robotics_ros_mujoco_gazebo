---
title: "Mapa do curso e downloads"
description: "O menu ao lado mostra todos os capítulos. Esta página mostra o que ele não conta: do que cada parte depende, onde estão os filmes e onde baixar o código."
---

O menu ao lado mostra todos os capítulos. Esta página mostra o que ele não conta: do que cada parte depende, onde estão os filmes e onde baixar o código.

## O que depende do quê

| Quero estudar | Preciso antes |
| --- | --- |
| [Parte 1 · Matemática](/matematica/) | Nada. É aqui que começa |
| [1.6 · Limites](/matematica/limites/) | Funções e ângulos, de 1.2 e 1.3. Vem antes das derivadas |
| [1.15 · Estatística: melhorou ou foi sorte?](/matematica/estatistica/) | Variância e média de várias leituras, de 1.14, e a exponencial de 1.9 |
| [1.16 · Equações diferenciais ordinárias](/matematica/edo/) | Exponencial, integrais e autovalores, de 1.9, 1.10 e 1.12 |
| [X12 · Equações diferenciais parciais](/matematica/edp/) | 1.16 e as derivadas parciais de 1.11. É opcional |
| [Parte 2 · Física](/fisica/) | Vetores, derivadas, integrais e exponencial, da Parte 1; matrizes e autovalores para o capítulo de estado |
| [Parte 3 · Robôs móveis](/robos-moveis/) | Trigonometria, matrizes e forças |
| [Parte 4 · Braços e dinâmica](/bracos/) | Parte 2 e o Jacobiano de 1.11 |
| [Parte 5 · Controle](/controle/) | Equações diferenciais e estado, da Parte 2 |
| [Parte 6 · Estimação](/estimacao/) | Probabilidade, de 1.14, e a odometria da Parte 3 |
| [Parte 7 · R180](/r180/) | Partes 5 e 6 |
| [Parte 8 · Reinforcement Learning](/rl/) | Probabilidade e o básico de controle; a Parte 7 para os capítulos do R180 |
| [Parte 9 · Robô real](/robo-real/) | Partes 5 e 6 |
| [Parte 10 · Projetos](/projetos/) | Partes 3 a 6. O 10.7, com o robô de verdade, pede também a Parte 9 |
| [Parte 11 · Visão e manipulação](/visao/) | Matrizes, de 1.5, mínimos quadrados, de 1.13, e rotações, de 4.4. O 11.2 pede redes neurais, de 8.5, e o 11.6, o Jacobiano, de 4.3. O projeto usa o MuJoCo |

As trilhas [Pernas e corpo inteiro](/pernas-avancado/), [Drones e aviões](/voo/) e [Aprofundamentos](/aprofundamentos/) são opcionais e pedem as Partes 1 a 5 (o V7 pede também a Parte 6). Para consulta, há os [apêndices](/apendices/), com o [caderno de verificação](/apendices/verificacao/) e o [atlas de animações 3D](/apendices/atlas/).

## Que número é esse na imagem?

Algumas figuras, filmes e pacotes foram feitos em uma edição anterior e ainda dizem "Semana 34", "A08" ou "Capítulo 61". O conteúdo vale; a numeração não. Siga o número do capítulo em que a figura está. Nos cadernos e pacotes antigos, guie-se pelo assunto.

## Filmes

[Movimento.mp4](/midia/movimento.mp4) tem oito cenas de 15 segundos:

| Início | Cena | Onde estudar |
| --- | --- | --- |
| 00:00 | A Hessiana na origem de uma sela | [5.9 · Linearização, polos e realimentação de estado](/controle/espaco-de-estados/) |
| 00:15 | As duas colunas do Jacobiano de posição | [4.5 · Jacobiano e singularidades](/bracos/jacobiano/) |
| 00:30 | Força e deslocamento virtual | [4.8 · Da força na ponta ao torque nas juntas](/bracos/forca-nas-juntas/) |
| 00:45 | Odometria em piso liso | [3.3 · Odometria e o erro que se acumula](/robos-moveis/odometria/) |
| 01:00 | Extensão das pernas em apoio duplo | [10.4 · Projeto · Duas pernas com rodas](/projetos/projeto-duas-pernas/) |
| 01:15 | Voo com rajada lateral | [V6 · Projeto · Drone com MPC](/voo/drone-com-mpc/) |
| 01:30 | Primeiro contato de um elo com a barreira | [4.19 · Projeto · Manipulador de seis juntas](/bracos/projeto-manipulador/) |
| 01:45 | Discos com atrito e vínculo de distância | [10.6 · Projeto · Mini motor de física](/projetos/projeto-motor-de-fisica/) |

[Robotica-Manim.mp4](/midia/robotica-manim.mp4) é o filme longo da base. Os capítulos dizem em que minuto entrar.

## Cadernos e livros ilustrados

Use um kernel separado para cada caderno e rode a célula de preparação primeiro.

* [Derivacoes.ipynb](/midia/derivacoes.ipynb) · as derivações, conferidas
* [Robotica.ipynb](/midia/robotica.ipynb) · 52 exemplos de base
* [Calculo-3D.ipynb](/midia/calculo-3d.ipynb) · limites, derivadas, integrais e EDOs
* [Robotica-64.ipynb](/midia/robotica-64.ipynb) · aprofundamentos e projeto integrado
* [Robotica-65-88.ipynb](/midia/robotica-65-88-v87qr.ipynb) · dos sensores ao motor de física
* [Robotica-Ilustrada.pdf](/midia/robotica-ilustrada.pdf) · a primeira série, ilustrada
* [Robotica-Ilustrada-65-88.pdf](/midia/robotica-ilustrada-65-88.pdf) · os projetos avançados, ilustrados

## Pacotes de código

* [Fundamentos.zip](/midia/fundamentos.zip) · vetores, integral, Newton, forças em 3D e equações diferenciais
* [Modelagem.zip](/midia/modelagem.zip) · 12 laboratórios, matrizes do avião, direção no MuJoCo e Cessna no JSBSim
* [Robotica-Laboratorios.zip](/midia/robotica-laboratorios.zip) · modelos MJCF, programas de controle, gráficos e séries numéricas
* [Robotica-38-45.zip](/midia/robotica-38-45.zip) · modelagem, dinâmica, contato e fluidos
* [Controle-46-60.zip](/midia/controle-46-60.zip) · controle, estimação e validação
* [Projetos-61-70.zip](/midia/projetos-61-70.zip) · dez modelos, testes e registros CSV
* [VTOL-6DOF.zip](/midia/vtol-6dof.zip) · VTOL em seis graus de liberdade
* [Projetos-71-76.zip](/midia/projetos-71-76.zip) · modelos em SymPy, MuJoCo e JSBSim
* [Projetos-77-82.zip](/midia/projetos-77-82.zip) · CFD, controle adaptativo, RL, SLAM e ensaios
* [Controle-ARM.zip](/midia/controle-arm.zip) · controlador em C no computador e no emulador ARM
* [Verificacao-88.zip](/midia/verificacao-88.zip) · testes por capítulo e seis laboratórios

## Quer mexer nas animações?

Os fontes em Manim Community estão aqui:

* [Robotica-Manim-Kit.zip](/midia/robotica-manim-kit.zip)
* [Calculo-3D-Manim.zip](/midia/calculo-3d-manim.zip)
* [Mecanica-Manim.zip](/midia/mecanica-manim.zip)
* [Robotica-65-88-Kit.zip](/midia/robotica-65-88-kit.zip)
