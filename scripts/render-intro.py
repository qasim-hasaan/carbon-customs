"""Renders the light layers of the opening titles (components/IntroCurtain): one headlight of the studio's
458, close up in the dark, path-traced once per light source, so the layers add up on screen like the real lamp would.
The lamp fills the left half of the frame; intro-layers.mjs mirrors it into the pair.

Blender's Python module is not a project dependency. In a throwaway folder:
    uv venv --python 3.13 bl && uv pip install --python bl/Scripts/python.exe bpy==5.3.1
Then, from the project root:
    <folder>/bl/Scripts/python.exe scripts/render-intro.py <out folder> [width] [samples] [layer ...]
    node scripts/intro-layers.mjs <out folder>
"""
import sys
from math import atan, cos, radians, sin
from pathlib import Path
import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

out = Path(sys.argv[1]).resolve()
width = int(sys.argv[2]) if len(sys.argv) > 2 else 2880
samples = int(sys.argv[3]) if len(sys.argv) > 3 else 160
layers = sys.argv[4:] or ['off', 'led', 'beam', 'spill']
root = Path(__file__).resolve().parent.parent

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(root / 'public/models/ferrari.glb'), loglevel=50)
scene = bpy.context.scene


def material(name, color=(0, 0, 0), **inputs):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    for k, v in inputs.items():
        b.inputs[k.replace('_', ' ')].default_value = v
    return m


def clear_glass():
    """A thin cover: see-through, with only the surface reflection of glass (no refraction, so the lamps light the car)."""
    m = bpy.data.materials.new('cover')
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    n.clear()
    mix, fres, clear, gloss, o = (n.new('ShaderNode' + t) for t in ('MixShader', 'Fresnel', 'BsdfTransparent', 'BsdfGlossy', 'OutputMaterial'))
    fres.inputs['IOR'].default_value = 1.45
    gloss.inputs['Roughness'].default_value = 0.01
    l.new(fres.outputs[0], mix.inputs[0])
    l.new(clear.outputs[0], mix.inputs[1])
    l.new(gloss.outputs[0], mix.inputs[2])
    l.new(mix.outputs[0], o.inputs[0])
    return m


paint = material('paint', (0.006, 0.006, 0.007), Metallic=0.6, Roughness=0.34, Coat_Weight=1, Coat_Roughness=0.12)
black = material('black', (0.006, 0.006, 0.007), Roughness=0.45)
metal = material('metal', (0.42, 0.44, 0.47), Metallic=1, Roughness=0.2)
bowl = material('bowl', (0.3, 0.32, 0.35), Metallic=1, Roughness=0.24)
amber = material('amber', (0.05, 0.02, 0.006), Roughness=0.3)
led = material('led', (0.5, 0.52, 0.55), Roughness=0.25, Emission_Color=(0.83, 0.91, 1, 1), Emission_Strength=0)
lens = material('lens', (0.012, 0.013, 0.015), Roughness=0.04, Coat_Weight=1, Coat_Roughness=0.01, Emission_Color=(0.93, 0.965, 1, 1), Emission_Strength=0)
cover = clear_glass()


def hot_centre(m, cx, cz, radius, stops):
    """Emission strength by distance from each lamp's axis: a projector burns at its centre, not evenly."""
    n, l = m.node_tree.nodes, m.node_tree.links
    geo, mirror, sub, flat, dist, ramp, gain = (n.new('ShaderNode' + t) for t in ('NewGeometry', 'VectorMath', 'VectorMath', 'VectorMath', 'VectorMath', 'ValToRGB', 'Math'))
    mirror.operation, sub.operation, flat.operation, dist.operation, gain.operation = 'ABSOLUTE', 'SUBTRACT', 'MULTIPLY', 'LENGTH', 'MULTIPLY'
    sub.inputs[1].default_value = (cx, 0, cz)
    flat.inputs[1].default_value = (1 / radius, 0, 1 / radius)
    l.new(geo.outputs['Position'], mirror.inputs[0])
    l.new(mirror.outputs[0], sub.inputs[0])
    l.new(sub.outputs[0], flat.inputs[0])
    l.new(flat.outputs[0], dist.inputs[0])
    l.new(dist.outputs['Value'], ramp.inputs[0])
    l.new(ramp.outputs[0], gain.inputs[0])
    l.new(gain.outputs[0], m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'])
    e = ramp.color_ramp.elements
    e[0].position, e[1].position = stops[0][0], stops[-1][0]
    for at, _ in stops[1:-1]:
        e.new(at)
    for i, (_, v) in enumerate(stops):
        e[i].color = (v, v, v, 1)
    return gain.inputs[1]

for o in [o for o in bpy.data.objects if o.type == 'MESH']:
    n = o.name.split('.')[0]
    # Nothing behind the windshield (it would draw the eye), and no badges.
    if n.startswith(('tire', 'rim', 'wheel', 'nuts', 'centre', 'brake', 'steering', 'leather', 'interior', 'carpet', 'trim', 'carbon', 'metal', 'wipers', 'blue', 'chrome')):
        o.hide_render = True
        continue
    m = {'body': paint, 'yellow_trim': paint, 'glass': cover, 'leds': led, 'lights': lens, 'plastic_gray': bowl}.get(n, black)
    o.data.materials.clear()
    o.data.materials.append(m)
    # The amber side markers share the LED mesh: they stay dark (see carRig.ts for the lights' boxes).
    if n == 'leds':
        o.data.materials.append(amber)
        for p in o.data.polygons:
            c = o.matrix_world @ p.center
            if abs(c.x) > 0.85 or c.y < 1.45:
                p.material_index = 1

pts = [bpy.data.objects['lights'].matrix_world @ v.co for v in bpy.data.objects['lights'].data.vertices]
right = [p for p in pts if p.x > 0]
span = lambda i: (min(p[i] for p in right), max(p[i] for p in right))
(x0, x1), (y0, y1), (z0, z1) = span(0), span(1), span(2)
cx, cz, r = (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2
print('lens', cx, y0, y1, cz, r)
lens_power = hot_centre(lens, cx, cz, r, [(0, 1), (0.3, 0.6), (0.52, 0.16), (0.66, 0.3), (0.78, 0.05), (0.92, 0.16), (1, 0.02)])
# A polished bezel around each projector.
for s in (-1, 1):
    bpy.ops.mesh.primitive_torus_add(location=(s * cx, y1 - 0.012, cz), rotation=(radians(90), 0, 0), major_radius=r * 1.1, minor_radius=r * 0.07, major_segments=96, minor_segments=24)
    bpy.context.object.data.materials.append(metal)
    bpy.ops.object.shade_smooth()


def light(kind, pos, target, power, color=(1, 1, 1), **props):
    d = bpy.data.lights.new('l', kind)
    d.energy, d.color = power, color
    for k, v in props.items():
        setattr(d, k, v)
    o = bpy.data.objects.new('l', d)
    scene.collection.objects.link(o)
    o.location = pos
    o.rotation_euler = (Vector(target) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
    o.visible_camera = False
    return o


cool = (0.86, 0.93, 1)
LAMP = Vector((0.75, 1.66, 0.665))  # the middle of the lamp on the frame's left


def only(o, wanted):
    """Limits a light to the meshes `wanted(name)` picks."""
    c = bpy.data.collections.new('receivers')
    for m in bpy.data.objects:
        if m.type == 'MESH' and wanted(m.name.split('.')[0]):
            c.objects.link(m)
    o.light_linking.receiver_collection = c
    return o


def panel(offset, power, size, size_y, wanted):
    return only(light('AREA', LAMP + Vector(offset), LAMP, power, cool, shape='RECTANGLE', size=size, size_y=size_y), wanted)


glass = lambda n: n == 'glass'
metalwork = lambda n: n in ('body', 'yellow_trim')
inside = lambda n: not glass(n) and not metalwork(n)
overhead, beside = ((-0.75, -1.4, 2.9), 4.5, 1.6), ((2.6, 0.9, 0.65), 0.5, 2)
groups = {
    # The lamp before it is switched on: a broad panel above and one beside it model its insides; the bodywork gets a
    # fraction of that, so only its edge around the lamp is felt. The glass cover would mirror them as gray patches.
    'off': [
        *[panel(at, power * share, w, h, who) for who, share in ((inside, 1), (metalwork, 0.06)) for (at, w, h), power in ((overhead, 70), (beside, 34))],
    ],
    'led': [],
    'beam': [],
    # The lamp's light thrown back at itself and at the metal right around it.
    'spill': [panel((0.1, 1.5, 0.7), 26, 1.4, 0.7, lambda n: not glass(n))],
}

world = scene.world = bpy.data.worlds.new('dark')
world.use_nodes = True
world.node_tree.nodes['Background'].inputs[1].default_value = 0

# A long lens, a little to the side of the lamp, where its light rows sweep up and away from the projector.
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
scene.collection.objects.link(cam)
scene.camera = cam
side, up, distance = radians(20), radians(5), 3
cam.location = LAMP + distance * Vector((sin(side) * cos(up), cos(side) * cos(up), sin(up)))
cam.rotation_euler = (LAMP - cam.location).to_track_quat('-Z', 'Y').to_euler()
cam.data.lens_unit = 'FOV'
FRAME = 1.15  # metres across the whole frame at the lamp
cam.data.angle = 2 * atan(FRAME / 2 / distance)
cam.data.shift_y = -0.012
cam.data.shift_x = 0.335  # the lamp in the middle of the left half

prefs = bpy.context.preferences.addons['cycles'].preferences
prefs.compute_device_type = 'OPTIX'
prefs.get_devices()
for d in prefs.devices:
    d.use = d.type == 'OPTIX'
scene.render.engine = 'CYCLES'
scene.cycles.device = 'GPU'
scene.cycles.samples = samples
scene.cycles.use_denoising = True
scene.cycles.denoiser = 'OPENIMAGEDENOISE'
scene.cycles.denoising_use_gpu = True
scene.render.use_persistent_data = True
scene.cycles.sample_clamp_indirect = 4
scene.cycles.transparent_max_bounces = 16
scene.render.resolution_x, scene.render.resolution_y = width, width // 2
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_depth = '16'
scene.view_settings.view_transform = 'AgX'  # rolls off to white like a sensor, instead of clipping

# Where things sit in the frame (from the top left), for .intro-streak and the running lights' sweep.
bpy.context.view_layer.update()
seen = lambda p: (lambda v: (round(v.x, 3), round(1 - v.y, 3)))(world_to_camera_view(scene, cam, p))
print('projector', seen(Vector((cx, y1, cz))))
lit = [seen(led_mesh.matrix_world @ p.center) for led_mesh in [bpy.data.objects['leds']] for p in led_mesh.data.polygons if p.material_index == 0 and (led_mesh.matrix_world @ p.center).x > 0]
print('running lights', min(lit, key=lambda p: p[1]), max(lit, key=lambda p: p[1]))

for name in layers:
    for g, ls in groups.items():
        for o in ls:
            o.hide_render = g != name
    led.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 4 if name == 'led' else 0
    lens_power.default_value = 11 if name == 'beam' else 0
    scene.render.filepath = str(out / f'{name}.png')
    bpy.ops.render.render(write_still=True)
