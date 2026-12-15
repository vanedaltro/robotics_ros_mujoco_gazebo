import math
import unittest
from feedforward import CASOS, LIMIT, avancar, comando, gravidade, simular


class Teste(unittest.TestCase):
    def test_torques_na_horizontal(self):
        for carga, esperado in [(0., .44145), (.04, .55917), (.10, .73575)]:
            self.assertAlmostEqual(gravidade(0., carga), esperado)

    def test_fixa_com_modelo_correto(self):
        for carga in (0., .04):
            pd, ff, pedido, aplicado = comando(0., 0., carga)
            self.assertEqual(pd, 0.)
            self.assertEqual(pedido, aplicado)
            self.assertEqual(avancar(0., 0., aplicado, carga), (0., 0.))

    def test_limite_fisico(self):
        _, ff, pedido, aplicado = comando(0., 0., .10)
        self.assertGreater(ff, LIMIT)
        self.assertEqual(ff, pedido)
        self.assertEqual(aplicado, LIMIT)
        self.assertLess(avancar(0., 0., aplicado, .10)[1], 0.)

    def test_peso_errado_e_pd_sem_compensar(self):
        respostas = [simular(c)[-1] for c in CASOS]
        self.assertGreater(abs(math.degrees(respostas[0][1])), 10.)
        self.assertAlmostEqual(respostas[1][1], 0., places=9)
        self.assertGreater(abs(math.degrees(respostas[2][1])), 3.)
        self.assertAlmostEqual(respostas[3][1], 0., places=9)
        self.assertAlmostEqual(respostas[4][1], -math.acos(LIMIT/gravidade(0., .10)), delta=.001)

    def test_todos_os_comandos_respeitam_limite(self):
        for caso in CASOS:
            self.assertTrue(all(abs(r[-1]) <= LIMIT for r in simular(caso)))


if __name__ == "__main__":
    unittest.main()
