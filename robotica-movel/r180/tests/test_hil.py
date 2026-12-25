import shutil
import socket
import threading
import unittest

import numpy as np

from sim.body_bench import controller
from sim.export_c import PID, classic_header, finalist, header, robot_header
from sim.hil import inside, scenario, trial
from sim.imu_exam import LQR
from sim.legs import LONG, SHORT
from sim.pilotar import DEAD, PUSHES, Drive, Pilot, soften
from sim.placa import STEP, Local, Wifi, frame, parse
from sim.rl_env import LIMIT

INPUTS = np.random.default_rng(0).normal(0, 1, (300, 296)).astype(np.float32)


def quiet(script):
    """No lugar do painel: chama script a cada decisão e não manda nada pela rede."""
    class Quiet:
        falls = [0] * 3

        def __call__(self, *args):
            script(*args)

        def commands(self):
            return []

    return Quiet()


def weaker(data):
    """Os clássicos com outro ganho na integral do LQR."""
    return data["classicos_dados.h"].replace("#define LQR_KI ", "#define LQR_KI 0.5f * ")


class FrameTest(unittest.TestCase):
    def test_frame_survives_noise_and_arrives_in_pieces(self):
        message = frame(STEP, b"abc")
        found, rest = parse(b"boot\xa5" + message[:4])
        self.assertIsNone(found)
        found, rest = parse(rest + message[4:] + b"resto")
        self.assertEqual((found, rest), ((STEP, b"abc"), b"resto"))

    def test_damaged_frame_is_ignored(self):
        broken = bytearray(frame(STEP, b"abc"))
        broken[5] ^= 1
        found, _ = parse(bytes(broken) + frame(STEP, b"xyz"))
        self.assertEqual(found, (STEP, b"xyz"))


class PilotTest(unittest.TestCase):
    def test_wish_arrives_after_the_look_ahead_and_with_the_training_ramp(self):
        pilot = Pilot()
        pilot.wish.speed = 1.0
        for _ in range(pilot.ROWS - 1):
            pilot.advance()
        self.assertEqual(pilot.rows[0][3], 0)
        pilot.advance()
        self.assertAlmostEqual(pilot.rows[0][3], 0.5 * 0.008)
        for _ in range(200):
            pilot.advance()
        self.assertAlmostEqual(pilot.rows[0][3], 0.25)

    def test_legs_stay_in_range(self):
        pilot = Pilot()
        for legs, limit in ((1, LONG), (-1, SHORT)):
            pilot.wish.legs = legs
            for _ in range(400):
                pilot.advance()
            self.assertAlmostEqual(pilot.rows[0][5], limit)

    def test_stick_has_no_step_at_the_dead_zone(self):
        self.assertEqual(soften(DEAD), 0)
        self.assertAlmostEqual(soften(DEAD + 0.01), 0.01 / (1 - DEAD))
        self.assertAlmostEqual(soften(-1), -1)


@unittest.skipUnless(shutil.which("cc"), "sem compilador C")
class ControllerTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        # Em pasta temporária: estes passos vêm de ruído e não devem chegar à placa
        cls.data = {"rede_dados.h": header(finalist(INPUTS)), "controle_dados.h": robot_header(),
                    "classicos_dados.h": classic_header()}
        cls.board = Local(cls.data)

    @classmethod
    def tearDownClass(cls):
        cls.board.close()

    def test_c_builds_the_same_inputs_as_the_training(self):
        for scene, seed in (("plano", 3), ("rampa", 4), ("lateral", 6)):
            env, options = scenario(scene, seed)
            seen, _ = env.reset(seed=seed, options=options)
            reply = self.board.start(env.readings[-1], env.request(), env.command[0])
            for _ in range(400):
                np.testing.assert_allclose(self.board.inputs(), seen, atol=0.01, err_msg=scene)
                reply = env.obey(self.board, reply)
                seen, _, fell, _, _ = env.outcome
                self.assertFalse(fell)

    def test_c_classics_act_like_the_python_ones_of_the_exams(self):
        """Mesmos sensores, decisão a decisão, a cada 4 ms."""
        for choice, name in ((1, LQR), (2, PID)):
            for scene, seed in (("plano", 3), ("rampa", 4)):
                env, options = scenario(scene, seed)
                env.reset(seed=seed, options=options)
                python, wrong = controller(name)(env), []
                move = env._actuate

                def compare(action):
                    wrong.append(np.abs(np.clip(python(env), -1, 1) - action).max())
                    move(action)

                env._actuate, self.board.choice = compare, choice
                self.addCleanup(setattr, self.board, "choice", 0)
                reply = self.board.start(env.readings[-1], env.request(), env.command[0])
                for _ in range(300):
                    self.assertEqual(reply.controller, choice)
                    reply = env.obey(self.board, reply)
                    if env.outcome[2] or reply.halt:  # o PID tomba nesta rampa, e a segurança corta antes do fim
                        break
                self.assertGreater(len(wrong), 200, (name, scene))
                self.assertLess(max(wrong), 0.01, (name, scene))

    def test_controllers_can_change_while_the_robot_moves(self):
        env, options = scenario("plano", 3)
        env.reset(seed=3, options=options)
        self.addCleanup(setattr, self.board, "choice", 0)
        reply = self.board.start(env.readings[-1], env.request(), env.command[0])
        for step in range(900):
            self.board.choice = step // 60 % 3
            reply = env.obey(self.board, reply)
            self.assertEqual(reply.controller, self.board.choice)
            self.assertFalse(env.outcome[2], step)

    def test_middle_reading_only_exists_for_the_classics_and_once_per_step(self):
        env, options = scenario("plano", 3)
        env.reset(seed=3, options=options)
        reading, request = env.readings[-1], env.request()
        self.addCleanup(setattr, self.board, "choice", 0)
        self.board.start(reading, request, env.command[0])
        with self.assertRaises(RuntimeError):
            self.board.half(reading)
        self.board.choice = 1
        self.board.start(reading, request, env.command[0])
        first = self.board.half(reading)
        self.board.step -= 1  # a resposta se perdeu: repetir não anda de novo
        np.testing.assert_array_equal(first.torque, self.board.half(reading).torque)
        with self.assertRaises(RuntimeError):
            self.board.half(reading)

    def test_shown_parts_add_up_to_the_action(self):
        weight, bias = finalist(INPUTS).weights[2]
        self.addCleanup(setattr, self.board, "choice", 0)
        for choice in range(3):
            env, options = scenario("plano", 4)
            env.reset(seed=4, options=options)
            self.board.choice = choice
            reply = self.board.start(env.readings[-1], env.request(), env.command[0])
            for _ in range(200):
                reply = env.obey(self.board, reply)
                parts, common = self.board.classic(), LIMIT * reply.action[0]
                if choice == 0:
                    action = np.clip(weight @ self.board.neurons()[1] + bias, -1, 1)
                    np.testing.assert_allclose(action, reply.action, atol=1e-3)
                else:
                    total = np.clip(parts[5:9].sum(), -LIMIT, LIMIT) + parts[9] if choice == 1 else parts[8:].sum()
                    self.assertAlmostEqual(float(np.clip(total, -LIMIT, LIMIT)), common, places=6)
            self.assertEqual(np.abs(parts).max() > 0, choice > 0)

    def test_mirror_follows_the_board_and_tells_when_it_is_another_one(self):
        for data, same in ((self.data, True), (dict(self.data, **{"classicos_dados.h": weaker(self.data)}), False)):
            board, mirror = Local(self.data), Local(data)
            self.addCleanup(board.close)
            self.addCleanup(mirror.close)
            board.mirror = mirror
            env, options = scenario("plano", 3)
            env.reset(seed=3, options=options)
            reply = board.start(env.readings[-1], env.request(), env.command[0])
            seen = {}
            for step in range(240):
                board.choice = step // 80
                reply = env.obey(board, reply)
                self.assertEqual(mirror.last.step, reply.step)
                seen[board.choice] = seen.get(board.choice, True) and np.allclose(mirror.last.action, reply.action)
            self.assertEqual(list(seen.values()), [True, same, True])

    def test_dashboard_sees_inside_only_while_someone_decides(self):
        env, options = scenario("plano", 3)
        env.reset(seed=3, options=options)
        reply = self.board.start(env.readings[-1], env.request(), env.command[0])
        shown = inside(self.board, reply)
        self.assertEqual((len(shown["entrada"]), [len(row) for row in shown["camadas"]]), (296, [256, 256]))
        self.assertLessEqual(max(map(abs, sum(shown["camadas"], shown["entrada"]))), 9)
        self.assertIsNone(inside(self.board, reply._replace(halt=1)))
        self.assertIsNone(inside(self.board, reply._replace(controller=None)))
        far = Wifi("127.0.0.1")
        self.addCleanup(far.close)
        self.assertIsNone(inside(far, reply))

    def test_unknown_controller_gets_no_answer(self):
        env, options = scenario("plano", 3)
        env.reset(seed=3, options=options)
        self.addCleanup(setattr, self.board, "choice", 0)
        self.board.choice = 9
        with self.assertRaises(TimeoutError):
            self.board.start(env.readings[-1], env.request(), env.command[0])

    def test_repeated_step_returns_the_same_answer_and_a_skipped_one_fails(self):
        env, options = scenario("plano", 3)
        env.reset(seed=3, options=options)
        reading, request = env.readings[-1], env.request()
        self.board.start(reading, request, env.command[0])
        first = self.board.advance([reading, reading], request)
        self.board.step -= 1  # como se a resposta tivesse se perdido
        again = self.board.advance([reading, reading], request)
        np.testing.assert_array_equal(first.torque, again.torque)
        np.testing.assert_array_equal(first.servo, again.servo)
        self.board.step += 1
        with self.assertRaises(RuntimeError):
            self.board.advance([reading, reading], request)

    def test_same_trial_through_the_network(self):
        """Um servidor UDP no lugar da placa, com o mesmo C atrás dele."""
        server = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        server.bind(("127.0.0.1", 0))
        server.settimeout(0.2)
        stop, remote = threading.Event(), Local(self.data)

        def serve():
            while not stop.is_set():
                try:
                    message, origin = server.recvfrom(512)
                except TimeoutError:
                    continue
                remote._send(message)
                server.sendto(remote._receive(), origin)

        task = threading.Thread(target=serve)
        task.start()
        board = Wifi("127.0.0.1", server.getsockname()[1])
        try:
            self.assertEqual(trial(board, "plano", 3), trial(self.board, "plano", 3))
        finally:
            stop.set()
            task.join()
            for item in (board, remote, server):
                item.close()

    def test_simulation_goes_on_without_the_board_and_recovers(self):
        """Cabo solto: o robô cai sem controlador, a queda não conta para ninguém e a placa reassume ao voltar."""
        class Unplugged(Local):
            plugged = True

            def _send(self, message):
                if not self.plugged:
                    raise OSError("cabo solto")
                super()._send(message)

        board = Unplugged(self.data)
        self.addCleanup(board.close)
        board.choice, seen = 1, []
        drive = Drive(board, "plano", fast=True)
        self.addCleanup(drive.panel.line.close)

        def script(env, reply, *_):
            seen.append((reply.controller, env.fallen(), drive.attempt))
            missing = sum(controller is None for controller, *_ in seen)
            board.plugged = len(seen) < 100 or missing > 400
            if drive.attempt == 2 and len(seen) > 900 + missing:
                drive.stop.set()

        drive.panel = quiet(script)
        drive.run()
        self.assertIsNone(drive.error)
        alone = [fallen for controller, fallen, _ in seen if controller is None]
        self.assertGreater(len(alone), 400)
        self.assertTrue(alone[-1])
        self.assertEqual(drive.panel.falls, [0, 0, 0])
        self.assertEqual(seen[-1], (1, False, 2))  # o mesmo LQR, em pé, na tentativa seguinte

    def test_dashboard_commands_reach_the_pilot_and_noise_does_not(self):
        drive = Drive(self.board, fast=True)
        self.addCleanup(drive.panel.line.close)
        remote = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        self.addCleanup(remote.close)
        for word in ("PID", "empurra", "recomeça", "qualquer coisa"):
            remote.sendto(word.encode(), drive.panel.line.getsockname())
        remote.sendto(b"\xff\xfe", drive.panel.line.getsockname())
        for word in drive.panel.commands():
            drive.heed(word)
        self.assertEqual((drive.wish.controller, drive.wish.push, drive.wish.restart), (2, PUSHES["empurra"], True))
        self.assertEqual(drive.panel.line.getsockname()[0], "127.0.0.1")

    def test_driven_robot_follows_the_pilot_and_survives_a_push(self):
        drive = Drive(self.board, "plano", fast=True)
        self.addCleanup(drive.panel.line.close)
        steps = 0

        def script(env, *_):
            nonlocal steps
            steps += 1
            drive.wish.speed, drive.wish.turn = float(steps < 300), float(200 < steps < 400) / 2
            if steps == 600:
                drive.wish.push = (2.0, 0.0)
            if steps == 1000:
                drive.stop.set()

        drive.panel = quiet(script)
        drive.run()
        self.assertIsNone(drive.error)
        now = drive.look()
        self.assertFalse(now.fell)
        self.assertGreater(np.hypot(*now.target[:2]), 0.4)
        self.assertLess(np.hypot(*(now.pose[:2] - now.target[:2])), 0.05)


if __name__ == "__main__":
    unittest.main()
