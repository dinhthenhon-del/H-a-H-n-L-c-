// RGB color key with smooth alpha and dominant-channel spill suppression.
export function matte(p,{color,threshold,soft,spill,removeWhite=true,removeBlack=false,blackThreshold=12,width=0}){
 // Only key dark pixels connected to the frame border, preserving isolated dark details.
 const count=p.length/4, dark=new Uint8Array(removeBlack?count:0);
 if(removeBlack&&width>0){const queue=new Int32Array(count);let head=0,tail=0;
  const push=i=>{if(i<0||i>=count||dark[i])return;const j=i*4;if(Math.max(p[j],p[j+1],p[j+2])>blackThreshold+8)return;dark[i]=1;queue[tail++]=i;};
  for(let i=0;i<width;i++){push(i);push(count-width+i);}for(let i=0;i<count;i+=width){push(i);push(i+width-1);}
  while(head<tail){const i=queue[head++];if(i%width)push(i-1);if(i%width<width-1)push(i+1);push(i-width);push(i+width);}
 }
 const dominant=color.indexOf(Math.max(...color)),others=[0,1,2].filter(c=>c!==dominant);
 const chromatic=color[dominant]-Math.max(...others.map(c=>color[c]))>30;
 for(let i=0;i<p.length;i+=4){const d=Math.hypot(p[i]-color[0],p[i+1]-color[1],p[i+2]-color[2]);let a=removeWhite?Math.max(0,Math.min(1,(d-threshold)/Math.max(1,soft))):1;if(dark[i/4])a=Math.min(a,Math.max(0,Math.min(1,(Math.max(p[i],p[i+1],p[i+2])-blackThreshold)/8)));a=a*a*(3-2*a);p[i+3]=Math.round(p[i+3]*a);if(chromatic&&removeWhite&&a>0&&a<1){const cap=Math.max(p[i+others[0]],p[i+others[1]]);p[i+dominant]-=Math.max(0,p[i+dominant]-cap)*spill*(1-a);}}
 return p;
}
