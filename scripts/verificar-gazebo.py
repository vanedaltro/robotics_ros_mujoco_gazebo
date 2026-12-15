#!/usr/bin/env python3
"""Smoke test da integração Jazzy/Harmonic, sem GUI ou hardware.

Execute com o Python da própria instalação ROS 2:
    python3 scripts/verificar-gazebo.py 01
    python3 scripts/verificar-gazebo.py 12
"""
import argparse
from collections import deque
from contextlib import ExitStack
import math
import os
from pathlib import Path
import signal
import subprocess
import tempfile
import time

import rclpy
from rclpy.qos import DurabilityPolicy, QoSProfile, qos_profile_sensor_data
from rosgraph_msgs.msg import Clock
from sensor_msgs.msg import JointState
from std_msgs.msg import Float64, Float64MultiArray, String

ROOT = Path(__file__).resolve().parents[1]


class Bench:
    def __init__(self, cleanup, node, directory, logs):
        self.cleanup, self.node, self.directory, self.logs = cleanup, node, directory, logs

    def start(self, name, *args):
        output = self.cleanup.enter_context((self.logs / (name + ".log")).open("w"))
        process = subprocess.Popen(args, stdout=output, stderr=subprocess.STDOUT,
                                   cwd=self.directory, start_new_session=True)

        def stop():
            # O CLI pode iniciar um segundo processo. Encerre só o grupo deste ensaio.
            try:
                os.killpg(process.pid, signal.SIGTERM)
            except ProcessLookupError:
                pass
            try:
                process.wait(timeout=5)
            except subprocess.TimeoutExpired:
                os.killpg(process.pid, signal.SIGKILL)
                process.wait()

        self.cleanup.callback(stop)
        return process

    def run(self, *args, timeout=24):
        proc = subprocess.run(args, cwd=self.directory, text=True, capture_output=True,
                              timeout=timeout, check=False)
        if proc.returncode:
            raise RuntimeError(f"{' '.join(args)}\n{proc.stdout}\n{proc.stderr}")
        return proc.stdout

    def wait(self, condition, label, timeout=15, work=None):
        until = time.monotonic() + timeout
        while time.monotonic() < until:
            if work:
                work()
            rclpy.spin_once(self.node, timeout_sec=0.05)
            if condition():
                return
        raise TimeoutError(label)

    def gz_topic(self, condition, label):
        end = time.monotonic() + 20
        while time.monotonic() < end:
            topics = self.run("gz", "topic", "-l", timeout=8).splitlines()
            match = next((topic for topic in topics if condition(topic)), None)
            if match is not None:
                return match
            time.sleep(0.2)
        raise TimeoutError(label)


def kinematics(bench):
    bench.start("gazebo", "gz", "sim", "-s", "-r", "gazebo/world.sdf")
    bench.gz_topic(lambda x: x == "/braco/juntas", "sem publicação Gazebo das juntas")
    bench.start("bridge", "ros2", "run", "ros_gz_bridge", "parameter_bridge",
                "--ros-args", "-p", f"config_file:={bench.directory / 'gazebo/bridge.yaml'}")
    states = deque(maxlen=3)

    def collect(msg):
        received = dict(zip(msg.name, msg.position))
        if {"ombro", "cotovelo"} <= received.keys():
            states.append((received["ombro"], received["cotovelo"]))

    bench.node.create_subscription(JointState, "/braco/juntas", collect,
                                   qos_profile_sensor_data)
    pubs = [bench.node.create_publisher(Float64, "/braco/" + joint, 10)
            for joint in ("ombro", "cotovelo")]
    pose = (0.0, math.pi / 2)

    def issue():
        for pub, angle in zip(pubs, pose):
            pub.publish(Float64(data=angle))

    def settled():
        return len(states) == 3 and all(
            all(abs(measured - requested) < .015 for measured, requested in zip(s, pose))
            for s in states
        )

    bench.wait(settled, "juntas não alcançaram a pose em Gazebo + ROS 2", work=issue)
    q1, q2 = states[-1]
    x = .30 * math.cos(q1) + .20 * math.cos(q1 + q2)
    y = .30 * math.sin(q1) + .20 * math.sin(q1 + q2)
    if math.hypot(x - .30, y - .20) > .012:
        raise ValueError("ponta pela cinemática fora da tolerância")
    print(f"EP01: juntas via bridge: {q1:.5f}, {q2:.5f} rad; ponta calculada: ({x:.5f}, {y:.5f}) m")


def watchdog(bench):
    model = bench.logs / "braco.urdf"
    model.write_text(bench.run(
        "ros2", "run", "xacro", "xacro", "gazebo/braco.urdf.xacro",
        f"controllers_file:={bench.directory / 'gazebo/controllers.yaml'}"),
        encoding="utf-8")
    bench.start("gazebo", "gz", "sim", "-s", "-r", "gazebo/bancada.sdf")
    source = bench.gz_topic(lambda x: x in ("/clock", "/world/bancada/clock"),
                            "sem relógio Gazebo")
    bridge = ["ros2", "run", "ros_gz_bridge", "parameter_bridge",
              f"{source}@rosgraph_msgs/msg/Clock[gz.msgs.Clock"]
    if source != "/clock":
        bridge += ["--ros-args", "-r", f"{source}:=/clock"]
    bench.start("bridge", *bridge)
    clocks, joints, effort = deque(maxlen=64), deque(maxlen=64), deque(maxlen=64)
    bench.node.create_subscription(
        Clock, "/clock", lambda m: clocks.append(m.clock.sec * 10**9 + m.clock.nanosec),
        qos_profile_sensor_data)

    def joint(msg):
        if msg.name == ["ombro"] and len(msg.position) == len(msg.velocity) == 1:
            if all(map(math.isfinite, msg.position + msg.velocity)):
                joints.append(msg.position[0])

    def command(msg):
        if len(msg.data) == 1:
            effort.append(msg.data[0])

    bench.node.create_subscription(JointState, "/joint_states", joint, qos_profile_sensor_data)
    bench.node.create_subscription(Float64MultiArray, "/esforco/commands", command,
                                   qos_profile_sensor_data)
    bench.wait(lambda: len(set(clocks)) >= 2, "relógio ROS não avançou")
    # Jazzy recebe o URDF de /robot_description. Mantenha a última mensagem
    # disponível quando o Controller Manager nascer dentro do Gazebo.
    description = bench.node.create_publisher(
        String, "/robot_description",
        QoSProfile(depth=1, durability=DurabilityPolicy.TRANSIENT_LOCAL))
    description.publish(String(data=model.read_text(encoding="utf-8")))
    bench.run("ros2", "run", "ros_gz_sim", "create", "-world", "bancada",
              "-name", "braco", "-file", str(model))
    for controller in ("joint_state_broadcaster", "esforco"):
        bench.run("ros2", "run", "controller_manager", "spawner", controller,
                  "-c", "/controller_manager", "--controller-manager-timeout", "20", timeout=35)
    bench.wait(lambda: bool(joints), "sem estado publicado do ombro")
    controller_process = bench.start("controle", os.sys.executable, "ros_node.py", "--ros-args",
                "-p", "use_sim_time:=true")

    def tracked():
        return len(effort) >= 3 and all(
            math.isfinite(u) and 1e-4 < abs(u) <= .600001 for u in list(effort)[-3:]
        )

    bench.wait(tracked, "nó de controle não publicou esforço válido")
    peak = max(abs(u) for u in effort)

    def pause(value):
        result = bench.run("gz", "service", "-s", "/world/bancada/control", "--reqtype",
                           "gz.msgs.WorldControl", "--reptype", "gz.msgs.Boolean",
                           "--timeout", "3000", "--req", f"pause: {str(value).lower()}")
        if "data: true" not in result:
            raise RuntimeError(f"pause={value} não aceito: {result}")

    pause(True)
    effort.clear()
    bench.wait(lambda: len(effort) >= 3 and all(u == 0 for u in list(effort)[-3:])
               and "modo=stale" in (bench.logs / "controle.log").read_text(),
               "watchdog não zerou o comando após a pausa", timeout=4)
    if controller_process.poll() is not None:
        raise RuntimeError("o nó de controle encerrou durante a pausa")
    pause(False)
    effort.clear()
    bench.wait(tracked, "controlador não voltou a publicar esforço após retomar")
    if not math.isfinite(peak) or peak > .600001:
        raise ValueError(f"esforço fora do limite: {peak}")
    print(f"EP12: /clock, juntas e esforço ativos; pico {peak:.6f} N·m; zero na pausa e retorno após retomar.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("episodio", choices=("01", "12"))
    parser.add_argument("--logs", type=Path, help="Pasta para preservar os logs dos processos.")
    args = parser.parse_args()
    os.environ.setdefault("GZ_PARTITION", f"robotica-teste-{os.getpid()}")
    os.environ.setdefault("ROS_DOMAIN_ID", str(40 + os.getpid() % 50))
    os.environ.setdefault("ROS_AUTOMATIC_DISCOVERY_RANGE", "LOCALHOST")
    directory = next((ROOT / "episodios").glob(args.episodio + "-*"))
    logs = (args.logs or Path(tempfile.mkdtemp(prefix=f"robotica-gazebo-{args.episodio}-"))).resolve()
    logs.mkdir(parents=True, exist_ok=True)
    print(f"Logs: {logs}", flush=True)
    rclpy.init(args=[])
    with ExitStack() as cleanup:
        cleanup.callback(rclpy.try_shutdown)
        node = rclpy.create_node(f"verificar_ep{args.episodio}")
        cleanup.callback(node.destroy_node)
        bench = Bench(cleanup, node, directory, logs)
        {"01": kinematics, "12": watchdog}[args.episodio](bench)


if __name__ == "__main__":
    main()
