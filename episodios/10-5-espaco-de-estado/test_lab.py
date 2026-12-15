import unittest
import numpy as np
from lab import *

class LabTest(unittest.TestCase):
    def test_hand(self):
        np.testing.assert_allclose(linear(np.zeros(2), .09), [.001,.1], atol=1e-12)
    def test_local_state_derivatives(self):
        h=1e-5
        fn=lambda x,u: nonlinear(x,u)
        for k,e in enumerate(np.eye(2)):
            np.testing.assert_allclose((fn(h*e,0)-fn(-h*e,0))/(2*h),A[:,k],atol=1e-9)
        z=np.zeros(2)
        np.testing.assert_allclose((fn(z,h)-fn(z,-h))/(2*h),B[:,0],atol=1e-9)
    def test_2r_jacobian(self):
        h=1e-6
        for q in (Q0, np.zeros(2), np.array([.7,1.4])):
            for i,e in enumerate(np.eye(2)):
                np.testing.assert_allclose((fk(q+h*e)-fk(q-h*e))/(2*h),jac(q)[:,i],atol=1e-9)
    def test_linear_error_growth(self):
        near=run([.02,0.],0.)
        far=run([.6,0.],0.)
        self.assertLess(np.max(abs(near[:,0,0]-near[:,1,0])), .003)
        self.assertGreater(np.max(abs(far[:,0,0]-far[:,1,0])), .3)
    def test_state_feedback(self):
        np.testing.assert_allclose(linear([0.,0.],0.),0.)
        self.assertLess(np.max(abs(np.linalg.eigvals(A-B@np.array([[1.,.12]])))),1.)
        self.assertLess(abs(run([.02,0],0.,200,feedback=True)[-1,0,0]),1e-5)
    def test_small_vs_large_geometric_error(self):
        self.assertLess(fixture()[2],.02)
        self.assertGreater(fixture()[3],50.)

if __name__=="__main__":
    unittest.main()
