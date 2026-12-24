import { chromium } from '/data/agent-home/DeepForagers/node_modules/playwright/index.mjs';import fs from 'fs';
const P='/data/agent-home/DeepForagers/icons/stamps/';const ids=['gannet_plunge_dive','bubble_net'],ts=['bronze','silver','gold'];
const imgs={};for(const i of ids)for(const t of ts)imgs[i+'-'+t]='data:image/png;base64,'+fs.readFileSync(P+i+'-'+t+'.png').toString('base64');
const b=await chromium.launch();const p=await b.newPage();
const out=await p.evaluate(async({imgs,ids,ts})=>{
const T={bronze:[[94,48,20],[196,124,74],[250,214,180]],silver:[[104,116,132],[184,194,206],[250,252,255]],gold:[[140,92,8],[226,176,50],[255,242,184]]};
const N=480,W=document.createElement('canvas');W.width=900;W.height=1200;const w=W.getContext('2d');w.fillStyle='#f6fafd';w.fillRect(0,0,900,1200);w.imageSmoothingQuality='high';
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
for(let k=0;k<ids.length;k++)for(let c=0;c<3;c++){const t=ts[c],im=new Image();im.src=imgs[ids[k]+'-'+t];await im.decode();
 w.drawImage(im,c*300+10,2*k*300+10,280,280);
 const C=document.createElement('canvas');C.width=C.height=N;const g=C.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.fillStyle='#fff';g.fillRect(0,0,N,N);g.drawImage(im,0,0,N,N);const D=g.getImageData(0,0,N,N),a=D.data;
 let x0=N,x1=0,y0=N,y1=0;const L=new Float32Array(N*N);for(let i=0;i<N*N;i++){L[i]=(a[i*4]*.3+a[i*4+1]*.59+a[i*4+2]*.11)/255;if(L[i]<.8){const x=i%N,y=i/N|0;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}}
 const cx=(x0+x1)/2,cy=(y0+y1)/2,R=(x1-x0)/2,[d,m,l]=T[t],pg=[246,250,253];
 for(let i=0;i<N*N;i++){const dx=(i%N-cx)/R,dy=((i/N|0)-cy)/R,r=Math.hypot(dx,dy),th=Math.atan2(dy,dx);
  let s=r<.635?.62+.30*Math.cos(2*(th+.9))*cl(r/.5)+.12*(1-r):(.5+.34*Math.cos(2*(th+.9))+.10*Math.cos(4*th+1))*.85+.08;
  s=cl(s+Math.exp(-(((r-.645)/.018)**2))*(-dx-dy)*.45+Math.exp(-(((r-.95)/.03)**2))*(-dx-dy)*.4);
  const ink=cl((L[i]-.1)/.8)**1.5,mk=cl((1-r)*R);
  for(let q=0;q<3;q++){const me=s<.5?d[q]+(m[q]-d[q])*cl(.35+1.3*s):m[q]+(l[q]-m[q])*(s-.5)*2,dk=d[q]*.42;a[i*4+q]=(dk+(me-dk)*ink)*mk+pg[q]*(1-mk)}a[i*4+3]=255}
 g.putImageData(D,0,0);w.drawImage(C,c*300+10,(2*k+1)*300+10,280,280)}
return W.toDataURL('image/png').split(',')[1]},{imgs,ids,ts});
fs.writeFileSync('coin-stamps-sample.png',Buffer.from(out,'base64'));await b.close();
