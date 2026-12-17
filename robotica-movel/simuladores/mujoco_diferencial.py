import math
import mujoco as mj
XML = """<mujoco><option timestep="0.001"/>
<worldbody><geom type="plane" size="4 4 .1" friction="1 .005 .0001"/>
<body name="base" pos="0 0 .052"><freejoint/>
<geom type="box" pos="0 0 .03" size=".11 .105 .022" mass="1"/>
<geom type="sphere" pos=".095 0 -.04" size=".012" mass=".01" friction=".005 .0001 .0001"/>
<body name="left" pos="0 .15 0"><joint name="left" axis="0 1 0" damping=".005" armature=".002"/><geom type="cylinder" size=".05 .016" quat=".70710678 .70710678 0 0" mass=".08"/></body>
<body name="right" pos="0 -.15 0"><joint name="right" axis="0 1 0" damping=".005" armature=".002"/><geom type="cylinder" size=".05 .016" quat=".70710678 .70710678 0 0" mass=".08"/></body>
</body></worldbody><actuator><velocity joint="left" kv=".7"/><velocity joint="right" kv=".7"/></actuator></mujoco>"""
def main():
    m = mj.MjModel.from_xml_string(XML)
    for name, l, r, sec in [('reta',2,2,3),('giro',-3,3,math.pi/2),('curva',2,4,3*math.pi/2)]:
        d = mj.MjData(m)
        for _ in range(500): mj.mj_step(m,d)
        d.ctrl[:] = [l,r]
        for _ in range(round(sec / m.opt.timestep)): mj.mj_step(m,d)
        px, py, _ = d.body('base').xpos
        mat = d.body('base').xmat.reshape((3,3))
        yaw = math.atan2(mat[1,0], mat[0,0])
        print(f'{name}: x={px:.4f} m y={py:.4f} m yaw={math.degrees(yaw):.2f}°')
        expected = {'reta': (.30, 0, 0), 'giro': (0, 0, math.pi/2), 'curva': (.45, .45, math.pi/2)}[name]
        assert math.hypot(px-expected[0], py-expected[1]) < .08
        assert abs(yaw-expected[2]) < .18

if __name__ == '__main__':
    main()
