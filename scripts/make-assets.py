from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor, white
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.utils import ImageReader
from pypdf import PdfReader
import hashlib, json, shutil, subprocess, textwrap, zipfile
import imageio_ffmpeg

ROOT=Path(__file__).resolve().parents[1]
ART=ROOT/'artifacts'
DIST=ROOT/'dist'
PDFOUT=ROOT.parent/'output'/'pdf'
PDFOUT.mkdir(parents=True,exist_ok=True)
pdfmetrics.registerFont(TTFont('UI','C:/Windows/Fonts/segoeui.ttf'))
pdfmetrics.registerFont(TTFont('UIBold','C:/Windows/Fonts/segoeuib.ttf'))
NAVY=HexColor('#15243b');TEAL=HexColor('#006b5d');MUTED=HexColor('#526478')
W,H=1200,675
pdf=PDFOUT/'LumenSteps - Project Presentation.pdf'
c=canvas.Canvas(str(pdf),pagesize=(W,H))
c.setTitle('LumenSteps - Project Presentation')
c.setAuthor('Hariprasanth T')

def text(x,y,value,size=22,color=NAVY,bold=False,width=1050):
    c.setFont('UIBold' if bold else 'UI',size);c.setFillColor(color)
    for paragraph in value.split('\n'):
        line=''
        for word in paragraph.split():
            trial=(line+' '+word).strip()
            if pdfmetrics.stringWidth(trial,'UIBold' if bold else 'UI',size)>width and line:
                c.drawString(x,y,line);y-=size*1.4;line=word
            else:line=trial
        if line:c.drawString(x,y,line);y-=size*1.4
        y-=size*.3
    return y

def page(title,eyebrow):
    c.setFillColor(HexColor('#f4f7fa'));c.rect(0,0,W,H,fill=1,stroke=0)
    text(55,625,eyebrow.upper(),14,TEAL,True)
    text(55,575,title,36,NAVY,True)
    c.setStrokeColor(HexColor('#d1dce3'));c.line(55,42,W-55,42)
    text(55,23,'LumenSteps | Hariprasanth T | Built 9-10 Dec 2026',12,MUTED)

def image(name,x,y,width,height):
    im=Image.open(ART/name).convert('RGB')
    c.drawImage(ImageReader(im),x,y,width=width,height=height,preserveAspectRatio=True,anchor='c',mask='auto')

page('Learn one clear step at a time.','LumenSteps - accessible learning agent')
text(55,510,'A source-grounded study workbench with optional on-device semantic AI.',24,width=1060)
image('hero.jpg',55,90,690,365)
text(790,440,'Notes to evidence',24,TEAL,True,width=350)
text(790,390,'Small learning steps\nLearner-led recall\nAccessible reading controls\nVisible agent decisions',20,width=340)
text(55,66,'Same disclosed project: ConstructEd 2026 | Hack4Service: AcessHack | AGENTRA 2K26',14,MUTED)
c.showPage()

page('Reduce barriers to starting and continuing.','Problem and proposed solution')
text(55,500,'Dense notes can overwhelm a short study session. A learner also needs to see why a passage was selected and remain in control of review.',23,width=1040)
for x,heading,body in [
    (55,'Find relevant evidence','Paste notes and a goal. Retrieve cited source passages by meaning, or use a clearly labelled keyword fallback.'),
    (425,'Follow manageable steps','Set a short session length. Read one excerpt, open its source, and use reading preferences.'),
    (795,'Recall and revisit','Explain an idea. Inspect keyword coverage, request another review, and decide when to mark it complete.')]:
    c.setFillColor(white);c.roundRect(x,130,345,260,14,fill=1,stroke=0)
    text(x+20,350,heading,24,TEAL,True,width=305)
    text(x+20,295,body,21,width=300)
text(55,80,'Intended users: students seeking a less distracting, flexible reading and practice workflow.',19,MUTED)
c.showPage()

page('A retriever with an auditable tool loop.','Architecture and actual AI boundary')
steps=[('Source','Plain-text passages'),('Retriever','MiniLM cosine rank'),('Planner','Time-bounded path'),('Verifier','Exact provenance'),('Coach','Recall term coverage')]
for i,(title,body) in enumerate(steps):
    x=55+i*224;c.setFillColor(TEAL if i==1 else NAVY);c.roundRect(x,410,208,92,10,fill=1,stroke=0)
    text(x+14,467,title,21,white,True,width=180);text(x+14,435,body,14,white,width=180)
text(55,355,'A learner-requested review feeds back to a deterministic replanner. The trace names the tool, evidence and action.',21,width=1050)
image('ai-trace.jpg',55,80,560,235)
text(650,290,'Real AI, precisely scoped',23,TEAL,True,width=480)
text(650,245,'Quantized MiniLM embeddings run through Transformers.js and WebAssembly on the device. Planning, checking and replanning are deterministic code, not independent LLMs.',20,width=480)
text(650,110,'No paid model API or student account is required.',18,MUTED,width=480)
c.showPage()

page('Different ways to read. One shared source.','Accessibility and privacy')
image('accessibility.jpg',55,125,680,380)
text(780,495,'Reading controls',24,TEAL,True,width=350)
text(780,450,'Focus mode\nLarger text and spacing\nHigh contrast\nKeyboard focus\nOptional read-aloud\nText-only core workflow',20,width=350)
text(55,85,'Notes stay in browser memory. Saving is explicit. Clear removes the saved session from localStorage.',19,width=1080)
text(55,57,'External services serve fonts/library/model assets. No app code sends note content to them.',15,MUTED,width=1080)
c.showPage()

page('Verified behaviour, explicit limits.','Evaluation and limitations')
text(55,500,'Verified in the built-in browser',25,TEAL,True,width=520)
text(55,450,'Real MiniLM model load and semantic rank\nSource citation and exact-excerpt trace\nRecall feedback and requested review\nReading controls operated\nSave/reload/restore retained 1 of 6 completed steps\nSeven automated core checks passed',20,width=535)
text(650,500,'Limits that remain',25,TEAL,True,width=490)
text(650,450,'Source provenance is not source truth.\nKeyword coverage is not factual grading.\nSimilarity may retrieve an imperfect match.\nFirst-use model download needs network/memory.\nEnglish is the tested baseline.\nNo formal accessibility audit or real-user study.',20,width=485)
text(55,95,'Next: learner feedback, multilingual evaluation, stronger recall checks and offline model packaging.',20,MUTED,width=1080)
c.showPage()

page('Try it. Inspect it. Reproduce it.','Links, originality and contribution')
links=[('Working app','https://lumensteps-404.zestycarrot6.chatgpt.site'),('Public code','https://github.com/ihariprasanth/lumensteps'),('Model attribution','https://huggingface.co/Xenova/all-MiniLM-L6-v2')]
y=500
for label,url in links:
    y=text(55,y,label,21,TEAL,True,width=1080)
    y=text(55,y,url,20,width=1080)
    c.linkURL(url,(55,y+8,W-55,y+43),relative=0,thickness=0);y-=16
text(55,245,'Owner: Hariprasanth T | Team 404 | Solo entry',23,NAVY,True,width=1080)
text(55,200,'Code and original HTTP sample were created for this project on 9-10 Dec 2026. See the submitted tools disclosure for development resources.',20,width=1060)
text(55,120,'Same-project entries are disclosed across all three events. App code: MIT. MiniLM/Transformers.js: Apache-2.0. Fonts: SIL Open Font License.',18,MUTED,width=1060)
c.showPage();c.save()
assert len(PdfReader(pdf).pages)==6
shutil.copy2(pdf,DIST/'lumensteps-project.pdf')

font=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',26)
small=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',17)
clips=[
 ('hero.jpg','LumenSteps turns notes into a manageable, source-grounded learning path. Built by Hariprasanth T.',18),
 ('focus.jpg','Start with original sample notes or your own text. The planner selects cited passages for a short session. Focus mode hides introductory content.',20),
 ('ai-trace.jpg','This real browser run loaded MiniLM locally. Semantic retrieval ranked passage S3 at cosine similarity 0.637. The trace explains retrieval, planning and exact-source verification.',22),
 ('recall.jpg','Recall practice checks source-term coverage. Here the explanation covers the terms. This is a review prompt, not a grade or a claim that the answer is factually correct.',20),
 ('review.jpg','The learner requests another look. A replanner adds a review step and updates the estimated session duration. The learner decides when to mark a step complete.',20),
 ('accessibility.jpg','Focus mode, high contrast, larger text and wider spacing are real working controls. Optional read-aloud uses browser voices. The core experience does not require audio.',20),
 ('hero.jpg','Export a plan or save progress on this device. New project built 9-10 December 2026; same disclosed entry across three events. No real-student trial or accessibility certification is claimed.',15)
]
frames=ART/'video-frames';frames.mkdir(exist_ok=True)
manifest=[];concat=[]
for i,(filename,caption,seconds) in enumerate(clips):
    src=Image.open(ART/filename).convert('RGB');src.thumbnail((1250,550))
    frame=Image.new('RGB',(1280,720),'#15243b');frame.paste(src,((1280-src.width)//2,8))
    d=ImageDraw.Draw(frame)
    for n,line in enumerate(textwrap.wrap(caption,91)):
        d.text((25,570+n*32),line,font=font,fill='#ffffff')
    d.text((25,696),'Genuine browser captures | Captioned walkthrough | No simulated results or voice imitation',font=small,fill='#bed9cf')
    path=frames/f'clip-{i}.png';frame.save(path)
    concat += ["file '"+path.as_posix()+"'",f'duration {seconds}']
    manifest.append({'image':filename,'seconds':seconds,'caption':caption,'sha256':hashlib.sha256((ART/filename).read_bytes()).hexdigest()})
concat.append("file '"+path.as_posix()+"'")
(frames/'frames.txt').write_text('\n'.join(concat),encoding='utf-8')
subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-y','-f','concat','-safe','0','-i',str(frames/'frames.txt'),'-c:v','libx264','-r','24','-pix_fmt','yuv420p','-t','135','-movflags','+faststart',str(ART/'lumensteps-demo.mp4')],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
(ART/'demo-capture-manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8')
shutil.copy2(ART/'lumensteps-demo.mp4',DIST/'lumensteps-demo.mp4')
(DIST/'screenshots').mkdir(exist_ok=True)
for filename in ['hero.jpg','focus.jpg','ai-trace.jpg','recall.jpg','review.jpg','accessibility.jpg']:
    shutil.copy2(ART/filename,DIST/'screenshots'/filename)
with zipfile.ZipFile(ART/'lumensteps-source.zip','w',zipfile.ZIP_DEFLATED) as z:
    for folder in ['dist','tests','scripts']:
        for file in sorted((ROOT/folder).rglob('*')):
            if file.is_file():z.write(file,file.relative_to(ROOT))
    if (ART/'judge-tools-disclosure.txt').exists():
        z.write(ART/'judge-tools-disclosure.txt','JUDGE_TOOLS_DISCLOSURE.txt')
    for name in ['README.md','LICENSE','.gitignore']:
        z.write(ROOT/name,name)
print('PDF: '+str(pdf))
print('Video: 135 seconds; '+str((ART/'lumensteps-demo.mp4').stat().st_size)+' bytes')
print('Source archive: '+str(ART/'lumensteps-source.zip'))
