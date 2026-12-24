from pathlib import Path
import unittest
import xml.etree.ElementTree as ET

from modelo import sdf
from verificar import FIELDS, conclusao, resumo


def trilha(modo="pd"):
    return [
        dict(zip(FIELDS, (i*.001, i*.0001, 0., .05, .05*(1-i/5000),
                          .1, -.01, i*.002, i*.002, .03 if modo=="pd" else 0.,
                          .03 if modo=="pd" else 0.)))
        for i in range(1, 5001)
    ]


class Laboratorio(unittest.TestCase):
    def test_modelo_reproduzivel_e_eixos(self):
        assert_sdf = Path(__file__).with_name("bipede.sdf").read_text(encoding="utf-8")
        self.assertEqual(sdf(), assert_sdf)
        m = ET.fromstring(assert_sdf).find("./world/model[@name='bipede_rodas']")
        self.assertEqual(len(m.findall("./joint")), 5)
        self.assertEqual(len(m.findall("./link")), 5)
        self.assertEqual(m.findtext("./joint[@name='deslizamento_x']/axis/xyz"), "1 0 0")
        self.assertEqual(m.findtext("./joint[@name='deslizamento_z']/axis/xyz"), "0 0 1")
        self.assertEqual(m.findtext("./joint[@name='inclinacao']/axis/xyz"), "0 1 0")
        for lado in ("e", "d"):
            self.assertEqual(m.findtext(f"./joint[@name='motor_{lado}']/axis/xyz"), "0 1 0")
            self.assertEqual(m.findtext(f"./link[@name='roda_{lado}']//radius"), "0.05")

    def test_telemetria_sintetica_valida(self):
        r = resumo(trilha(), "pd")
        self.assertEqual(r["amostras"], 5000)
        self.assertAlmostEqual(r["deslocamento_m"], .4999)
        self.assertEqual(r["inclinacao_final_graus"], 0)
        self.assertEqual(r["passos_saturados"], 0)

    def test_rejeita_zero_torque_em_malha_fechada(self):
        with self.assertRaisesRegex(ValueError, "atuador"):
            resumo(trilha("livre"), "pd")

    def test_rejeita_configuracao_inicial_diferente(self):
        d = trilha()
        d[0]["theta_rad"] = 0.
        with self.assertRaisesRegex(ValueError, "condição"):
            resumo(d, "pd")

    def test_conclusao_pode_falhar(self):
        d = resumo(trilha(), "pd")
        s = conclusao({"livre": d, "pd": d, "lqr": d})
        self.assertTrue(s["pd_recupera_inclinacao"])
        self.assertFalse(s["lqr_termina_mais_perto"])
        self.assertFalse(s["lqr_quase_para"])


if __name__ == "__main__":
    unittest.main()
