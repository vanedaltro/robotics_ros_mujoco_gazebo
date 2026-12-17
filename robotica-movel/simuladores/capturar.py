"""Gera capturas de pose inicial no Renderer MuJoCo, com cores para leitura."""
import importlib
from xml.etree import ElementTree as ET
import mujoco as mj
from PIL import Image
from pathlib import Path
p=Path(__file__).parent
for name in ('diferencial','ackermann','mecanum','bipede_rodas'):
    mod=importlib.import_module('mujoco_'+name);make=getattr(mod,'make_xml',None) or getattr(mod,'xml',None)
    xml=ET.fromstring(make() if make else mod.XML); world=xml.find('worldbody')
    ET.SubElement(world,'light',pos='0 -1 2',dir='0 0 -1',directional='true',diffuse='.9 .9 .9',ambient='.4 .4 .4')
    for g in world.iter('geom'):
        k=g.get('type','sphere'); g.attrib.pop('material',None)
        g.set('rgba',{'plane':'.24 .33 .44 1','box':'.98 .61 .15 1','cylinder':'.27 .66 .8 1','capsule':'.44 .79 .84 1','sphere':'.57 .36 .78 1'}.get(k,'.73 .74 .78 1'))
    m=mj.MjModel.from_xml_string(ET.tostring(xml,encoding='unicode'));d=mj.MjData(m);mj.mj_forward(m,d)
    cp=mj.MjvCamera();cp.azimuth=138;cp.elevation=-36
    cp.lookat[:]=m.stat.center; cp.distance={'diferencial':.77,'ackermann':1.53,'mecanum':1.15,'bipede_rodas':.88}[name]
    if name == 'bipede_rodas': cp.lookat[2]=0.34; cp.distance=1.28
    with mj.Renderer(m,480,640) as renderer:
        renderer.update_scene(d,camera=cp)
        Image.fromarray(renderer.render()).save(p/f'mujoco-{name}.png')
