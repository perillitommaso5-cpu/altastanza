import bpy,numpy as np,base64,json
from mathutils import Vector
R={}
for tag,name,tl,tb in(('d','alta',9000,1500),('a','media',6000,2200)):
    bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
    bpy.ops.import_scene.gltf(filepath='/tmp/tex/mod/pachira_aquatica_01/pachira_aquatica_01.gltf');bpy.context.view_layer.update();R[name]={}
    base=None
    for part,n in(('bark',tb),('leaves',tl)):
        o=sc.objects[f'pachira_aquatica_01_{part}_{tag}'];me=o.data;me.calc_loop_triangles();m=o.modifiers.new('d','DECIMATE');m.ratio=min(1,n/len(me.loop_triangles));m.use_collapse_triangulate=True
        dg=bpy.context.evaluated_depsgraph_get();e=o.evaluated_get(dg).to_mesh();e.calc_loop_triangles();W=o.matrix_world;uv=e.uv_layers.active.data;cn=e.corner_normals;mem={};V=[];N=[];U=[];F=[]
        if base is None:
            c=[W@v.co for v in e.vertices];z=min(p.z for p in c);l=[p for p in c if p.z<z+.06];base=(sum(p.x for p in l)/len(l),sum(p.y for p in l)/len(l),0)
        for t in e.loop_triangles:
            for li in t.loops:
                vi=e.loops[li].vertex_index;u=tuple(round(x,4) for x in uv[li].uv);nn=cn[li].vector;k=(vi,u,tuple(round(x,1) for x in nn))
                if k not in mem:
                    mem[k]=len(V);p=W@e.vertices[vi].co;q=(W.to_3x3()@Vector(nn)).normalized();V.append((p.x-base[0],p.z,-(p.y-base[1])));N.append((q.x,q.z,-q.y));U.append(u)
                F.append(mem[k])
        V=np.array(V);U=np.array(U);print(name,part,len(F)//3,'tri',len(V),'pt',V.min(0).round(2),V.max(0).round(2),U.min(0),U.max(0));assert len(V)<65536
        b=lambda a,t:base64.b64encode(np.asarray(a).astype(t).tobytes()).decode()
        R[name][part]=dict(p=b(np.round(V*10000),'<i2'),n=b(np.round(np.array(N)*127),'i1'),u=b(np.round(np.array(U)*8192),'<i2'),i=b(F,'<u2'))
import os;os.makedirs('/tmp/n/img/arredi',exist_ok=True);open('/tmp/n/img/arredi/pachira.json','w').write(json.dumps(R,separators=(',',':')));print(os.path.getsize('/tmp/n/img/arredi/pachira.json')//1024,'KB')
