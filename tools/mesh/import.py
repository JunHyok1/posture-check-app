import numpy as np, json, gzip, struct, sys
from scipy import sparse as sp
from pathlib import Path
from collections import defaultdict
from scipy.spatial import cKDTree

def load(f):return json.loads(Path(f).read_text('utf8'))
groups=defaultdict(list);vs=[]
for l in Path('base.obj').read_text().splitlines():
 a=l.split()
 if not a:continue
 if a[0]=='v':vs.append(list(map(float,a[1:4])))
 if a[0]=='g':group=a[1]
 if a[0]=='f':groups[group].append([int(i.split('/')[0])-1 for i in a[1:]])
v=np.array(vs);q=np.array(groups['body']);n=q.max()+1
for name,wt in [('asian',.34),('african',.33),('caucasian',.33),('muscle',.43)]:
 f=(name+'-male-young' if name!='muscle' else 'universal-male-young-maxmuscle-averageweight')+'.target.gz'
 ar=np.loadtxt(gzip.open(f));v[ar[:,0].astype(int)]+=ar[:,1:]*wt
v/=10;v[:,1]-=v[:n,1].min()
rig=load('rig.mixamo.json')['bones']
bones=list(rig.keys());names=[s.split(':')[-1] for s in bones]
wp=load('weights.mixamo.json')['weights']
weights=np.zeros((n,len(bones)))
pos=[]
for i,k in enumerate(bones):
 h=rig[k]['head']
 ids=h['vertex_indices'] if 'vertex_indices'in h else np.unique(groups[h['cube_name']])
 pos.append(v[ids].mean(0))
 for j,w in wp[k]:
  if j<n:weights[j,i]=w
pos=np.array(pos)
print(n,'verts',len(bones),'bones',weights.sum(1).min())
for i,k in enumerate(names):
 if 'Right' not in k and ('Hand' not in k or k.endswith(('Hand','Middle1','Pinky1','Thumb1','Index1','Index2'))):print(k,np.round(pos[i],3))
v=v[:n]
def incidence(q,n):
 rows=np.arange(len(q));return sp.csr_matrix((np.ones(q.size),(np.repeat(rows,q.shape[1]),q.ravel())),shape=(len(q),n))
def norm(m):return sp.diags(1.0/np.maximum(m.sum(axis=1).A.ravel(),1))@m
def adjacent(q,n):
 e=np.stack([q.ravel(),np.roll(q,-1,axis=1).ravel()],axis=1)
 return norm(sp.coo_matrix((np.ones(len(e)),e.T),shape=(n,n)).tocsr())
A=adjacent(q,n)
x,y,z=v.T
# Smooth mask-like facial features and pelvis. Keep the original ear, chin and brow silhouettes.
face=np.clip((z-.055)*28,0,1)*np.clip((y-1.537)*36,0,1)*np.clip((1.735-y)*35,0,1)
smooth=face*.86
# Smooth the detailed sockets to give the sculpture a neutral expression.
for j in range(28):v+=(A@v-v)*smooth[:,None]
eye=np.exp(-((abs(x)-.032)/.022)**4-((y-1.616)/.017)**4)
lips=np.exp(-(x/.026)**4-((y-1.541)/.016)**4)
mask=np.clip((z-.082)*28,0,1)*np.clip(eye+lips,0,1)
depth=.149-7.5*x*x-.004*np.exp(-((abs(x)-.03)/.023)**2)
target=depth*eye+.153*lips
v[:,2]+=(target/np.maximum(eye+lips,1e-7)-z)*mask*.98
for j in range(26):v+=(A@v-v)*mask[:,None]*.65
wrist=weights[:,[i for i,k in enumerate(names) if 'Hand'in k]].sum(1)
for j in range(2):weights+=.29*(A@weights-weights)*(1-wrist[:,None])
# One Catmull-Clark subdivision, shared edge indices preserve a continuous skin.
def subdiv(q,n):
 f=len(q)
 edges,idx=np.unique(np.sort(np.stack([q.ravel(),np.roll(q,-1,axis=1).ravel()],axis=1),axis=1),axis=0,return_inverse=True)
 ids=idx.reshape(q.shape)
 fv=incidence(q,n);ev=incidence(edges,n);fe=incidence(ids,len(edges));F=norm(fv);E=norm(ev)
 deg=np.maximum(fv.sum(0).A.ravel(),1)
 P=sp.diags(1/deg)@(norm(fv.T)@F+2*norm(ev.T)@E+sp.diags(deg-3))
 T=sp.vstack([P,.5*(E+norm(fe.T)@F),F])
 q2=np.stack([q.ravel(),ids.ravel()+n,np.repeat(np.arange(f)+n+len(edges),4),np.roll(ids,1,axis=1).ravel()+n],axis=1)
 return T,q2
T,q=subdiv(q,n);v=T@v;weights=T@weights;n=len(v)
tri=np.vstack([q[:,[0,1,2]],q[:,[0,2,3]]])
def normalize(v):return v/np.maximum(np.linalg.norm(v,axis=1,keepdims=True),1e-9)
def normals(v):
 a,b,c=v[tri].transpose(1,0,2)
 return normalize(incidence(tri,len(v)).T@np.cross(b-a,c-a))
N=normals(v)
# Bake diffuse occlusion at two radii by sampling nearby surface solid angles.
a,b,c=v[tri].transpose(1,0,2)
area=incidence(tri,n).T@np.linalg.norm(np.cross(b-a,c-a),axis=1)/6
tree=cKDTree(v);ao=np.zeros(n)
for block in np.array_split(np.arange(n),110):
 d,ix=tree.query(v[block],k=90)
 D=normalize((v[ix]-v[block,None]).reshape(-1,3)).reshape(len(block),-1,3)
 co=np.clip((D*N[block,None]).sum(-1),0,1)*np.clip(-(D*N[ix]).sum(-1),0,1)
 ao[block]=np.sum(co*area[ix]/(np.pi*d*d+area[ix]+1e-8),axis=1)
A=adjacent(q,n)
for i in range(5):ao=.5*ao+.5*(A@ao)
AO=(1-np.clip(ao*.65,0,.48))[:,None]
colors=AO*np.array([.93,.954,.99])
# A narrow cool wash picks out paraspinal and trapezius contours.
x,y,z=v.T
hint=np.exp(-((abs(x)-.024)/.024)**2)*np.clip((-z-.022)*20,0,1)*np.clip((y-1.0)*14,0,1)*np.clip((1.57-y)*25,0,1)
colors-=hint[:,None]*[.095,.057,.01]
weights=np.maximum(0,weights);joints=np.argsort(-weights,axis=1)[:,:4]
w=np.take_along_axis(weights,joints,axis=1);w/=np.maximum(1e-10,w.sum(1,keepdims=True))
assert w.sum(1).min()>.99
joints[w==0]=0
# Single GLB skin. Global axes are Y up, Z forward. Joint translations remain in metres.
buf=bytearray();views=[];acc=[]
def add(data,t='VEC3',typ=5126,bounds=False):
 d=np.asarray(data,dtype={5126:'<f4',5123:'<u2',5121:'u1'}[typ])
 start=len(buf);buf.extend(d.tobytes());views.append(dict(buffer=0,byteOffset=start,byteLength=d.nbytes))
 while len(buf)%4:buf.append(0)
 ac=dict(bufferView=len(views)-1,componentType=typ,count=len(d),type=t)
 if bounds:ac.update(min=np.atleast_1d(d.min(axis=0)).tolist(),max=np.atleast_1d(d.max(axis=0)).tolist())
 acc.append(ac);return len(acc)-1
nodes=[];root=[]
for i,k in enumerate(bones):
 p=rig[k]['parent'];loc=pos[i]-pos[bones.index(p)] if p else pos[i]
 node=dict(name=names[i],translation=loc.tolist())
 children=[j for j,b in enumerate(bones) if rig[b]['parent']==k]
 if children:node['children']=children
 if not p:root.append(i)
 nodes.append(node)
print('root',root)
ib=np.tile(np.eye(4),(len(bones),1,1));ib[:,3,:3]=-pos
skin=dict(name='PostureRig',skeleton=root[0],joints=list(range(len(bones))),inverseBindMatrices=add(ib,'MAT4'))
attr=dict(POSITION=add(v,bounds=True),NORMAL=add(N),COLOR_0=add(colors),JOINTS_0=add(joints,'VEC4',5121),WEIGHTS_0=add(w,'VEC4'))
mesh=dict(name='Anatomy',primitives=[dict(attributes=attr,indices=add(tri.ravel(),'SCALAR',5123),material=0)])
for idx in attr.values():views[acc[idx]['bufferView']]['target']=34962
views[acc[mesh['primitives'][0]['indices']]['bufferView']]['target']=34963
nodes.append(dict(name='Mannequin',mesh=0,skin=0))
mat=dict(name='Porcelain',pbrMetallicRoughness=dict(metallicFactor=0,roughnessFactor=.86))
doc=dict(asset=dict(version='2.0',generator='PostureCheck / MPFB2 CC0'),scene=0,scenes=[dict(nodes=root+[len(bones)])],nodes=nodes,skins=[skin],meshes=[mesh],materials=[mat],animations=[],accessors=acc,bufferViews=views,buffers=[dict(byteLength=len(buf))])
s=json.dumps(doc,separators=(',',':')).encode()
s+=b' '*((-len(s))%4)
(Path(__file__).resolve().parents[2]/'assets/Mannequin.glb').write_bytes(struct.pack('<4sIIII',b'glTF',2,len(s)+len(buf)+28,len(s),0x4e4f534a)+s+struct.pack('<II',len(buf),0x004e4942)+buf)
print('mesh',n,len(tri),len(buf))
