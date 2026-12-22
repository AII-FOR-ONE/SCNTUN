"""Blender 4.3 headless build of the articulated shark and jack loops.
Run blender -b -t 6 -P scripts/abyss/swim.py -- shark /tmp/swim 24
or use jack in place of shark. PNGs are transparent intermediate frames.
"""
import bpy,sys,os
from math import pi,cos,sin,sqrt,atan2
from mathutils import Vector
species,out,count=sys.argv[sys.argv.index('--')+1:]
shark=species=='shark'
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.render.engine='CYCLES'
s.cycles.samples=32 if shark else 12
s.cycles.max_bounces=1
s.cycles.use_denoising=False
s.render.film_transparent=True
s.render.resolution_percentage=100
s.render.resolution_x,s.render.resolution_y=(576,256) if shark else (192,96)
s.world=bpy.data.worlds.new("Water")
s.world.color=(.11,.15,.19)
s.view_settings.view_transform='AgX'
s.view_settings.look='AgX - Medium High Contrast'
def place(o,loc,aim=(4.85,0,0)):
    s.collection.objects.link(o)
    o.location=loc
    o.rotation_euler=(Vector(aim)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    return o
c=bpy.data.cameras.new('Lens')
c.type='ORTHO'
c.ortho_scale=10.55 if shark else 10.4
s.camera=place(bpy.data.objects.new('Camera',c),(-4,-16,-1.65) if shark else (-1,-22,-2))
for pos,power,size in [((6,4,6),2900,4),((1,-6,7),690,5),((-3,-5,-2),180,6),((6,-1,-7),120,5)]:
    l=bpy.data.lights.new('Refracted light','AREA')
    l.energy=power
    l.size=size
    place(bpy.data.objects.new('Beam',l),pos)
skin=bpy.data.materials.new('Countershading')
skin.use_nodes=True
nodes=skin.node_tree.nodes
bs=nodes.get('Principled BSDF')
attribute=nodes.new('ShaderNodeAttribute')
attribute.attribute_name='scale'
skin.node_tree.links.new(attribute.outputs[0],bs.inputs['Base Color'])
bs.inputs['Metallic'].default_value=.15 if shark else .44
bs.inputs['Roughness'].default_value=.38 if shark else .26
moving=[]
def surface(name,rows,color,smooth=1):
    verts=[p for row in rows for p in row]
    n=len(rows[0])
    faces=[(j+i,j+(i+1)%n,j+(i+1)%n+n,j+i+n) for j in range(0,len(verts)-n,n) for i in range(n)]
    m=bpy.data.meshes.new(name)
    m.from_pydata(verts,[],faces)
    m.materials.append(skin)
    for p in m.polygons:p.use_smooth=True
    colors=m.color_attributes.new(name='scale',type='FLOAT_COLOR',domain='POINT')
    for p,v in zip(verts,colors.data):
        a=color(*p) if callable(color) else color
        v.color=(a*.82,a*.95,a,1)
    o=bpy.data.objects.new(name,m)
    s.collection.objects.link(o)
    if smooth:
        mod=o.modifiers.new('Smooth','SUBSURF')
        mod.render_levels=smooth
    moving.append((m,verts))
angles=[i*pi/18 for i in range(36)]
# Longitudinal stations (distance, half width, keel, back)
body=[(0,.01,.028,.04),(.12,.24,-.04,.15),(.45,.46,-.15,.27),(.85,.61,-.30,.41),(1.25,.69,-.47,.55),(1.9,.75,-.65,.71),(2.7,.78,-.78,.81),(3.6,.75,-.80,.88),(4.5,.67,-.72,.82),(5.8,.49,-.51,.61),(6.8,.33,-.33,.43),(7.7,.21,-.18,.29),(8.2,.15,-.10,.22),(8.52,.16,-.10,.23),(8.88,.03,.01,.12)]
if not shark:
    body=[(0,.01,-.27,-.25),(.25,.28,-.44,.05),(.8,.52,-.65,.62),(1.4,.72,-.91,1.06),(2.7,.91,-1.33,1.52),(3.7,.9,-1.43,1.56),(5,.7,-1.11,1.21),(6.6,.39,-.53,.61),(7.8,.19,-.22,.22),(8.7,.12,-.16,.17),(9,.03,-.02,.03)]
def tone(x,y,z):
    line=-.21+.02*x+.045*sin(x*3)+.02*sin(13*x+z)
    if shark:return .077+.44/(1+max(.0,1+(z-line)*10)**3)+.055*max(0,z)
    return (.15+.62*max(0,min(1,1-z)))*(.9+.1*cos(x*6))
surface('Body',[[(x,w*cos(a),(lo+hi)/2+(hi-lo)*sin(a)/2) for a in angles] for x,w,lo,hi in body],tone,2)
def fin(name,profiles,side=0,col=.085):
    rows=[]
    for x,x2,h,r in profiles:
        rows.append([((x+x2)/2+(x2-x)*cos(t)/2,r*sin(t) if not side else side*h,h if not side else -.23-h*.49+r*sin(t)) for t in angles])
    surface(name,rows,col,2)
if shark:
    fin("Dorsal",[(3.16,5.13,.61,.17),(3.64,4.89,.92,.135),(3.98,4.62,1.44,.08),(4.4,4.65,1.89,.044),(4.64,4.69,1.99,.01)])
    fin('Second dorsal',[(6.83,7.66,.26,.072),(7.2,7.44,.49,.055),(7.4,7.43,.66,.01)])
    fin('Anal',[(7.07,7.72,-.12,.06),(7.31,7.56,-.34,.04),(7.55,7.59,-.5,.01)])
    for side in [-1,1]:
        fin('Pectoral',[(2.05,3.41,.21,.19),(2.38,3.56,.91,.135),(3.21,3.95,1.9,.09),(4.04,4.33,2.56,.04),(4.39,4.41,2.7,.005)],side,.13)
        fin('Pelvic',[(5.31,6.41,.07,.12),(5.67,6.26,.51,.08),(6.3,6.46,.74,.02)],side,.23)
    fin("Upper caudal",[(8.07,9,.02,.14),(8.44,8.87,.45,.14),(8.93,9.12,1.12,.085),(9.63,9.81,1.69,.056),(9.99,10,1.91,.005)])
    fin("Lower caudal",[(8.17,8.99,.17,.14),(8.48,8.93,-.5,.09),(9.07,9.25,-1.17,.045),(9.46,9.49,-1.42,.01)])
else:
    for sign in [-1,1]:
        fin('Fork',[(8.2,9,0,.15),(8.65,9.07,sign*.7,.078),(9.54,9.72,sign*1.65,.044),(10,10.01,sign*1.97,.01)],col=.14)
        fin("Rays",[(2.7,7.44,sign*.3,.15),(3.49,5.4,sign*1.45,.11),(4.29,4.6,sign*2.07,.04),(4.66,4.69,sign*2.19,.006)],col=.17)
def ellipsoid(name,x,y,z,dx,dy,dz,col):
    rows=[]
    for i in range(15):
        a=pi*i/14
        rows.append([(x+dx*sin(a)*cos(t),y+dy*sin(a)*sin(t),z+dz*cos(a)) for t in angles])
    surface(name,rows,col,0)
def width(x,z):
    for (a,w,l,h),(b,W,L,H) in zip(body,body[1:]):
        if a<=x<=b:
            u=(x-a)/(b-a)
            lo,hi=l+u*(L-l),h+u*(H-h)
            return (w+u*(W-w))*sqrt(max(0,1-((2*z-lo-hi)/(hi-lo))**2))
    return 0
ex,ez,r=(.96,.068,.085) if shark else (1.12,.17,.25)
ey=-width(ex,ez)
for k,f,col in [(1,0,.035),(.82,-.32,.55),(.69,-.48,.002)]:
    ellipsoid('Eye',ex,ey+r*f,ez,r*k,r*k*.58,r*k,col)
ellipsoid('Catchlight',ex-r*.22,ey-r*.91,ez+r*.22,r*.14,.015,r*.14,2)
def crease(name,points,r):
    surface(name,[[(x+r*cos(a),-width(x,z)+r*sin(a),z+r*.32*cos(a)) for a in angles] for x,z in points],.009)
if shark:
    for n in range(5):
        crease('Gill slit',[(1.82+n*.145+.074*sin(pi*i/10),.235-.064*i+n*.004*i) for i in range(11)],.017)
    crease('Jaw',[(.48+i*.056,-.15-.027*i+.00091*i*i) for i in range(21)],.024)
    ellipsoid('Nostril',.46,-.45,-.004,.048,.018,.024,.009)
else:
    crease('Operculum',[(1.78+.49*sin(pi*i/12),1.04-.156*i) for i in range(13)],.044)
# Approximate longitudinal shortening as the caudal peduncle swings. There is no screen-space mesh warping.
for frame in range(int(count)):
    phase=2*pi*frame/int(count)
    def deform(x,y,z):
        u=x/10
        a=phase-5.8*u
        amp=.075+.11*u+1.08*u**3
        offset=amp*sin(a)
        slope=(.011+.324*u*u)*sin(a)-.58*amp*cos(a)
        yaw=atan2(slope,1)
        roll=.054*sin(phase-.8)+.04*cos(a)
        Y=y*cos(roll)-z*sin(roll)
        Z=z*cos(roll)+y*sin(roll)
        return x-(.18+.12*cos(2*a+.85))*u**5-Y*sin(yaw),offset+Y*cos(yaw),Z+.055*cos(phase-2*u)
    for m,points in moving:
        m.vertices.foreach_set("co",[v for p in points for v in deform(*p)])
        m.update()
    s.render.filepath=os.path.join(out,species+'%02d.png'%frame)
    bpy.ops.render.render(write_still=True)
