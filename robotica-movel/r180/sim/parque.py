"""Um parque de obstáculos para pilotar: um mapa de alturas só, com uma cor para cada obstáculo.

O robô começa em (0, 0), olhando para +X. Os tamanhos ficam dentro do que a rede viu no treino.
"""

from dataclasses import dataclass
from math import cos, radians, sin, tan
from xml.etree import ElementTree as ET

import mujoco as mj
import numpy as np

from .legs import leg_xml
from .model import vector

CELL = 0.01
XS, YS = np.arange(-2.5, 3 + CELL / 2, CELL), np.arange(-2.5, 2.5 + CELL / 2, CELL)
TOP = 0.2  # altura máxima do mapa em m
PIXELS = 1024
TILE = 0.25  # m, lado dos quadrados do piso


@dataclass(frozen=True)
class Obstacle:
    name: str
    color: tuple  # RGB de 0 a 255
    x: tuple  # começo e fim em m
    y: tuple
    height: callable  # recebe x e y em m a partir do canto do obstáculo

    def covers(self, x, y):
        return (self.x[0] <= x) & (x <= self.x[1]) & (self.y[0] <= y) & (y <= self.y[1])


def hill(degrees, rise=0.5, flat=0.5):
    """Sobe, anda no alto e desce."""
    slope = tan(radians(degrees))
    return lambda x, y: slope * np.clip(np.minimum(x, 2 * rise + flat - x), 0, rise)


def rough(size, seed=5):
    """As ondas do treino, com comprimentos de 8 a 30 cm, que nascem e morrem aos poucos."""
    rng = np.random.default_rng(seed)
    waves = [(2 * np.pi / rng.uniform(0.08, 0.30), rng.uniform(0, 2 * np.pi), rng.uniform(0, 2 * np.pi))
             for _ in range(20)]

    def height(x, y):
        total = sum(np.sin(k * (x * cos(a) + y * sin(a)) + phase) / k for k, a, phase in waves)
        level = np.clip(0.5 + total / 0.22, 0, 1)  # 0,22 é a distância entre o fundo e o pico destas 20 ondas
        return size * level * np.clip(np.minimum(x, 0.8 - x) / 0.1, 0, 1)

    return height


def bump(size, width=0.08):
    return lambda x, y: size * np.sin(np.pi * np.clip(x / width, 0, 1)) ** 2


def drop(size, rise=0.4):
    """Vindo da partida, de costas para +X, sobe a rampa e cai de uma vez no fim."""
    return lambda x, y: size * np.clip((1.0 - x) / rise, 0, 1)


def plateau(size, rise=0.2, length=0.9):
    return lambda x, y: size * np.clip(np.minimum(x, length - x) / rise, 0, 1)


def sideways(degrees, rise=0.25, length=0.9):
    return lambda x, y: tan(radians(degrees)) * y * np.clip(np.minimum(x, length - x) / rise, 0, 1)


OBSTACLES = (
    Obstacle("rampa de 10 graus", (72, 187, 120), (0.8, 2.3), (-0.4, 0.4), hill(10)),
    Obstacle("rampa de 15 graus", (229, 83, 75), (0.8, 2.3), (0.8, 1.6), hill(15)),
    Obstacle("piso irregular de 10 mm", (190, 142, 92), (0.7, 1.5), (-1.7, -0.8), rough(0.010)),
    Obstacle("piso irregular de 20 mm", (140, 88, 52), (1.6, 2.4), (-1.7, -0.8), rough(0.020)),
    Obstacle("lombada de 4 mm", (250, 224, 110), (-0.78, -0.70), (-0.5, 0.5), bump(0.004)),
    Obstacle("lombada de 8 mm", (245, 197, 66), (-1.18, -1.10), (-0.5, 0.5), bump(0.008)),
    Obstacle("lombada de 12 mm", (224, 160, 30), (-1.58, -1.50), (-0.5, 0.5), bump(0.012)),
    Obstacle("degrau de 30 mm", (240, 128, 50), (-1.6, -0.6), (0.8, 1.6), drop(0.030)),
    Obstacle("meia rampa de 30 mm", (160, 110, 220), (-1.4, -0.5), (-1.15, -0.75), plateau(0.030)),
    Obstacle("piso inclinado de 8 graus", (70, 150, 230), (-2.4, -1.5), (-1.6, -0.8), sideways(8)),
)


def under(x, y):
    """O nome do obstáculo neste ponto."""
    return next((item.name for item in OBSTACLES if item.covers(x, y)), "piso plano")


def heights():
    """Altura em m, uma linha por Y e uma coluna por X."""
    x, y = np.meshgrid(XS, YS)
    ground = np.zeros_like(x)
    for item in OBSTACLES:
        ground = np.where(item.covers(x, y), item.height(x - item.x[0], y - item.y[0]), ground)
    return ground


def paint():
    """A textura do piso: cinza no plano e a cor de cada obstáculo, em quadrados claros e escuros."""
    x, y = np.meshgrid(*(np.linspace(axis[0], axis[-1], PIXELS) for axis in (XS, YS)))
    image = np.full((PIXELS, PIXELS, 3), (92, 102, 116), float)
    for item in OBSTACLES:
        image[item.covers(x, y)] = item.color
    dark = (np.floor(x / TILE) + np.floor(y / TILE)) % 2 == 1
    image[dark] *= 0.8
    return image.astype(np.uint8)


def park_xml(cad=False):
    """O piso vira o mapa de alturas. Em volta, um plano 2 mm abaixo, para o parque não ter abismo."""
    root = ET.fromstring(leg_xml(cad))
    assets, world = root.find("asset"), root.find("worldbody")
    ET.SubElement(assets, "hfield", name="park", nrow=str(len(YS)), ncol=str(len(XS)),
                  size=vector([(XS[-1] - XS[0]) / 2, (YS[-1] - YS[0]) / 2, TOP, 0.05]))
    ET.SubElement(assets, "texture", name="park", type="2d", builtin="flat", width=str(PIXELS), height=str(PIXELS))
    ET.SubElement(assets, "material", name="park", texture="park", texrepeat="1 1", specular="0.1")
    floor = root.find(".//geom[@name='floor']")
    ground = ET.SubElement(world, "geom", {**floor.attrib, "name": "park", "type": "hfield", "hfield": "park",
                                           "material": "park"})
    ground.set("pos", vector([(XS[0] + XS[-1]) / 2, (YS[0] + YS[-1]) / 2, 0]))
    del ground.attrib["size"]
    floor.set("pos", "0 0 -0.002")
    return ET.tostring(root, encoding="unicode")


def park_model(cad=False):
    model = mj.MjModel.from_xml_string(park_xml(cad))
    model.hfield_data[:] = (heights() / TOP).ravel()
    texture = model.texture("park")
    start = int(model.tex_adr[texture.id])
    model.tex_data[start:start + 3 * PIXELS**2] = paint()[::-1].ravel()  # a imagem começa por cima, em +Y
    return model
