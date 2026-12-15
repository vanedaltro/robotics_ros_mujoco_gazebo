import unittest
from replay import Gate, trace

class TestGate(unittest.TestCase):
    def test_boot(self):
        self.assertEqual(Gate().output(0), ("espera", 0.0, 0))
    def test_hand_calculation(self):
        g = Gate()
        self.assertTrue(g.accept(100, 9, .10, .20))
        state, torque, duty = g.output(100)
        self.assertEqual((state, duty), ("ativo", 323))
        self.assertAlmostEqual(torque, 0.189244588762)
    def test_boundary_and_recovery(self):
        g = Gate()
        g.accept(100, 9, .10, .20)
        self.assertEqual(g.output(179)[0], "ativo")
        self.assertEqual(g.output(180), ("vencido", 0.0, 0))
        self.assertTrue(g.accept(260, 11, .25, .20))
        state, torque, duty = g.output(260)
        self.assertEqual((state, duty), ("ativo", 260))
        self.assertLess(torque, 0)
    def test_duplicate_nan_and_out_of_order(self):
        g = Gate()
        g.accept(100, 9, .10, .20)
        for t,seq,q,w in [(130,9,1,0),(140,8,1,0),(99,10,1,0),(150,10,float('nan'),0),(160,10,0,float('inf')),(170,10,4,0)]:
            self.assertFalse(g.accept(t,seq,q,w))
        self.assertEqual(g.received, 100)
        self.assertEqual(g.output(180)[0], "vencido")
    def test_clamps_both_signs(self):
        g = Gate()
        for seq, q, u in [(1,-.5,.6),(2,.9,-.6)]:
            g.accept(seq,seq,q,0)
            self.assertEqual(g.output(seq), ("ativo", u, 1023))
    def test_trace(self):
        rows={row[0]:row[1:] for row in trace()}
        self.assertEqual(len(rows),43)
        self.assertEqual(rows[130][0], "rejeitado")
        self.assertEqual(rows[200][0], "rejeitado")
        self.assertEqual(rows[370][-1], 0)

if __name__ == "__main__":
    unittest.main()
