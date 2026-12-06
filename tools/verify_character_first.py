"""Check rendered delivery dimensions, alpha, source preservation and grading."""
import bpy, json, hashlib
import numpy as np
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
BASE=ROOT/'art_review/thach_kieu_yen_vu_v3_handpainted'
OUT=BASE/'character_first'
def read(p):
 im=bpy.data.images.load(str(p),check_existing=False);w,h=im.size
 a=np.empty(w*h*4,dtype=np.float32);im.pixels.foreach_get(a)
 bpy.data.images.remove(im)
 return a.reshape(h,w,4)[::-1].copy()

report={'images':{},'preservation':{},'character_transforms':'verified during rendering'}
for p in OUT.rglob('*.png'):
 a=read(p);alpha=a[:,:,3]
 assert a.shape==(1080,1920,4),(p,a.shape)
 report['images'][str(p.relative_to(OUT))]={'dimensions':[1920,1080],
    'alpha_min':float(alpha.min()),'alpha_max':float(alpha.max()),
    'visible_fraction':float(np.mean(alpha>.01))}
 if p.name in ['preview_with_characters.png','composite.png','background.png']:
  assert alpha.min()>.99,('Unexpected transparent hole',p,float(alpha.min()))
 if p.name in ['midground.png','battlefield_ground.png','foreground.png','environment_effects.png']:
  assert alpha.min()==0 and alpha.max()>.01,('Missing cutout alpha',p)

baseline=json.loads((BASE/'preservation_before.json').read_text(encoding='utf-8-sig'))
changed=[]
for f in baseline:
 path=Path(f['Path']);digest=hashlib.sha256(path.read_bytes()).hexdigest()
 if digest.lower()!=f['Hash'].lower():changed.append(str(path))
report['preservation']={'checked_files':len(baseline),'changed_files':changed}
assert not changed,'Protected assets or source files changed'

shadow=read(OUT/'contact_shadows_only.png')
report['shadow']={'max_alpha':float(shadow[:,:,3].max()),
                  'covered_pixels':int(np.sum(shadow[:,:,3]>.01))}
report['background_comparison']={}
for key in ['A_soft','B_balanced','C_character_focus']:
 env=read(OUT/key/'composite.png')[:,:,:3]
 lum=env[:,:,0]*.2126+env[:,:,1]*.7152+env[:,:,2]*.0722
 report['background_comparison'][key]={
   'distant_luminance_std':float(lum[40:490,600:1300].std()),
   'ground_edge_mean':float(np.abs(np.diff(lum[660:1040,200:1720],axis=1)).mean()),
   'mean_rgb_chroma':float((env.max(axis=2)-env.min(axis=2)).mean())}
 # Compare only projected, isolated shadow with composited pixels at its margin.
 p=read(OUT/key/'preview_with_characters.png')[:,:,:3]
 delta=np.maximum(env-p,0).mean(axis=2)
 region=(shadow[:,:,3]>.1)
 report['background_comparison'][key]['darkening_in_shadow_pixels']=float(np.mean(delta[region]))

(OUT/'verification_report.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
print(json.dumps({'images_checked':len(report['images']),'preservation':report['preservation'],
                 'shadow':report['shadow'],'grade_metrics':report['background_comparison']},indent=2))
