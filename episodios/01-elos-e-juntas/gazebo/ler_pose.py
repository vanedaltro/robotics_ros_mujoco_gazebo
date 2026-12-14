"""Lê ângulos efetivamente publicados e calcula a ponta; não mede a ponta no Gazebo."""
from math import degrees
from pathlib import Path
import sys
import time

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "python"))
from arm import ponta

import rclpy
from rclpy.qos import qos_profile_sensor_data
from sensor_msgs.msg import JointState


def main():
    rclpy.init()
    node = rclpy.create_node("ler_braco_2r")
    received = []

    def ler(msg):
        qs = dict(zip(msg.name, msg.position))
        if {"ombro", "cotovelo"} <= qs.keys():
            received.append([qs["ombro"], qs["cotovelo"]])

    sub = node.create_subscription(JointState, "/braco/juntas", ler, qos_profile_sensor_data)
    try:
        fim = time.monotonic() + 5
        while not received and rclpy.ok() and time.monotonic() < fim:
            rclpy.spin_once(node, timeout_sec=0.2)
        if not received:
            raise SystemExit("Sem leituras: confira o bridge e se a simulação está rodando.")
        a, b = received[0]
        x, y = ponta(a, b)
        print(f"Juntas lidas: {degrees(a):.2f}°, {degrees(b):.2f}°")
        print(f"Ponta calculada pelas juntas: ({x:.5f}, {y:.5f}) m")
    finally:
        node.destroy_subscription(sub)
        node.destroy_node()
        rclpy.shutdown()


if __name__ == "__main__":
    main()
