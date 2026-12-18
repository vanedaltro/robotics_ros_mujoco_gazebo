"""Gera o mundo Gazebo Harmonic da bancada sagital (só biblioteca padrão)."""
from math import pi
from pathlib import Path
import sys

# (nome, massa kg, y m, z m relativo ao eixo, dimensões x/y/z m, cor RGB)
PECAS = (
    ("tronco", 1.4, 0, .24, (.16, .20, .10), ".21 .47 .78"),
    *(
        (f"{p}_{lado}", m, y, z, (a, a, .12), cor)
        for lado, y in (("e", .13), ("d", -.13))
        for p, m, z, a, cor in (
            ("coxa", .15, .18, .04, ".18 .77 .67"),
            ("canela", .12, .06, .035, ".98 .61 .26"),
        )
    )
)
MASSA_RODA = .12
RAIO = .05
LARGURA_RODA = .036
MASSA_GUIA = .001  # DART requer massa e inércia não nulas.
INCLINACAO = .05


def inercia(m, ax, ay, az, z=0):
    return f"""<inertial><pose>0 0 {z} 0 0 0</pose><mass>{m}</mass>
      <inertia><ixx>{ax}</ixx><iyy>{ay}</iyy><izz>{az}</izz></inertia></inertial>"""


def visual_colisao(n, g, pose, cor):
    return f"""
      <collision name="{n}-colisao"><pose>{pose}</pose><geometry>{g}</geometry>
        <surface><friction><ode><mu>1</mu><mu2>1</mu2></ode></friction></surface>
      </collision>
      <visual name="{n}"><pose>{pose}</pose><geometry>{g}</geometry>
        <material><ambient>{cor} 1</ambient><diffuse>{cor} 1</diffuse></material>
      </visual>"""


def junta(n, pai, filho, tipo, eixo, amortecimento=0, maximo=100):
    return f"""<joint name="{n}" type="{tipo}"><parent>{pai}</parent><child>{filho}</child>
      <axis><xyz>{eixo}</xyz><limit><lower>{-maximo}</lower><upper>{maximo}</upper></limit>
      <dynamics><damping>{amortecimento}</damping></dynamics></axis></joint>"""


def sdf(usar_plugin=True):
    m = sum(p[1] for p in PECAS)
    z_cm = sum(p[1]*p[3] for p in PECAS)/m
    ix = sum(mi*((dy**2+dz**2)/12+y*y+(z-z_cm)**2)
             for _, mi, y, z, (_, dy, dz), _ in PECAS)
    iy = sum(mi*((dx**2+dz**2)/12+(z-z_cm)**2)
             for _, mi, _, z, (dx, _, dz), _ in PECAS)
    iz = sum(mi*((dx**2+dy**2)/12+y*y)
             for _, mi, y, _, (dx, dy, _), _ in PECAS)
    corpo = ""
    for nome, mi, y, z, dimensoes, cor in PECAS:
        dx, dy, dz = dimensoes
        corpo += visual_colisao(nome, f"<box><size>{dx} {dy} {dz}</size></box>",
                               f"0 {y} {z} 0 0 0", cor)
    rodas = ""
    for lado, y in (("e", .13), ("d", -.13)):
        nome = f"roda_{lado}"
        ir = MASSA_RODA*(3*RAIO**2+LARGURA_RODA**2)/12
        ie = MASSA_RODA*RAIO**2/2
        g = f"<cylinder><radius>{RAIO}</radius><length>{LARGURA_RODA}</length></cylinder>"
        rodas += f"""
    <link name="{nome}"><pose relative_to="corpo">0 {y} 0 0 0 0</pose>
      {inercia(MASSA_RODA, ir, ie, ir)}
      {visual_colisao(nome, g, f"0 0 0 {pi/2} 0 0", ".15 .18 .24")}
    </link>
    {junta(f"motor_{lado}", "corpo", nome, "revolute", "0 1 0", .0001, 1e12)}"""
    controller = '<plugin filename="RodarLab" name="RodarLab"/>' if usar_plugin else ""
    guia = inercia(MASSA_GUIA, 1e-6, 1e-6, 1e-6)
    return f"""<?xml version="1.0"?>
<sdf version="1.9">
  <world name="equilibrio_ep07">
  <gravity>0 0 -9.81</gravity>
  <physics name="dt-1ms" type="ignored">
    <max_step_size>0.001</max_step_size><real_time_factor>1</real_time_factor>
  </physics>
  <plugin filename="gz-sim-physics-system" name="gz::sim::systems::Physics"/>
  <plugin filename="gz-sim-user-commands-system" name="gz::sim::systems::UserCommands"/>
  <plugin filename="gz-sim-scene-broadcaster-system" name="gz::sim::systems::SceneBroadcaster"/>
  <light name="luz" type="directional"><pose>0 0 3 0 0 0</pose>
    <direction>-0.3 0.4 -1</direction><diffuse>0.9 0.9 0.9 1</diffuse>
  </light>
  <model name="chao"><static>true</static><link name="piso">
    {visual_colisao("piso", '<plane><normal>0 0 1</normal><size>20 20</size></plane>', "0 0 0 0 0 0", ".78 .82 .88")}
  </link></model>
  <model name="bipede_rodas" canonical_link="guia_x">
    <pose>0 0 {RAIO} 0 0 0</pose>
    <link name="guia_x">{guia}</link>
    <link name="guia_z">{guia}</link>
    <link name="corpo"><pose>0 0 0 0 {INCLINACAO} 0</pose>
      {inercia(m, ix, iy, iz, z_cm)}
      {corpo}
    </link>
    {junta("deslizamento_x", "world", "guia_x", "prismatic", "1 0 0")}
    {junta("deslizamento_z", "guia_x", "guia_z", "prismatic", "0 0 1")}
    {junta("inclinacao", "guia_z", "corpo", "revolute", "0 1 0")}
    {rodas}
    {controller}
  </model>
  </world>
</sdf>
"""


if __name__ == "__main__":
    Path(sys.argv[1]).write_text(sdf(), encoding="utf-8")
