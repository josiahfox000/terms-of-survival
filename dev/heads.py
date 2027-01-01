from PIL import Image
import sys
ids='josiah paige rachel jackson benji chloe juliet hutch'.split(); Z=9
W=Image.new('RGB',(4*44*Z,2*50*Z),(110,120,130))
for i,n in enumerate(ids):
    im=Image.open(f'art/heads/{n}.png'); im=im.resize((im.width*Z,im.height*Z),0); W.paste(im,(i%4*44*Z,i//4*50*Z),im)
W.save(sys.argv[1])
