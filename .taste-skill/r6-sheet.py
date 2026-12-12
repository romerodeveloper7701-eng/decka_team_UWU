from PIL import Image
def sheet(names,out,w,cols):
    ims=[Image.open(n+'.png').convert('RGB') for n in names]
    ims=[i.resize((w,int(i.height*w/i.width))) for i in ims]
    H=max(i.height for i in ims); r=(len(ims)+cols-1)//cols
    c=Image.new('RGB',(cols*w+(cols-1)*8,r*H+(r-1)*8),(200,0,200))
    for k,i in enumerate(ims): c.paste(i,((k%cols)*(w+8),(k//cols)*(H+8)))
    c.save(out)
sheet([f'hero-1440-{i}' for i in range(4)],'s-hero.png',720,2)
sheet([f'hero-390-{i}' for i in range(4)],'s-herom.png',390,4)
sheet(['hero-1280-0','hero-1280-1','hero-768-0','hero-768-1','board-1440','court-1440'],'s-heror.png',600,2)
