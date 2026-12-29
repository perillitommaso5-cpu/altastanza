# Cuscini e coperta con la simulazione dei tessuti di Blender; esce un file binario per js/cuscini.js
import bpy,bmesh,math,mathutils,sys,numpy as np,json
V=mathutils.Vector;OUT={}
def new():
    bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;sc.gravity=(0,0,-9.81);return sc
def obj(sc,n,me):o=bpy.data.objects.new(n,me);sc.collection.objects.link(o);bpy.context.view_layer.objects.active=o;return o
def grid_box(w,d,h,c,curve=0):
    # scatola fitta con spigoli tondi; ogni punto ricorda faccia e uv metriche
    bm=bmesh.new();bmesh.ops.create_cube(bm,size=1);me=bpy.data.meshes.new('b')
    nx,ny,nz=[max(2,2*round(s/c/2)) for s in(w,d,h)];bm.free();bm=bmesh.new();idx={}
    def v(i,j,k):
        if(i,j,k) not in idx:idx[i,j,k]=bm.verts.new((w*(i/nx-.5),d*(j/ny-.5),h*(k/nz-.5)))
        return idx[i,j,k]
    for i in range(nx):
        for j in range(ny):
            bm.faces.new((v(i,j,nz),v(i+1,j,nz),v(i+1,j+1,nz),v(i,j+1,nz)));bm.faces.new((v(i,j,0),v(i,j+1,0),v(i+1,j+1,0),v(i+1,j,0)))
    for i in range(nx):
        for k in range(nz):
            bm.faces.new((v(i,0,k),v(i+1,0,k),v(i+1,0,k+1),v(i,0,k+1)));bm.faces.new((v(i,ny,k),v(i,ny,k+1),v(i+1,ny,k+1),v(i+1,ny,k)))
    for j in range(ny):
        for k in range(nz):
            bm.faces.new((v(0,j,k),v(0,j,k+1),v(0,j+1,k+1),v(0,j+1,k)));bm.faces.new((v(nx,j,k),v(nx,j+1,k),v(nx,j+1,k+1),v(nx,j,k+1)))
    bm.to_mesh(me);bm.free();return me,idx,(nx,ny,nz)
def noise(me,a,seed):
    r=np.random.default_rng(seed)
    for v in me.vertices:v.co+=V(r.normal(0,a,3))
def cloth(o,pressure=0,shrink=0,bend=.5,tens=15,mass=.3,self_=True,air=1):
    m=o.modifiers.new('c','CLOTH');s=m.settings;s.quality=8;s.mass=mass;s.tension_stiffness=s.compression_stiffness=tens;s.shear_stiffness=5;s.bending_stiffness=bend;s.air_damping=air
    s.tension_damping=s.compression_damping=10
    if pressure:s.use_pressure=True;s.uniform_pressure_force=pressure
    s.shrink_min=shrink;m.collision_settings.use_self_collision=self_;m.collision_settings.distance_min=.004;m.collision_settings.self_distance_min=.003;return m
def floor(sc,z=0):
    bpy.ops.mesh.primitive_plane_add(size=6,location=(0,0,z));o=bpy.context.object;o.modifiers.new('k','COLLISION');o.collision.thickness_outer=.003;o.collision.cloth_friction=20;return o
def run(sc,o,n):
    sc.frame_start=1;sc.frame_end=n;m=o.modifiers['c'];m.point_cache.frame_end=n
    for f in range(1,n+1):sc.frame_set(f)
    dg=bpy.context.evaluated_depsgraph_get();return np.array([v.co for v in o.evaluated_get(dg).to_mesh().vertices])
def store(name,P,quads,uvf,loops=(),pipe=0,box=None,K=()):
    """P punti, quads facce, uvf uv per faccia-vertice in metri; loops: anelli di cucitura -> cordoncino"""
    OUT[name]=dict(K=K,P=P,Q=quads,U=uvf,L=loops,pipe=pipe,box=box)
def cushion(name,w,d,h,cell,pressure,shrink,bend,frames,seed,pin=False,crown=0,G=-1.5):
    sc=new();sc.gravity=(0,0,G);me,idx,(nx,ny,nz)=grid_box(w,d,h,cell);noise(me,.0012,seed);o=obj(sc,name,me)
    for v in me.vertices:v.co.z+=h/2+.004
    cloth(o,pressure,shrink,bend)
    # lo spigolo cucito tira: tessuto un filo piu' corto
    g=o.vertex_groups.new(name='s');inv={v.index:k for k,v in idx.items()} if False else None
    floor(sc)
    P=run(sc,o,frames);Q=[tuple(p.vertices) for p in me.polygons];keys=list(idx.keys());U=[]
    for p in me.polygons:
        n=p.normal;a=max(range(3),key=lambda i:abs(n[i]));r=[]
        for vi in p.vertices:
            i,j,k=keys[vi];x,y,z=w*i/nx,d*j/ny,h*k/nz;r.append((y,z) if a==0 else (x,z) if a==1 else (x,y))
        U.append(r)
    ix={k:n for n,k in enumerate(keys)};L=[]
    for k in(0,nz):L.append([ix[i,0,k] for i in range(nx)]+[ix[nx,j,k] for j in range(ny)]+[ix[i,ny,k] for i in range(nx,0,-1)]+[ix[0,j,k] for j in range(ny,0,-1)])
    store(name,P,Q,U,L,.0045,(w,d,h),keys)
def throw(name,s,frames,seed,cell=.015,pressure=9):
    sc=new();sc.gravity=(0,0,0);me,idx,(nx,ny,nz)=grid_box(s,s,.03,cell);nz_=nz;noise(me,.0008,seed);o=obj(sc,name,me);cloth(o,pressure,float(sys.argv[3]),float(sys.argv[5]),tens=float(sys.argv[6]),air=5,self_=False)
    P=run(sc,o,frames);Q=[tuple(p.vertices) for p in me.polygons];keys=list(idx.keys());U=[[(s*keys[v][0]/nx,s*keys[v][1]/ny) for v in p.vertices] for p in me.polygons];store(name,P,Q,U,(),0,(s,s,.12),keys)
def plaid(name,w,l,frames,seed):
    sc=new();bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,-.09));b=bpy.context.object;b.scale=(w,1.6,.18);bpy.ops.object.transform_apply(scale=True,location=False)
    bv=b.modifiers.new('v','BEVEL');bv.width=.05;bv.segments=5;b.modifiers.new('k','COLLISION');b.collision.thickness_outer=.004;b.collision.cloth_friction=12
    W=w+.16;c=.016;nx,ny=round(W/c),round(l/c);bm=bmesh.new();r=np.random.default_rng(seed);vs=[]
    for j in range(ny+1):
        for i in range(nx+1):
            x=W*(i/nx-.5);y=l*(j/ny-.5);y2=y*.86+.012*math.sin(x*9+seed);vs.append(bm.verts.new((x*.985,y2,.03+.022*math.sin(j/ny*math.pi*7+1.2*math.sin(x*3)))))
    for j in range(ny):
        for i in range(nx):q=j*(nx+1)+i;bm.faces.new((vs[q],vs[q+1],vs[q+nx+2],vs[q+nx+1]))
    me=bpy.data.meshes.new(name);bm.to_mesh(me);bm.free();o=obj(sc,name,me);cloth(o,0,0,.35,tens=12,mass=.25)
    P=run(sc,o,frames);Q=[tuple(p.vertices) for p in me.polygons];U=[[(W*(v%(nx+1))/nx,l*(v//(nx+1))/ny) for v in p.vertices] for p in me.polygons];store(name,P,Q,U,(),0,(w,l,.0))
S=sys.argv[1]
if S=='seat':cushion('seat',.9,.72,.17,.018,float(sys.argv[2]),float(sys.argv[3]),.6,40,1)
if S=='back':cushion('back',.9,.42,.15,.016,float(sys.argv[2]),float(sys.argv[3]),.45,40,2)
if S=='throw':throw('throw',.46,40,3,pressure=float(sys.argv[2]))
if S=='plaid':plaid('plaid',.9,.55,60,4)
for n,o in OUT.items():
    P=o['P'];print(n,len(P),'da',P.min(0).round(3),'a',P.max(0).round(3));np.savez(f'/tmp/work/{n}{sys.argv[4] if len(sys.argv)>4 else str()}.npz',P=P,Q=np.array(o['Q']),U=np.array(o['U']),L=np.array(o['L'],dtype=object) if False else np.array([len(x) for x in o['L']]),LI=np.array([i for x in o['L'] for i in x]),pipe=o['pipe'],box=np.array(o['box']),K=np.array(o['K']))
