import numpy as np,base64,json,os
OUT='/tmp/n/';S={}
for n,f,ax in(('seduta','seatE',0),('schiena','backA',0),('piccolo','throwF',0)):
    z=np.load(f+'.npz');P=z['P'].astype(float);Q=z['Q'];U=z['U'];K=[tuple(k) for k in z['K']];nx,ny,nz=np.array(K).max(0)
    lo,hi=P.min(0),P.max(0);P=(P-(lo+hi)/2)/(hi-lo) # da -.5 a .5
    # normali dalla maglia fitta, sulla forma gia' normalizzata: cuscini.js le riporta alla misura
    N=np.zeros_like(P)
    for a,b,c in((0,1,2),(0,2,3)):
        fn=np.cross(P[Q[:,b]]-P[Q[:,a]],P[Q[:,c]]-P[Q[:,a]])
        for v in(a,b,c):np.add.at(N,Q[:,v],fn)
    N/=np.linalg.norm(N,axis=1)[:,None]+1e-12;ix={k:i for i,k in enumerate(K)}
    V=[];VN=[];UV=[];F=[];mem={}
    def v(face,k):
        if(face,k) not in mem:
            mem[face,k]=len(V);i=ix[k];V.append(P[i]);VN.append(N[i]);a=np.array(k)/(nx,ny,nz)
            UV.append((a[1],a[2]) if face==0 else (a[0],a[2]) if face==1 else (a[0],a[1]))
        return mem[face,k]
    def rng(m):
        r=list(range(0,m,2))+[m];return r
    cut=[]
    for face,(A,B,na,nb,C) in enumerate(((1,2,ny,nz,nx),(0,2,nx,nz,ny),(0,1,nx,ny,nz))):
        for end in(0,C):
            ra,rb=rng(na),rng(nb)
            for i in range(len(ra)-1):
                for j in range(len(rb)-1):
                    q=[]
                    for s,t in((ra[i],rb[j]),(ra[i+1],rb[j]),(ra[i+1],rb[j+1]),(ra[i],rb[j+1])):
                        k=[0,0,0];k[A]=s;k[B]=t;k[face]=end;q.append(v(face,tuple(k)))
                    # le due facce opposte non condividono punti: la chiave cambia da sola
                    p=[np.array(V[x]) for x in q];cr=np.cross(p[1]-p[0],p[2]-p[0]);m=sum(VN[x] for x in q)
                    if cr@m<0:q=q[::-1]
                    F+= [q[0],q[1],q[2],q[0],q[2],q[3]]
        cut.append(len(V))
    L=[]
    for k in(0,nz):
        r=[ix[i,0,k] for i in range(0,nx,2)]+[ix[nx,j,k] for j in range(0,ny,2)]+[ix[i,ny,k] for i in range(nx,0,-2)]+[ix[0,j,k] for j in range(ny,0,-2)];L.append(P[r])
    b=lambda a,t:base64.b64encode(np.asarray(a).astype(t).tobytes()).decode()
    S[n]=dict(c=cut[:2],p=b(np.round(np.array(V)*65000).clip(-32767,32767),'<i2'),n=b(np.round(np.array(VN)*127),'i1'),u=b(np.round(np.array(UV)*255),'u1'),i=b(F,'<u2'),s=[b(np.round(l*65000).clip(-32767,32767),'<i2') for l in L])
    print(n,len(V),'punti',len(F)//3,'triangoli')
t="// Forme dei cuscini, ottenute con la simulazione dei tessuti di Blender (nostre, nessuna licenza di terzi). Generato da cuscini.py e dati.py: non modificare a mano.\n// p punti (i16, 65000 = lato intero), n normali (i8), u trama (u8), i triangoli (u16), c dove cambia faccia, s i due anelli di cucitura (i16).\nexport const FORME = "+json.dumps(S,separators=(',',':'))+";\n"
open(OUT+'js/cuscini-dati.js','w').write(t);print(len(t)//1024,'KB')
