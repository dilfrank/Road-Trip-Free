from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import subprocess,json,bisect
P=Path(__file__).resolve().parent
W,H,FPS=1280,720,24
font=ImageFont.truetype('C:/Windows/Fonts/msyh.ttc',27)
small=ImageFont.truetype('C:/Windows/Fonts/msyh.ttc',17)
scenes=[
 (0,4,'01-start.jpg',0,'01  写下想法','点击石头，在这里输入不超过20字的想法。'),
 (4,10,'05-full.jpg',0,'02  填写天数和城市','示例：想和家人在湖边放松 · 3天 · 南京。主题自动归类。'),
 (10,14,'05-full.jpg',0,'03  点击向上箭头','提交后生成三套方案；等待过程已省略。'),
 (14,20,'03-options.jpg',510,'04  比较三个圆环','查看驾驶、里程与留白；“待查”表示数据尚未核实。'),
 (20,24,'04-selected.jpg',510,'05  点击圆环切换方案','这里选择苏州，依据动画与地图随方案切换。'),
 (24,34,None,890,'06  查看10秒依据动画','了解驾驶安排、需要核对的事项与取舍。'),
 (34,41,'05-full.jpg',1300,'07  查看地图路径','地图位于最下方，显示当前方案的出发点、目的地与路线。')]
(P/'timeline.json').write_text(json.dumps(scenes,ensure_ascii=False,indent=2),encoding='utf8')
anim=json.loads((P/'animation.json').read_text())
cache={f.name:Image.open(f).convert('RGB') for f in P.glob('*.jpg') if f.name.startswith(('0','anim-'))}
for name,y,h in [('input',0,570),('comparison',610,390),('map',1350,470)]:
 im=cache['05-full.jpg'];im.crop((0,y,im.width,min(y+h,im.height))).save(P/(name+'.png'))
cmd=['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s','1280x720','-r',str(FPS),'-i','-','-an','-c:v','libx264','-preset','fast','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',str(P/'walkthrough.mp4')]
proc=subprocess.Popen(cmd,stdin=subprocess.PIPE)
for n in range(41*FPS):
 t=n/FPS
 a,b,asset,y,title,caption=next(s for s in scenes if s[0]<=t<s[1])
 if asset is None:
  i=max(0,bisect.bisect_right([v['time'] for v in anim],t-a)-1);asset=anim[i]['file']
 im=cache[asset]; crop_h=round(540*im.width/1180)
 y=min(y,max(0,im.height-crop_h))
 shot=im.crop((0,y,im.width,y+crop_h)).resize((1180,540),Image.Resampling.LANCZOS)
 frame=Image.new('RGB',(W,H),'#f1f5f2');frame.paste(shot,(50,88))
 d=ImageDraw.Draw(frame);d.text((50,24),title,font=font,fill='#2c483d');d.text((50,653),caption,font=small,fill='#496256')
 d.text((1040,34),'自驾自由 2.0',font=small,fill='#657c70')
 d.rectangle((50,704,50+1180*(t/41),707),fill='#759b87')
 if 10<=t<14:
  # Highlight the actual submit control in the source capture.
  sx=1180/im.width;cx=769*sx+50;cy=297*sx+88
  d.ellipse((cx-29,cy-29,cx+29,cy+29),outline='#d69a6f',width=3)
 proc.stdin.write(frame.tobytes())
proc.stdin.close()
assert proc.wait()==0
metadata=subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration:stream=width,height,codec_name','-of','json',str(P/'walkthrough.mp4')],text=True)
(P/'verification.json').write_text(metadata,encoding='utf8')
subprocess.run(['ffmpeg','-v','error','-i',str(P/'walkthrough.mp4'),'-f','null','-'],check=True)
for sec in [2,7,12,17,22,27,31,38]:
 subprocess.run(['ffmpeg','-y','-v','error','-ss',str(sec),'-i',str(P/'walkthrough.mp4'),'-frames:v','1',str(P/f'check-{sec}.jpg')],check=True)
thumbs=[Image.open(P/f'check-{s}.jpg').resize((640,360)) for s in [2,7,12,17,22,27,31,38]]
sheet=Image.new('RGB',(1280,1440))
for i,im in enumerate(thumbs):sheet.paste(im,((i%2)*640,(i//2)*360))
sheet.save(P/'review.jpg')
print(metadata)

