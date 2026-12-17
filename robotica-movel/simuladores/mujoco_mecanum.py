"""Mecanum didático: 12 roletes passivos articulados por roda."""
import math
import mujoco as mj

def make_xml():
    wheels, motors = [], []
    for k,(x,y,sign) in enumerate([(.16,.15,1),(.16,-.15,-1),(-.16,.15,-1),(-.16,-.15,1)]):
        rollers = []
        for i in range(12):
            q = 2*math.pi*i/12
            px,pz=.046*math.cos(q),.046*math.sin(q)
            ax,az=-math.sin(q),math.cos(q)
            ay=sign
            d=.016/math.sqrt(2)
            rollers.append(f'''<body pos="{px} 0 {pz}"><joint axis="{ax} {ay} {az}" damping=".00002" armature=".00004"/>
            <geom type="capsule" size=".008" fromto="{-d*ax} {-d*ay} {-d*az} {d*ax} {d*ay} {d*az}" mass=".005" contype="2" conaffinity="0"/></body>''')
        wheels.append(f'''<body name="wheel{k}" pos="{x} {y} 0"><joint name="wheel{k}" axis="0 1 0" armature=".003"/>
        <geom type="cylinder" size=".041 .013" quat=".70710678 .70710678 0 0" mass=".07" contype="0" conaffinity="0"/>
        {''.join(rollers)}</body>''')
        motors.append(f'<velocity joint="wheel{k}" kv=".7"/>')
    return f'''<mujoco><option timestep=".001" integrator="implicitfast"/>
    <worldbody><geom type="plane" size="4 4 .1" contype="1" conaffinity="3"/>
    <body name="base" pos="0 0 .056"><freejoint/>
    <geom type="box" pos="0 0 .04" size=".17 .12 .025" mass="1.5"/>
    {''.join(wheels)}</body></worldbody><actuator>{''.join(motors)}</actuator></mujoco>'''

def main():
    model=mj.MjModel.from_xml_string(make_xml())
    for label,u in [('reta',[3,3,3,3]),('lateral',[3,-3,-3,3]),('giro',[-3,3,-3,3])]:
        d=mj.MjData(model)
        for _ in range(300): mj.mj_step(model,d)
        d.ctrl[:]=u
        for _ in range(2000): mj.mj_step(model,d)
        x,y,z=d.body('base').xpos
        m=d.body('base').xmat.reshape(3,3)
        yaw=math.atan2(m[1,0],m[0,0])
        print(f'{label}: x={x:.3f} m; y={y:.3f} m; yaw={math.degrees(yaw):.2f}°')
        if label=='reta': assert x>.15 and abs(y)<.08
        if label=='lateral': assert y>.12 and abs(x)<.08
        if label=='giro': assert yaw>.20 and math.hypot(x,y)<.10

if __name__=='__main__':
    main()
