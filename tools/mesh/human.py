# Run from the MPFB source directory with the CC0 system pack in modelsrc/.
from pathlib import Path
import re
import io
from PIL import Image

# Use the same rig, bind frame, subdivision and GLB writer as the home viewer.
shared=Path(__file__).with_name('import.py').read_text('utf8')
exec(shared[:shared.index('# Smooth mask-like')].replace('v=v[:n]', 'allv=v.copy();v=v[:n]'))
exec(shared[shared.index('wrist=weights'):shared.index('T,q=subdiv(q,n)')])
exec(shared[shared.index('# Single GLB skin'):shared.index('attr=dict(POSITION')])
src=Path('modelsrc')
images=[];textures=[];materials=[];meshes=[]
def texture(name,size,alpha=False):
    im=Image.open(src/(name+'.png')).convert('RGBA' if alpha else 'RGB')
    im.thumbnail((size,size),Image.Resampling.LANCZOS)
    blob=io.BytesIO()
    im.save(blob,'PNG' if alpha else 'JPEG',quality=94,subsampling=0,optimize=True)
    data=blob.getvalue()
    views.append(dict(buffer=0,byteOffset=len(buf),byteLength=len(data)))
    buf.extend(data)
    while len(buf)%4:buf.append(0)
    images.append(dict(bufferView=len(views)-1,mimeType='image/png' if alpha else 'image/jpeg'))
    textures.append(dict(source=len(images)-1))
    return dict(index=len(textures)-1)
def obj(file,body=False):
    uv=[];faces=[];verts=[];group=''
    for l in file.read_text('utf8').splitlines():
        a=l.split()
        if not a:continue
        if a[0]=='v':verts.append(a[1:4])
        if a[0]=='vt':uv.append([float(a[1]),1-float(a[2])])
        if a[0]=='g':group=a[1]
        if a[0]=='f' and (not body or group=='body'):
            faces.append([i.split('/')[:2] for i in a[1:]])
    idx=np.array(faces,int)-1
    return np.array(verts,float)/10,idx[:,:,0],np.array(uv)[idx[:,:,1]]
def emit(name,p,faces,uv,w,tex,rough,age=None):
    tri=np.vstack([faces[:,[0,1,2]],faces[:,[0,2,3]]])
    coords=np.vstack([uv[:,[0,1,2]],uv[:,[0,2,3]]])
    pairs,idx=np.unique(np.column_stack((tri.ravel(),coords.reshape(-1,2))),axis=0,return_inverse=True)
    vi=pairs[:,0].astype(int)
    assert len(vi)<65535
    def normals(points):
        a,b,c=points[tri].transpose(1,0,2)
        m=incidence(tri,len(points)).T@np.cross(b-a,c-a)
        m=m[vi];length=np.linalg.norm(m,axis=1)
        m[length<1e-12]=[0,1,0]
        return m/np.linalg.norm(m,axis=1,keepdims=True)
    N=normals(p)
    w=np.maximum(w[vi],0)
    j=np.argsort(-w,axis=1)[:,:4]
    w=np.take_along_axis(w,j,axis=1)
    assert w.sum(1).min()>0
    w/=w.sum(1,keepdims=True)
    j[w==0]=0
    attr=dict(POSITION=add(p[vi],bounds=True),NORMAL=add(N),TEXCOORD_0=add(pairs[:,1:],'VEC2'),
              JOINTS_0=add(j,'VEC4',5121),WEIGHTS_0=add(w,'VEC4'))
    if name in ('Skin','Fabric'):
        # Bind-space occlusion catches small folds the directional shadow misses.
        a,b,c=p[tri].transpose(1,0,2)
        area=incidence(tri,len(p)).T@np.linalg.norm(np.cross(b-a,c-a),axis=1)/6
        normal=np.zeros_like(p)
        normal[vi]=N
        near=cKDTree(p)
        occlusion=np.zeros(len(p))
        for block in np.array_split(np.unique(vi),50):
            distance,neighbours=near.query(p[block],k=48)
            ray=(p[neighbours]-p[block,None])/np.maximum(1.e-8,distance[:,:,None])
            facing=np.maximum(0,(ray*normal[block,None]).sum(-1))*np.maximum(0,-(ray*normal[neighbours]).sum(-1))
            occlusion[block]=np.sum(facing*area[neighbours]/(np.pi*distance**2+area[neighbours]+1.e-8),axis=1)
        occlusion=.5*(occlusion+adjacent(faces,len(p))@occlusion)
        attr['COLOR_0']=add(np.repeat(1.-np.clip(occlusion[vi,None]*.78,0,.39),3,axis=1))
    prim=dict(attributes=attr,indices=add(idx.ravel(),'SCALAR',5123),material=len(materials))
    mesh=dict(name=name,primitives=[prim])
    mat=dict(name=name,pbrMetallicRoughness=dict(baseColorTexture=tex,metallicFactor=0,roughnessFactor=rough))
    if name in ('Hair','Brow'):mat.update(alphaMode='MASK',alphaCutoff=.38,doubleSided=True)
    if name=='Fabric':mat.update(doubleSided=True)
    if age is not None:
        prim['targets']=[dict(POSITION=add(age[vi],bounds=True),NORMAL=add(normals(p+age)-N))]
        mesh.update(weights=[0],extras=dict(targetNames=['Aging']))
        mat['extras']=dict(ageTexture=texture('old_lightskinned_male_diffuse2',2048)['index'])
    for att in [attr]+prim.get('targets',[]):
        for i in att.values():views[acc[i]['bufferView']]['target']=34962
    views[acc[prim['indices']]['bufferView']]['target']=34963
    nodes.append(dict(name=name,mesh=len(meshes),skin=0))
    materials.append(mat);meshes.append(mesh)
    print(name,len(vi),p[vi].min(0).round(3),p[vi].max(0).round(3))

hidden=np.zeros(len(allv),bool)
tree=cKDTree(v)
for name,file,diff,size,rough in [
    ('Fabric','male_casualsuit04','male_casualsuit04_diffuse',1024,.93),
    ('Shoes','shoes04','shoes04_diffuse',512,.82),
    ('Eyes','high-poly','brown_eye',512,.31),
    ('Brow','eyebrow001','eyebrow001',256,.85),
    ('Hair','short01','short01_diffuse',1024,.77)]:
    p,f,uv=obj(src/(file+'.obj'))
    w=np.zeros((len(p),len(bones)))
    if name=='Shoes':
        p[:,1]=(p[:,1]-p[:,1].min())*.85-.002
        for sign,prefix in [(1,'Left'),(-1,'Right')]:
            w[p[:,0]*sign>0,names.index(prefix+'Foot')]=1
    else:
        proxy=(src/(file+'.mhclo')).read_text('utf8')
        scale=np.ones(3)
        for axis,a,b,d in re.findall(r'([xyz])_scale\s+(\d+)\s+(\d+)\s+([\d.]+)',proxy):
            k='xyz'.index(axis)
            scale[k]=abs(allv[int(a),k]-allv[int(b),k])/float(d)
        lines=re.split(r'\nverts 0\s*\n',proxy)[1].splitlines()
        for i,line in enumerate(lines[:len(p)]):
            vals=np.array(line.split(),float)
            p[i]=allv[int(vals[0])] if len(vals)==1 else vals[3:6]@allv[vals[:3].astype(int)]+vals[6:9]*scale
        if name=='Fabric':
            for a,b in re.findall(r'(\d+)(?:\s*-\s*(\d+))?',proxy.split('delete_verts')[1]):
                hidden[int(a):int(b or a)+1]=True
            dist,near=tree.query(p,k=8)
            wt=1/(dist**2+.00008)
            w=np.einsum('ij,ijk->ik',wt/wt.sum(1,keepdims=True),weights[near])
            M=adjacent(f,len(p))
            for i in range(3):w=.55*w+.45*(M@w)
        else:w[:,names.index('Head')]=1
    if name=='Eyes':
        # Omit the transparent corneal shell. The standard BRDF supplies its glint.
        core=(uv.mean(1)<.85).any(1)
        f,uv=f[core],uv[core]
        p[:,2]+=.00065
        p[:,1]-=.002
    if name=='Shoes':
        # Tuck socks under the pant cuffs.
        sock=np.arange(len(p))>=1434
        p[sock,0]=np.sign(p[sock,0])*.195+(p[sock,0]-np.sign(p[sock,0])*.195)*.68
        p[sock,2]=.015+(p[sock,2]-.015)*.62
    if name=='Fabric':
        # Choose the plain panel of the tee's atlas, retaining the cotton weave.
        front=(uv[:,:,0]>.40)&(uv[:,:,0]<.704)&(uv[:,:,1]<.392)
        uv[front,0]-=.397
        # Smooth the cloth, keeping sleeve, waist and ankle boundaries intact.
        S,quads=subdiv(f,len(p))
        edges,counts=np.unique(np.sort(np.stack([f.ravel(),np.roll(f,-1,1).ravel()],1),axis=1),axis=0,return_counts=True)
        border=edges[counts==1]
        B=np.unique(border)
        E=np.flatnonzero(counts==1)+len(p)
        def refine(a):
            out=S@a
            out[B]=a[B]
            out[E]=a[border].mean(1)
            return out
        p=refine(p)
        w=refine(w)
        f=quads
        uv=np.stack([uv,(uv+np.roll(uv,-1,1))*.5,np.repeat(uv.mean(1,keepdims=True),4,axis=1),
                    (uv+np.roll(uv,1,1))*.5],axis=2).reshape(-1,4,2)
    emit(name,p,f,uv,w,texture(diff,size,name in ('Brow','Hair')),rough)

# Keep exposed skin only. Preserve UV island boundaries independently of geometry.
_,fq,uv=obj(Path('base.obj'),True)
assert np.array_equal(q,fq)
cx,cy,cz=v[q].mean(1).T
visible=~hidden[q].all(1)&((cy>1.34)|((abs(cx)>.225)&(cy>.82)))
T,sub=subdiv(q,n)
corners=np.stack([uv,(uv+np.roll(uv,-1,1))*.5,np.repeat(uv.mean(1,keepdims=True),4,axis=1),
                  (uv+np.roll(uv,1,1))*.5],axis=2).reshape(-1,4,2)
keep=np.repeat(visible,4)
# Constrain the age delta to soft tissue, with eyes and skull staying on the same head rig.
# Retain visible eyelid margins over the iris.
sx,sy,sz=v.T
lid=np.exp(-((abs(sx)-.032)/.016)**4-((sy-1.619)/.010)**2)*np.clip((sz-.110)*52,0,1)
v[:,1]+=.0012*lid*np.tanh((sy-1.618)*490.)
delta=np.zeros_like(allv)
for group,frac in [('asian',.34),('african',.33),('caucasian',.33)]:
    for stage,sign in [('young',-1),('old',1)]:
        rows=np.loadtxt(gzip.open(group+'-male-'+stage+'.target.gz'))
        delta[rows[:,0].astype(int)]+=sign*rows[:,1:]*frac/10
x,y,z=v.T
anchor=(abs(y-1.616)<.01)&(z>.106)
delta=delta[:n]-delta[:n][anchor].mean(0)
cheek=np.exp(-((abs(x)-.044)/.033)**2-((y-1.558)/.044)**2)*np.clip((z-.03)*16,0,1)
jaw=np.exp(-((y-1.514)/.030)**2-(x/.055)**2)*np.clip((z-.016)*16,0,1)
arm=np.clip((abs(x)-.288)*13,0,1)*np.clip((.49-abs(x))*15,0,1)
delta=np.clip(delta,-.006,.006)*(.62*cheek+.45*jaw+.25*arm)[:,None]
delta[:,1]-=.0035*cheek+.004*jaw+.002*arm
delta[:,2]-=.002*cheek
emit('Skin',T@v,sub[keep],corners[keep],T@weights,texture('young_lightskinned_male_diffuse3',2048),.63,T@delta)
doc=dict(asset=dict(version='2.0',generator='PostureCheck / MPFB2 and MakeHuman CC0'),scene=0,
         scenes=[dict(nodes=root+list(range(len(bones),len(nodes))))],nodes=nodes,skins=[skin],
         meshes=meshes,materials=materials,textures=textures,images=images,accessors=acc,
         bufferViews=views,buffers=[dict(byteLength=len(buf))])
s=json.dumps(doc,separators=(',',':')).encode()
s+=b' '*((-len(s))%4)
out=Path(__file__).resolve().parents[2]/'assets/Human.glb'
out.write_bytes(struct.pack('<4sIIII',b'glTF',2,len(s)+len(buf)+28,len(s),0x4e4f534a)+s+struct.pack('<II',len(buf),0x004e4942)+buf)
print(out,len(buf))
