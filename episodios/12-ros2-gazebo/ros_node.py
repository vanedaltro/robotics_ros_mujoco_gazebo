"""Adaptador ROS 2 Jazzy para o simulador; valide o hardware separado."""
import time

import rclpy
from rclpy.clock import Clock, ClockType
from rclpy.node import Node
from rclpy.qos import qos_profile_sensor_data
from sensor_msgs.msg import JointState
from std_msgs.msg import Float64MultiArray

from control import Gate, Sample, read_joint


class ArmBridge(Node):
    def __init__(self):
        super().__init__("braco_pd")
        self.gate = Gate()
        self.state = None
        self.pub = self.create_publisher(Float64MultiArray, "/esforco/commands", 1)
        self.sub = self.create_subscription(JointState, "/joint_states", self.on_sample, qos_profile_sensor_data)
        # Não depende de /clock para disparar o watchdog durante pausa.
        self.steady = Clock(clock_type=ClockType.STEADY_TIME)
        self.timer = self.create_timer(.01, self.tick, clock=self.steady)

    def on_sample(self, msg):
        values = read_joint(msg.name, msg.position, msg.velocity)
        if values is None:
            return
        hdr = msg.header.stamp
        stamp = hdr.sec * 1_000_000_000 + hdr.nanosec
        self.gate.accept(Sample(stamp,time.monotonic_ns(),*values),self.get_clock().now().nanoseconds)

    def tick(self):
        state, u = self.gate.command(time.monotonic_ns(), self.get_clock().now().nanoseconds)
        msg = Float64MultiArray(data=[u])
        self.pub.publish(msg)
        if state != self.state:
            self.get_logger().info(f"modo={state}, torque={u:+.6f} N·m")
            self.state = state


def main():
    rclpy.init()
    n = ArmBridge()
    try:
        rclpy.spin(n)
    except KeyboardInterrupt:
        pass
    finally:
        n.destroy_node()
        if rclpy.ok():
            rclpy.shutdown()


if __name__=="__main__": main()
