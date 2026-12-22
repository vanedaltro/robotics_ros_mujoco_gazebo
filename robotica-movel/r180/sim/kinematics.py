"""Leituras do estado que valem para qualquer rumo do robô."""
import numpy as np


def pitch(data):
    """Inclinação do tronco em rad, positiva para a frente do robô, não para +X do mundo."""
    rot = data.body("trunk").xmat.reshape(3, 3)
    return np.arctan2(-rot[2, 0], np.hypot(rot[0, 0], rot[1, 0]))


def axle_position(data):
    """Ponto médio do eixo das rodas no mundo, em m."""
    return (data.body("wheel_left").xpos + data.body("wheel_right").xpos) / 2


def forward_speed(data, height):
    """Velocidade do eixo na direção para onde o robô aponta, em m/s. Supõe roll pequeno."""
    rot = data.body("trunk").xmat.reshape(3, 3)
    heading = rot[:2, 0] / np.hypot(*rot[:2, 0])
    return heading @ data.qvel[:2] - height * np.cos(pitch(data)) * data.qvel[4]
