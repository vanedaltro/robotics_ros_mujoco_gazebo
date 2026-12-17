"""Equilíbrio planar de bípede com rodas, com postura das pernas fixa."""
import math
import mujoco as mj

def xml():
    legs=[]
    act=[]
    for i,s in enumerate((.13,-.13)):
        legs.append(f'''<body pos="0 {s} 0">
        <joint name="hip{i}" axis="0 1 0" damping=".1" armature=".003"/>
        <geom type="capsule" fromto="0 0 0 0 0 -.12" size=".02" mass=".15"/>
        <body pos="0 0 -.12"><joint name="knee{i}" axis="0 1 0" damping=".1" armature=".003"/>
        <geom type="capsule" fromto="0 0 0 0 0 -.12" size=".018" mass=".12"/>
        <body pos="0 0 -.12"><joint name="wheel{i}" axis="0 1 0" damping=".002" armature=".001"/>
        <geom type="cylinder" size=".05 .018" quat=".70710678 .70710678 0 0" mass=".12"/>
        </body></body></body>''')
        act.append(f'<position joint="hip{i}" kp="100" kv="2"/><position joint="knee{i}" kp="100" kv="2"/><motor joint="wheel{i}" ctrllimited="true" ctrlrange="-.7 .7"/>')
    return f'''<mujoco><option timestep=".001" integrator="implicitfast"/>
    <worldbody><geom type="plane" size="10 10 .1"/>
    <body name="chassi" pos="0 0 .290">
    <joint name="x" type="slide" axis="1 0 0"/>
    <joint name="height" type="slide" axis="0 0 1"/>
    <joint name="pitch" axis="0 1 0"/>
    <geom type="box" size=".08 .10 .05" mass="1.4"/>
    {''.join(legs)}</body></worldbody><actuator>{''.join(act)}</actuator></mujoco>'''

def main():
    m=mj.MjModel.from_xml_string(xml())
    for controlled in (False,True):
        d=mj.MjData(m)
        d.joint('pitch').qpos[0]=math.radians(5)
        mj.mj_forward(m,d)
        peak=0
        for _ in range(3000):
            q=d.joint('pitch').qpos[0]
            dq=d.joint('pitch').qvel[0]
            v=d.joint('x').qvel[0]
            u=(3*q+.3*dq+.06*v) if controlled else 0.
            d.ctrl[[2,5]]=u
            mj.mj_step(m,d)
            peak=max(peak,abs(q))
        end=d.joint('pitch').qpos[0]
        print(f'controle={controlled}: pico={math.degrees(peak):.2f}° final={math.degrees(end):.2f}°')
        if controlled:
            assert peak < math.radians(12) and abs(end) < math.radians(5)
        else:
            assert peak > math.radians(40)

if __name__=='__main__':
    main()
