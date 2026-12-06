# Cuts the front view of each approved Crew sheet into a transparent webp
# (public/art/crew). Run from the repo root: python3 scripts/art/cut-crew-fronts.py
import numpy as np, sys
from PIL import Image, ImageFilter
from collections import deque
src='design/art/drafts/crew-sheets-v1/'; out='public/art/crew/'
import os; os.makedirs(out,exist_ok=True)
for s in ['jordan','maya','cameron','sofia','elijah','ms-grace']:
    im=np.array(Image.open(src+s+'.png').convert('RGB')).astype(int)
    h,w,_=im.shape
    c=(im.min(axis=2)<200).sum(axis=0)
    cut=220+int(np.argmin(c[220:340]))
    crop=im[:,0:cut]
    # background mask: flood fill from borders over near-white pixels
    ch,cw,_=crop.shape
    white=(crop.min(axis=2)>=232)&((crop.max(axis=2)-crop.min(axis=2))<18)
    bg=np.zeros((ch,cw),bool); q=deque()
    for y in range(ch):
        for x in (0,cw-1):
            if white[y,x] and not bg[y,x]: bg[y,x]=True; q.append((y,x))
    for x in range(cw):
        for y in (0,ch-1):
            if white[y,x] and not bg[y,x]: bg[y,x]=True; q.append((y,x))
    while q:
        y,x=q.popleft()
        for dy,dx in ((1,0),(-1,0),(0,1),(0,-1)):
            ny,nx=y+dy,x+dx
            if 0<=ny<ch and 0<=nx<cw and white[ny,nx] and not bg[ny,nx]:
                bg[ny,nx]=True; q.append((ny,nx))
    from scipy import ndimage
    vw=(crop.min(axis=2)>=240)&((crop.max(axis=2)-crop.min(axis=2))<12)&~bg
    lab2,n2=ndimage.label(vw)
    if n2:
        sz=ndimage.sum(np.ones_like(lab2),lab2,range(1,n2+1))
        for k,v in enumerate(sz,1):
            if v>1200:
                ys,xs=np.where(lab2==k)
                if ys.mean()>ch*0.45: bg|=(lab2==k)
    low=np.zeros((ch,cw),bool); low[int(ch*0.94):,:]=True
    grey=(crop.min(axis=2)>=190)&((crop.max(axis=2)-crop.min(axis=2))<20)
    bg|=low&grey
    lab,n=ndimage.label(~bg)
    if n>1:
        sizes=ndimage.sum(np.ones_like(lab),lab,range(1,n+1)); keep=1+int(np.argmax(sizes))
        bg=bg|((lab!=keep)&(lab!=0))
    alpha=Image.fromarray(np.where(bg,0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.8))
    rgba=Image.fromarray(crop.astype('uint8')).convert('RGBA'); rgba.putalpha(alpha)
    bbox=rgba.getbbox(); rgba=rgba.crop(bbox)
    rgba.thumbnail((400,800)); rgba.save(out+s+'.webp','WEBP',quality=88,method=6)
    print(s, cut, rgba.size, os.path.getsize(out+s+'.webp'))
