"""Ackermann em piso plano: mede chassi, sem impor pose ou velocidade."""
import math
import mujoco as mj

R, TRACK, WB = .05, .30, .60

def make_xml():
    bodies, actuators = [], []
    for side, y in [('left', TRACK/2), ('right', -TRACK/2)]:
        for axle, x in [('front', WB), ('back', 0)]:
            n = f'{axle}_{side}'
            tire = f'''<body name="{n}"><joint name="{n}" axis="0 1 0" damping=".005" armature=".002"/>
            <geom type="cylinder" size="{R} .016" quat=".70710678 .70710678 0 0" mass=".08"/></body>'''
            swivel = (f'<joint name="steer_{side}" axis="0 0 1" damping=".1" armature=".003"/><inertial pos="0 0 0" mass=".025" diaginertia=".00001 .00001 .00001"/>'
                      if axle == 'front' else '')
            bodies.append(f'<body name="mount_{n}" pos="{x} {y} 0">{swivel}{tire}</body>')
            if axle == 'front':
                actuators.append(f'<position joint="steer_{side}" kp="12" kv=".3"/>')
            else:
                actuators.append(f'<velocity joint="{n}" kv=".7"/>')
    return f'''<mujoco><option timestep=".001" integrator="implicitfast"/>
    <worldbody><geom type="plane" size="4 4 .1"/>
    <body name="base" pos="0 0 {R+.001}"><freejoint/>
    <geom type="box" pos="{WB/2} 0 .04" size=".32 .11 .025" mass="1.5"/>
    {''.join(bodies)}</body></worldbody><actuator>{''.join(actuators)}</actuator></mujoco>'''

def main():
    model = mj.MjModel.from_xml_string(make_xml())
    for delta in [0, math.radians(30)]:
        d = mj.MjData(model)
        rho = WB/math.tan(delta) if delta else math.inf
        omega = .2/rho
        angles = [math.atan(WB/(rho-y)) for y in (TRACK/2,-TRACK/2)]
        d.ctrl[:] = [angles[0],(.2-omega*TRACK/2)/R,angles[1],(.2+omega*TRACK/2)/R]
        for _ in range(3000):
            mj.mj_step(model, d)
        p=d.body('base').xpos
        mat=d.body('base').xmat.reshape(3,3)
        yaw=math.atan2(mat[1,0],mat[0,0])
        expected=(rho*math.sin(3*omega),rho*(1-math.cos(3*omega))) if delta else (.6,0)
        print(f'esterço {math.degrees(delta):.0f}°: posição={p[:2]}, yaw={math.degrees(yaw):.2f}°, alvo ideal={expected}')
        assert math.hypot(p[0]-expected[0],p[1]-expected[1]) < .13
        assert abs(yaw-3*omega) < .15

if __name__ == '__main__':
    main()
