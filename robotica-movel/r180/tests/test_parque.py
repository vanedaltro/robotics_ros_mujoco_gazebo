import shutil
import unittest

import mujoco as mj
import numpy as np

from sim.export_c import classic_header, finalist, header, robot_header
from sim.parque import OBSTACLES, PIXELS, TOP, XS, YS, heights, paint, park_model, under
from sim.pilotar import DECISION, PARK, WORLDS, Drive
from sim.placa import Local


class ParkTest(unittest.TestCase):
    def test_heights_fit_the_map_and_the_start_is_flat(self):
        ground = heights()
        x, y = np.meshgrid(XS, YS)
        self.assertGreaterEqual(ground.min(), 0)
        self.assertLess(ground.max(), TOP)
        self.assertEqual(ground[np.hypot(x, y) < 0.45].max(), 0)

    def test_obstacles_do_not_overlap(self):
        x, y = np.meshgrid(XS, YS)
        self.assertLessEqual(sum(item.covers(x, y).astype(int) for item in OBSTACLES).max(), 1)

    def test_each_obstacle_has_its_own_color_where_it_is(self):
        self.assertEqual(len({item.color for item in OBSTACLES}), len(OBSTACLES))
        image = paint()
        for item in OBSTACLES:
            x, y = np.mean(item.x), np.mean(item.y)
            row = round((y - YS[0]) / (YS[-1] - YS[0]) * (PIXELS - 1))
            column = round((x - XS[0]) / (XS[-1] - XS[0]) * (PIXELS - 1))
            share = image[row, column] / np.array(item.color)
            self.assertLess(np.ptp(share), 0.03, item.name)
            self.assertEqual(under(x, y), item.name)

    def test_simulated_ground_has_the_drawn_height(self):
        model = park_model()
        data = mj.MjData(model)
        mj.mj_forward(model, data)
        ground = heights()
        # Fora das linhas da malha, onde o raio do MuJoCo às vezes passa direto
        for x, y in ((1.303, 0.004), (1.303, 1.204), (-1.503, 1.204), (-1.003, -0.954)):
            hit = np.zeros(1, np.int32)
            far = mj.mj_ray(model, data, [x, y, 1.0], [0, 0, -1.0], None, 1, -1, hit)
            expected = ground[round((y - YS[0]) / 0.01), round((x - XS[0]) / 0.01)]
            self.assertAlmostEqual(1.0 - far, expected, delta=0.0015)

    def test_colors_are_drawn_over_the_right_obstacle(self):
        """Pegou a pintura espelhada: a cor da rampa estava em cima do piso irregular."""
        model = park_model()
        data, camera = mj.MjData(model), mj.MjvCamera()
        mj.mj_forward(model, data)
        camera.distance, camera.elevation, camera.azimuth = 0.6, -90, 90
        with mj.Renderer(model, 60, 60) as renderer:
            for item in OBSTACLES:
                x, y = np.mean(item.x), np.mean(item.y)
                camera.lookat[:] = x, y, heights()[round((y - YS[0]) / 0.01), round((x - XS[0]) / 0.01)]
                renderer.update_scene(data, camera)
                seen = renderer.render()[28:32, 28:32].mean((0, 1))
                color = np.array(item.color, float)
                match = seen @ color / np.linalg.norm(seen) / np.linalg.norm(color)
                self.assertGreater(match, 0.99, item.name)


@unittest.skipUnless(shutil.which("cc"), "sem compilador C")
class CrossingTest(unittest.TestCase):
    """Só prova que o caminho funciona de ponta a ponta. Quem mede a rede são as provas."""

    def test_robot_crosses_the_first_ramp(self):
        inputs = np.random.default_rng(0).normal(0, 1, (300, 296)).astype(np.float32)
        board = Local({"rede_dados.h": header(finalist(inputs)), "controle_dados.h": robot_header(),
                       "classicos_dados.h": classic_header()})
        self.addCleanup(board.close)
        drive, places = Drive(board, PARK, fast=True), []
        self.addCleanup(drive.panel.line.close)

        def script(env, *_):
            drive.wish.speed = 1.0
            places.append(drive.place(*env.true_pose()[:2]))
            if len(places) * DECISION > 12:
                drive.stop.set()

        drive.panel = type("Quiet", (), {"falls": [0] * 3, "late": 0, "__call__": lambda self, *a: script(*a)})()
        drive.trial()
        self.assertIn(PARK, WORLDS)
        self.assertFalse(drive.look().fell)
        self.assertIn(OBSTACLES[0].name, places)
        self.assertGreater(drive.look().pose[0], OBSTACLES[0].x[1])


if __name__ == "__main__":
    unittest.main()
