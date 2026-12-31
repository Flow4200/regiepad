/* Régie Pad, moteur de la projection. Créé le 31/12/2026.
   Visuels maison + presets MilkDrop (Butterchurn), transitions, titre qui se fond dans l'image. */
(function(){
const DOSSIER=document.currentScript.src.replace(/[^/]*$/,'');
let presets=null,noms=[],chargement=null;
function script(src){return new Promise((ok,ko)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=ko;document.head.appendChild(s)})}
function charger(){return chargement||(chargement=Promise.all([script(DOSSIER+'butterchurn.min.js'),fetch(DOSSIER+'presets.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json()})]).then(([,p])=>{presets=p;noms=Object.keys(p).sort()}).catch(e=>{chargement=null;throw e}))}
let police=null;function chargerPolice(){return police||(police=new FontFace('Goldman',`url(${DOSSIER}goldman.woff2)`,{weight:'700'}).load().then(f=>document.fonts.add(f)).catch(()=>{}))}

window.MoteurProjection=function(hote,opts){
const c=document.createElement('canvas'),dessus=document.createElement('canvas'),chiffre=document.createElement('div');
c.style.cssText=dessus.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%;display:block';dessus.style.pointerEvents='none';
chiffre.style.cssText='position:absolute;top:10px;right:14px;font:700 18px Goldman,system-ui,sans-serif;color:#fff;opacity:0;transition:opacity .4s;pointer-events:none;text-shadow:0 0 6px #000';
hote.append(c,dessus,chiffre);chargerPolice();
const gl=c.getContext('webgl',{antialias:false,preserveDrawingBuffer:false});if(!gl)throw Error('WebGL indisponible');gl.getExtension('OES_standard_derivatives');
let K=0,V=0,M=0,E=0,T=0;
const commun=`#extension GL_OES_standard_derivatives : enable
precision highp float;uniform vec2 R;uniform float T,K,V,M,H,E;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
vec3 pal(float x){return .5+.5*cos(6.283*(x+vec3(0.,.33,.67)));}
mat2 rot(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
`;
/* Les visuels. calme:1 = choisi sur un break ; calme:0 = choisi sur un drop */

const scenes=[
{nom:'MilkDrop',milk:1,dessin:1,fs:`uniform sampler2D S;void main(){gl_FragColor=texture2D(S,gl_FragCoord.xy/R);}`},
{nom:'Sphère de particules',calme:0,fs:`void main(){vec2 u=(gl_FragCoord.xy-.5*R)/R.y;vec3 col=vec3(.01,.01,.03)+vec3(.05,.02,.12)*fb(u*2.+T*.1);
for(int i=0;i<150;i++){float f=float(i);float y=1.-2.*(f+.5)/150.,r=sqrt(1.-y*y),a=f*2.39996;vec3 p=vec3(cos(a)*r,y,sin(a)*r);
p*=.55+K*.35*h(vec2(f,3.))+.18*sin(T*2.+f*.3)*V;p.xz*=rot(T*.45);p.yz*=rot(T*.27);float z=1.8+p.z;vec2 q=p.xy/z*1.25;float d=length(u-q);
col+=pal(f/300.+.5+T*.03)*(.0016+.0022*K)/(d*d*z*z*3.+.0006)*.45;}
gl_FragColor=vec4(col,1.);}`},
{nom:'Cœur en 3D',calme:0,dessin:1,fs:`uniform sampler2D S;void main(){gl_FragColor=texture2D(S,gl_FragCoord.xy/R);}`},
{nom:'Matière organique',calme:1,remue:1,fs:`uniform vec4 Q[10];uniform vec2 F;uniform sampler2D Z;uniform float G;
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float f2(vec2 p){float s=0.,a=.53;for(int i=0;i<4;i++){s+=a*n2(p);p=mat2(1.53,1.29,-1.29,1.53)*p+3.1;a*=.48;}return s;}
void main(){vec2 uv=gl_FragCoord.xy/R,u=(gl_FragCoord.xy-.5*R)/R.y*2.;vec2 u0=u;float t=T*.22;
for(int i=0;i<10;i++){vec2 d=u-Q[i].xy;float m=length(Q[i].zw),f=exp(-dot(d,d)*1.6);float an=(Q[i].z-Q[i].w)*f*2.6;d=mat2(cos(an),-sin(an),sin(an),cos(an))*d;u=Q[i].xy+d-Q[i].zw*f*.9;u+=G*m*f*.12*vec2(sin(d.y*9.+T*4.),cos(d.x*9.-T*4.));}
u-=F;vec2 q=vec2(f2(u+t),f2(u+vec2(5.2,1.3)-t));vec2 r=vec2(f2(u+2.8*q+vec2(1.7,9.2)+t*.7),f2(u+2.8*q+vec2(8.3,2.8)-t*.5));float f=f2(u+(2.9+K*.8+G*1.4)*r);
vec3 col=mix(vec3(.02,.03,.13),vec3(0.,.72,.8),clamp(f*f*2.3,0.,1.));col=mix(col,vec3(.55,.18,.92),clamp(length(q)*.95-.22,0.,1.));col=mix(col,vec3(1.,.55,.22),clamp(r.x*r.x*1.8-.35,0.,1.));
float e=abs(fract(f*5.-T*.25)-.5);col+=vec3(.55,.85,1.)*smoothstep(.3,0.,e)*(.07+.3*K);col*=f*1.35+.4+.3*K+.35*G;
/* traces : l'image d'avant, entraînée, reste un moment */
vec2 w=(uv-.5)*(1.-.008-.03*G)+.5+vec2(sin(u0.y*3.+T),cos(u0.x*3.-T))*(.002+.012*G);vec3 av=texture2D(Z,w).rgb;col=mix(col,max(col,av*(.95)),.55+.3*G);
col=mix(col,col.gbr*1.5,G*.45);gl_FragColor=vec4(col,1.);}`},
{nom:'Paysage sans fin',calme:1,fs:`float crete(float x,float g){return fb(vec2(x,g))-.45+(n(vec2(x*9.,g))-.5)*.06;}
vec3 ciel(vec2 u){vec3 c=mix(vec3(1.,.55,.3),vec3(.55,.2,.45),smoothstep(0.,.18,u.y));c=mix(c,vec3(.04,.05,.18),smoothstep(.12,.55,u.y));
vec2 s=u-vec2(.22,.09+.02*sin(T*.05));float d=length(s);c+=vec3(1.,.7,.4)*(.035/(d+.06))*(.7+.5*K);c=mix(c,vec3(1.,.93,.75),smoothstep(.07,.062,d));
float nu=fb(vec2(u.x*2.+T*.05,u.y*9.));c=mix(c,vec3(1.,.6,.5),smoothstep(.55,.8,nu)*smoothstep(.45,.1,u.y)*.55);
float au=fb(vec2(u.x*3.-T*.09,T*.04));float ru=smoothstep(.22,0.,abs(u.y-.34-.16*(au-.5)*2.))*smoothstep(.35,.7,fb(vec2(u.x*14.+au*6.,T*.1)));c+=mix(vec3(.1,1.,.6),vec3(.5,.3,1.),u.y*1.8)*ru*(.12+.55*V+.3*K);
c+=step(.997,h(floor(u*260.)))*smoothstep(.2,.5,u.y)*(.6+.4*sin(T*3.+u.x*90.));return c;}
vec3 monde(vec2 u){vec3 c=ciel(u);for(int i=0;i<5;i++){float f=float(i),p=f/4.;float x=u.x*(1.4+f*.25)+T*(.015+.05*p*p)+f*7.3;
float y=crete(x,f*3.1)*(.34-.03*f)+.11-.055*f;float d=u.y-y;vec3 m=mix(vec3(.5,.25,.42),vec3(.015,.02,.05),pow(p,.7));
m+=vec3(1.,.55,.35)*smoothstep(.012,0.,-d)*(.35-.28*p);m=mix(m,vec3(.75,.38,.45),smoothstep(-.02,-.14,d)*(.55-.5*p));c=mix(c,m,smoothstep(.0025,-.0025,d));}return c;}
void main(){vec2 u=(gl_FragCoord.xy-.5*R)/R.y;u.y+=.12;float eau=-.14;vec3 col;
if(u.y>eau)col=monde(u);else{float d=eau-u.y;vec2 m=vec2(u.x,eau+d);m.x+=(n(vec2(u.x*14.,d*90./(1.+d*8.)-T*.9))-.5)*(.015+d*.12+K*.02);col=monde(m)*vec3(.55,.62,.8)*(1.-d*.7);
float e=n(vec2(u.x*30./(d*6.+.3),1./(d+.05)*3.+T));col+=vec3(1.,.6,.35)*smoothstep(.72,.95,e)*exp(-abs(u.x-.22)*7.)*(.6+K);}
gl_FragColor=vec4(col,1.);}`},
{nom:'Psychédélique',calme:0,fs:`void main(){vec2 u=(gl_FragCoord.xy-.5*R)/R.y;float a=atan(u.y,u.x),r=length(u);float s=6.283/8.;a=abs(mod(a+T*.15,s)-s*.5);vec2 p=vec2(cos(a),sin(a))*r;
vec3 col=vec3(0.);float z=1.25+.25*sin(T*.3)-K*.18;p*=z;
for(int i=0;i<6;i++){float f=float(i);p=abs(p)/clamp(dot(p,p),.18,1.4)-vec2(.82+.1*sin(T*.21),.55+.12*cos(T*.17)+M*.15);p*=rot(.3*sin(T*.11)+f*.1);
float l=abs(sin(length(p)*5.-T*2.+f));col+=pal(f*.14+r*.6-T*.12)*(.05+.05*K)/(l+.08);}
col=pow(col*.8,vec3(1.5));gl_FragColor=vec4(col*(1.+.5*V+.4*K),1.);}`}];

const NOMS_TR=['Fondu','Tourbillon','Liquide','Emporté','Empreinte','Traversée'];
/* La transition : A = l'ancien visuel, B = le nouveau, P = l'image précédente, p = avancement */
const transition=`precision highp float;uniform sampler2D A,B,P;uniform vec2 R;uniform float p,T,K;uniform int m;
float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
vec2 tourne(vec2 d,float a){return mat2(cos(a),-sin(a),sin(a),cos(a))*d;}
void main(){vec2 u=gl_FragCoord.xy/R,d=u-.5;d.x*=R.x/R.y;float s=smoothstep(0.,1.,p),l=length(d);vec2 inv=vec2(R.y/R.x,1.);vec3 c;
if(m==0)c=mix(texture2D(A,u).rgb,texture2D(B,u).rgb,s);
else if(m==1){vec2 a=tourne(d,s*s*7.*(1.-l))*(1.+s*1.5);vec2 b=tourne(d,-(1.-s)*(1.-s)*5.*(1.-l));c=mix(texture2D(A,a*inv+.5).rgb,texture2D(B,b*inv+.5).rgb,smoothstep(.2,.85,p));}
else if(m==2){float q=n(d*3.+T*.2)*.65+n(d*9.)*.35;float k=smoothstep(q-.14,q+.14,p*1.3-.15);vec2 g=vec2(n(d*5.+T)-.5,n(d*5.-T)-.5)*.2;c=mix(texture2D(A,u+g*s).rgb,texture2D(B,u-g*(1.-s)).rgb,k);c+=vec3(.5,.8,1.)*k*(1.-k)*.5;}
else if(m==3){vec2 a=tourne(d,.018+.012*sin(T))*(.978-.02*K);a+=vec2(n(d*4.+T*.5)-.5,n(d*4.-T*.5)-.5)*.012;vec3 v=texture2D(P,a*inv+.5).rgb*.992;vec3 b=texture2D(B,u).rgb;c=mix(v,b,.015+p*p*p*p);c=max(c,b*s*s);}
else if(m==4){vec3 a=texture2D(A,u).rgb,b=texture2D(B,u).rgb;float bosse=sin(p*3.14159);vec2 g=(a.rg-.5)*.22*bosse;b=texture2D(B,u+g).rgb;c=mix(a,b*(.6+a*.9*bosse+.4*(1.-bosse)),smoothstep(0.,.55,p));c=mix(c,texture2D(B,u).rgb,smoothstep(.75,1.,p));}
else{vec3 a=texture2D(A,d*inv*(1.-s*.92)+.5).rgb;float e=s*1.25;vec3 b=texture2D(B,d*inv*(1.6-.6*s)+.5).rgb;c=mix(a*(1.+s),b,smoothstep(e,e-.22,l));c+=vec3(1.,.9,.8)*smoothstep(.07,0.,abs(l-e+.1))*sin(p*3.14159)*.5;}
gl_FragColor=vec4(c,1.);}`;
/* Le titre : posé sur une couche qui garde une traînée, puis emporté */
const traine=`precision highp float;uniform sampler2D P,X,S;uniform vec2 R;uniform float T,pose,w,age;uniform int m;
float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
vec2 tourne(vec2 d,float a){return mat2(cos(a),-sin(a),sin(a),cos(a))*d;}
void main(){vec2 u=gl_FragCoord.xy/R,d=u-.5;d.x*=R.x/R.y;vec2 inv=vec2(R.y/R.x,1.);vec2 a=d;
a+=vec2(n(d*5.+T)-.5,n(d*5.-T)-.5)*.022*w;a+=(texture2D(S,u).rg-.4)*.035*w;if(m==0)a=tourne(a,.05*w)*(1.-.025*w);else if(m==1)a*=1.-.06*w;else{a.y-=.008*w;a.x+=sin(d.y*18.+T*4.)*.008*w;}
vec4 v=texture2D(P,a*inv+.5)*mix(1.,.93,w)*step(.0001,w);v=max(v-w*.004,0.);
float e=1.+.7*pow(max(0.,1.-age/.6),2.);vec4 x=texture2D(X,tourne(d,(e-1.)*.25)*inv/e+.5)*pose;
gl_FragColor=vec4(x.rgb+v.rgb*(1.-x.a),x.a+v.a*(1.-x.a));}`;
const final=`precision highp float;uniform sampler2D A,X;uniform vec2 R;uniform float f,z;void main(){vec2 u=gl_FragCoord.xy/R;vec4 t=texture2D(X,u);vec2 q=(u-.5)*(1.-.09*z)+.5;vec3 s=texture2D(A,q+(t.rg-t.a*.5)*.04*f).rgb*(1.+.12*z);vec3 net=s*(1.-t.a)+t.rgb;vec3 fondu=s+t.a*(s*1.5+.12);gl_FragColor=vec4(mix(net,fondu,f),1.);}`;
function prog(fs){const p=gl.createProgram();for(const[t,src]of[[gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'],[gl.FRAGMENT_SHADER,fs]]){const o=gl.createShader(t);gl.shaderSource(o,src);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));gl.attachShader(p,o)}
 gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);const u={};return{p,u:k=>k in u?u[k]:u[k]=gl.getUniformLocation(p,k)}}

/* La surface d'un cœur bombé en 3D : on cherche, dans 1500 directions, où s'arrête le volume */
const forme=(x,y,z)=>{const a=x*x+2.25*y*y+z*z-1;return a*a*a-x*x*z*z*z-.1125*y*y*z*z*z};
const points=[];for(let i=0;i<1500;i++){const h=1-2*(i+.5)/1500,r=Math.sqrt(1-h*h),a=i*2.39996,d=[Math.cos(a)*r,Math.sin(a)*r,h];let bas=0,haut=2;for(let k=0;k<24;k++){const m=(bas+haut)/2;forme(d[0]*m,d[1]*m,d[2]*m)<0?bas=m:haut=m}
 const p=d.map(v=>v*bas),e=.001,n=[0,1,2].map(j=>{const q=[...p],o=[...p];q[j]+=e;o[j]-=e;return forme(...q)-forme(...o)}),l=Math.hypot(...n)||1;
 points.push({x:p[0],y:p[2]-.1-.3*Math.exp(-p[0]*p[0]*16)*Math.max(0,p[2]),z:p[1],nx:n[0]/l,ny:n[2]/l,nz:n[1]/l,h:Math.abs(Math.sin(i*91.7))%1,g:Math.abs(Math.sin(i*47.3))%1})}
function chemin(g,x,y,r){g.beginPath();g.moveTo(x,y+r*.9);g.bezierCurveTo(x-r*1.7,y-r*.2,x-r*.8,y-r*1.3,x,y-r*.45);g.bezierCurveTo(x+r*.8,y-r*1.3,x+r*1.7,y-r*.2,x,y+r*.9);g.fill()}
const petits=Array.from({length:14},(_,i)=>{const x=document.createElement('canvas');x.width=x.height=64;const g=x.getContext('2d'),l=14+i*5.200,d=g.createRadialGradient(24,22,2,32,32,32);d.addColorStop(0,`hsl(345,100%,${Math.min(94,l+32)}%)`);d.addColorStop(.5,`hsl(343,92%,${l}%)`);d.addColorStop(1,`hsl(335,90%,${l*.6}%)`);g.fillStyle=d;chemin(g,32,32,24);return x});
const toile=document.createElement('canvas'),txCoeur=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,txCoeur);for(const[k,v]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v);
/* souffle : part d'un coup sur le kick, puis les petits cœurs reviennent */
let souffle=0,avantC=0,kc=0,ne=-9,fe=0;
function dessinerCoeur(){const n=performance.now()/1000,dc=Math.min(.1,n-avantC);avantC=n;/* un éclatement par kick : on part vite, on revient vite */
 if(K>.45&&K>kc+.12&&n-ne>.3){ne=n;fe=K}kc=K;const age=n-ne;souffle=age<.55?fe*Math.sin(Math.PI*Math.min(1,Math.pow(age/.55,.55))):0;const w=W,h=Hh;if(toile.width!=w||toile.height!=h){toile.width=w;toile.height=h}const g=toile.getContext('2d'),cx=w/2,cy=h/2;
 let d=g.createRadialGradient(cx,cy,0,cx,cy,w*.6);d.addColorStop(0,`hsl(338,75%,${11+9*K}%)`);d.addColorStop(1,'#07010a');g.fillStyle=d;g.fillRect(0,0,w,h);
 for(let i=0;i<60;i++){const z=Math.abs(Math.sin(i*12.9))%1,x=(Math.abs(Math.sin(i*78.2))*7%1)*w,y=h-((Math.abs(Math.sin(i*37.7))*5%1)*h+T*h*(.02+.05*z))%h;g.globalAlpha=.12+.25*z;g.fillStyle='#ff5c8d';chemin(g,x,y,h*(.006+.014*z))}g.globalAlpha=1;
 const a=Math.sin(T*.42)*.7,ca=Math.cos(a),sa=Math.sin(a),b=.12+.1*Math.sin(T*.27),cb=Math.cos(b),sb=Math.sin(b),echelle=h*.34*(1+K*.1);
 const vus=points.map(p=>{const vol=souffle*(.28+.42*p.h+E*.25),gonf=1+vol,q=vol*.75,x=p.x*gonf+Math.sin(p.h*40+p.g*9)*q*.6,y=p.y*gonf+Math.sin(p.g*63)*q*.6,z=p.z*gonf+Math.cos(p.g*55+p.h*7)*q*.6;
  const x1=x*ca+z*sa,z1=-x*sa+z*ca,y1=y*cb-z1*sb,z2=y*sb+z1*cb,nx=p.nx*ca+p.nz*sa,nz1=-p.nx*sa+p.nz*ca,ny=p.ny*cb-nz1*sb,nz=p.ny*sb+nz1*cb;
  const persp=3.4/(3.4+z2),lum=Math.max(0,-.45*nx+.55*ny-.7*nz),reflet=Math.pow(lum,9);return{z:z2,px:cx+x1*echelle*persp,py:cy-y1*echelle*persp,r:h*.0155*persp*(1+.25*p.g+souffle*p.h*.8),l:Math.min(13,Math.max(0,(.12+.72*lum+.5*reflet-z2*.12+K*.1)*13|0))}}).sort((m,n)=>n.z-m.z);
 for(const v of vus)g.drawImage(petits[v.l],v.px-v.r*1.33,v.py-v.r*1.33,v.r*2.66,v.r*2.66);
 if(souffle>.25){g.globalCompositeOperation='lighter';let e=g.createRadialGradient(cx,cy,0,cx,cy,h*.8);e.addColorStop(0,`rgba(255,150,200,${.5*souffle})`);e.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=e;g.fillRect(0,0,w,h);
  for(let j=0;j<7;j++){const a=Math.random()*6.283;let x=cx+Math.cos(a)*h*.12,y=cy+Math.sin(a)*h*.12;g.beginPath();g.moveTo(x,y);for(let i=1;i<=9;i++){const d=h*.12+i*w*.06;g.lineTo(cx+Math.cos(a)*d+(Math.random()-.5)*h*.09,cy+Math.sin(a)*d+(Math.random()-.5)*h*.09)}
   g.strokeStyle='#ff4fa0';g.globalAlpha=souffle*.35;g.lineWidth=h*.022;g.stroke();g.strokeStyle='#ffe4f2';g.globalAlpha=souffle;g.lineWidth=h*.004;g.stroke()}g.globalAlpha=1;g.globalCompositeOperation='source-over'}
 gl.bindTexture(gl.TEXTURE_2D,txCoeur);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,toile)}

/* Les coups qui remuent la matière : dix poussées, et un courant qui avance à chaque kick */
let gros=0,precedente=null;
const coups=Array.from({length:10},()=>({x:9,y:9,dx:0,dy:0,f:0,age:9})),courant={x:0,y:0,bx:0,by:0};let prochain=0,kAvant=0,quand=0;
function remuer(){const n=performance.now()/1000,dt=Math.min(.1,n-quand);quand=n;
 gros*=Math.exp(-dt/.45);
 if(K>.35&&K>kAvant+.12){const fort=K>.72,l=W/Hh*.9;if(fort)gros=1;
  for(let i=0;i<(fort?3:1);i++){const c=coups[prochain++%10],a=Math.random()*6.283,p=K*(fort?1.25:.75);c.x=(Math.random()*2-1)*l;c.y=(Math.random()*2-1)*.8;c.dx=Math.cos(a)*p;c.dy=Math.sin(a)*p;c.age=0}
  const a=Math.random()*6.283,av=(fort?.24:.11)*K;courant.bx+=Math.cos(a)*av;courant.by+=Math.sin(a)*av}
 kAvant=K;for(const c of coups){c.age+=dt;c.f=(1-Math.exp(-c.age/.16))*Math.exp(-c.age/11)}courant.x+=(courant.bx-courant.x)*Math.min(1,dt*6);courant.y+=(courant.by-courant.y)*Math.min(1,dt*6)}
const toileMilk=document.createElement('canvas'),txMilk=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,txMilk);for(const[k,v]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v);
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));
let viz=null,vizW=0,vizH=0,audioViz=null,octets=null;
function dessinerMilk(){if(!viz)return;if(vizW!=W||vizH!=Hh){vizW=W;vizH=Hh;toileMilk.width=W;toileMilk.height=Hh;viz.setRendererSize(W,Hh)}
 viz.render({audioLevels:{timeByteArray:octets,timeByteArrayL:octets,timeByteArrayR:octets}});
 gl.bindTexture(gl.TEXTURE_2D,txMilk);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,toileMilk)}
function visuel(i,dest,val){if(scenes[i].milk){dessinerMilk();passe(P[i],dest,{S:txMilk},val);return}if(scenes[i].remue){remuer();gl.useProgram(P[i].p);gl.uniform4fv(P[i].u('Q[0]'),coups.flatMap(c=>[c.x,c.y,c.dx*c.f,c.dy*c.f]));gl.uniform2f(P[i].u('F'),courant.x,courant.y);gl.uniform1f(P[i].u('G'),gros);passe(P[i],dest,{Z:precedente},val);return}if(scenes[i].dessin){dessinerCoeur();passe(P[i],dest,{S:txCoeur},val)}else passe(P[i],dest,{},val)}
const P=scenes.map(s=>prog(commun+s.fs)),PT=prog(transition),PR=prog(traine),PF=prog(final);
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);

function texture(){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const[k,v]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t}
let W=0,Hh=0,cib={};function cible(w,h){const t=texture();gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,f}}
const txTitre=texture();gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
function tailles(w,h){W=w;Hh=h;c.width=w;c.height=h;for(const x of Object.values(cib)){gl.deleteTexture(x.t);gl.deleteFramebuffer(x.f)}for(const k of['A','B','O0','O1','T0','T1'])cib[k]=cible(w,h)}
function passe(pr,dest,tex,val){gl.useProgram(pr.p);gl.bindFramebuffer(gl.FRAMEBUFFER,dest?dest.f:null);gl.viewport(0,0,W,Hh);let i=0;for(const[k,t]of Object.entries(tex)){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(pr.u(k),i++)}
 gl.uniform2f(pr.u('R'),W,Hh);for(const[k,v]of Object.entries(val)){if(k=='m')gl.uniform1i(pr.u(k),v);else gl.uniform1f(pr.u(k),v)}gl.drawArrays(gl.TRIANGLES,0,3);gl.activeTexture(gl.TEXTURE0)}

function peindreTitre(nom){const x=document.createElement('canvas');x.width=W;x.height=Hh;const g=x.getContext('2d');let t=Math.round(W*.048),lignes;
 const couper=()=>{g.font='700 '+t+'px Goldman,system-ui,sans-serif';const l=[''];for(const m of nom.replace(/_/g,' ').split(/\s+/)){const e=(l[l.length-1]+' '+m).trim();if(l[l.length-1]&&g.measureText(e).width>W*.84)l.push(m);else l[l.length-1]=e}return l};
 /* titre long : plusieurs lignes, puis on réduit la taille s'il le faut */
 lignes=couper();while(t>12&&(lignes.length>3||lignes.some(l=>g.measureText(l).width>W*.86))){t-=2;lignes=couper()}
 g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';lignes.forEach((l,i)=>g.fillText(l,W/2,Hh/2+(i-(lignes.length-1)/2)*t*1.18));
 gl.bindTexture(gl.TEXTURE_2D,txTitre);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,x);titreT=0;titreM=(titreM+1)%3}
/* ---------- conduite : choix des visuels, rythme, messages ---------- */
let actuel=1+Math.random()*5|0,ancien=actuel,prog_=1,dureeTr=2.7,mode=0,depuis=0,temps=0,calme=false,titreT=-9,titreM=0,tenue=1.7,attente=null,iO=0,iT=0,auto=true,pic=.08,av=0,dern=0,avant=0,boucle=0,mort=false;
let preset=null,histo=[],notes=Object.assign({},opts.notes),effets=[],finChiffre=0;
const POIDS=[0,.15,.5,1,2.5,6],cle=()=>scenes[actuel].milk?preset:'rp:'+scenes[actuel].nom,note_=k=>notes[k]||3;
const titreVisuel=()=>scenes[actuel].milk?preset:scenes[actuel].nom;
function tirer(genre){const maison=scenes.map((s,i)=>i).filter(i=>!scenes[i].milk&&i!=actuel&&(genre===undefined||!!scenes[i].calme==genre));
 const pm=noms.map(n=>histo.includes(n)?0:POIDS[note_(n)]),tm=pm.reduce((a,b)=>a+b,0),base=tm?tm*.3/.7/5:1,pr=maison.map(i=>POIDS[note_('rp:'+scenes[i].nom)]*base);
 let x=Math.random()*(tm+pr.reduce((a,b)=>a+b,0));for(let j=0;j<maison.length;j++)if((x-=pr[j])<=0)return{i:maison[j]};for(let j=0;j<noms.length;j++)if((x-=pm[j])<=0&&pm[j])return{i:0,p:noms[j]};return{i:maison[0]===undefined?1:maison[0]}}
const passes=[];
function aller(v,moment,sansMemoire){if(!v)return;if(v.i===actuel&&(!v.p||v.p===preset))return;if(!sansMemoire){passes.push({i:actuel,p:preset});if(passes.length>50)passes.shift()}
 const memeMilk=scenes[v.i].milk&&scenes[actuel].milk;
 if(v.p){preset=v.p;histo.push(preset);if(histo.length>60)histo.shift();try{viz.loadPreset(presets[preset],memeMilk?(moment=='drop'?1.4:2.7):0)}catch(e){console.warn(preset,e)}}
 depuis=0;if(memeMilk){actuel=v.i}else{ancien=actuel;actuel=v.i;prog_=0;let t=Math.random()*6|0;if(t==mode)t=(t+1)%6;mode=t;dureeTr=moment=='drop'?1.4:moment=='break'?3.8:2.7;if(t==3)dureeTr+=1.2}
 if(opts.surChangement)opts.surChangement(titreVisuel())}
function mesure(moment){if(!auto||depuis<10)return;if(moment)aller(tirer(scenes[actuel].milk?undefined:moment=='break'),moment);else if(depuis>22)aller(tirer())}
function texte(t,duree){if(!t||!W)return;chargerPolice().then(()=>{if(mort)return;peindreTitre(String(t).slice(0,160));tenue=duree||1.7})}
/* Les petits envois de la régie, posés par-dessus */
const g2=dessus.getContext('2d');
function coeurs(){const w=dessus.width,h=dessus.height;effets.push({type:'c',t:0,dur:4,l:Array.from({length:90},()=>{const a=Math.random()*6.283,v=.15+Math.random()*.55;return{vx:Math.cos(a)*v*h,vy:Math.sin(a)*v*h-.25*h,r:h*(.012+Math.random()*.03),c:`hsl(${335+Math.random()*25},95%,${50+Math.random()*25}%)`}})})}
function danseurs(){effets=effets.filter(e=>e.type!='d');effets.push({type:'d',t:0,dur:12})}
const alea=i=>{const x=Math.sin(i*127.1+31.7)*43758.5453;return x-Math.floor(x)};
function trait(g,e,col,...p){g.strokeStyle=col;g.lineWidth=e;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(...p[0]);for(const q of p.slice(1))g.lineTo(...q);g.stroke()}
function disque(g,x,y,r,col){g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,6.283);g.fill()}
function danseuse(g,x,y,h,t,i){const couleurs=['#ff4d2e','#ffc233','#19b36b'],s=Math.sin(t*Math.PI+i*.5),s2=Math.sin(t*6.283+i),u=h/100,noir='#12040a';
 const hx=x+s*7*u,hy=y-45*u+Math.abs(s2)*2.5*u,ex=x-s*3*u,ey=hy-27*u;g.shadowColor='#ffb347';g.shadowBlur=4*u;
 for(const c of[-1,1]){const lever=c*s>0?Math.abs(s):.15;trait(g,6*u,noir,[hx+c*5*u,hy],[x+c*11*u+s*3*u,y-22*u-(c*s>0?6*u*lever:0)],[x+c*12*u,y-(c*s>.3?5*u*lever:0)]);
  const a=[ex+c*9*u,ey+2*u],coude=[a[0]+c*(14-4*s*c)*u,a[1]+(8-16*(.5+.5*s*c))*u],main=[coude[0]+c*(3+5*s2)*u,coude[1]-(6+13*(.5+.5*s*c))*u];trait(g,5*u,noir,a,coude,main);disque(g,...main,2.8*u,noir)}
 g.fillStyle=noir;g.beginPath();g.moveTo(ex-10*u,ey);g.quadraticCurveTo(ex-3*u,ey+14*u,hx-7*u,hy-2*u);g.lineTo(hx+7*u,hy-2*u);g.quadraticCurveTo(ex+3*u,ey+14*u,ex+10*u,ey);g.quadraticCurveTo(ex,ey-6*u,ex-10*u,ey);g.fill();g.shadowBlur=0;
 for(let f=0;f<19;f++){const k=f/18-.5,bal=s*9*u+Math.sin(t*6.283+f*.7)*3*u;trait(g,2.6*u,couleurs[f%3],[hx+k*15*u,hy-2*u],[hx+k*27*u+bal*.5,hy+11*u],[hx+k*34*u+bal*(1+K),hy+(19+4*alea(f))*u-Math.abs(s)*4*u])}
 const tx=ex+s*2*u,ty=ey-11*u;disque(g,tx,ty,7*u,noir);g.fillStyle=couleurs[1];g.beginPath();g.ellipse(tx,ty-6*u,8*u,4.5*u,s*.15,0,6.283);g.fill();disque(g,tx+4*u,ty-10*u,3.2*u,couleurs[0])}
let battements=0,microOuvert=false;
/* un micro affiché dans le coin pendant qu'on parle */
function dessinMicro(w,h){const r=h*.045,x=r*1.8,y=h-r*1.9;g2.globalAlpha=.92;disque(g2,x,y,r*(1.15+K*.15),'rgba(255,45,85,.85)');g2.fillStyle='#fff';g2.beginPath();g2.roundRect?g2.roundRect(x-r*.22,y-r*.62,r*.44,r*.78,r*.22):g2.rect(x-r*.22,y-r*.62,r*.44,r*.78);g2.fill();
 g2.strokeStyle='#fff';g2.lineWidth=r*.11;g2.lineCap='round';g2.beginPath();g2.arc(x,y-r*.12,r*.45,0,Math.PI);g2.moveTo(x,y+r*.33);g2.lineTo(x,y+r*.6);g2.stroke();g2.globalAlpha=1}
function envois(dt){const w=dessus.width,h=dessus.height;g2.clearRect(0,0,w,h);for(const e of effets){e.t+=dt;const fondu=Math.min(1,e.t*3,Math.max(0,e.dur-e.t));g2.globalAlpha=Math.max(0,Math.min(1,fondu));
  if(e.type=='c')for(const p of e.l){const x=w/2+p.vx*(1-Math.exp(-e.t*1.8)),y=h/2+p.vy*(1-Math.exp(-e.t*1.8))+e.t*e.t*h*.03;g2.fillStyle=p.c;chemin(g2,x,y,p.r*(1+K*.4))}
  else[.2,.5,.8].forEach((x,i)=>danseuse(g2,w*x,h*(i==1?.99:.95),h*(i==1?.6:.48),battements,i));g2.globalAlpha=1}
 effets=effets.filter(e=>e.t<e.dur);if(microOuvert)dessinMicro(w,h)}
function noter(d){const k=cle();if(!k)return 3;notes[k]=Math.max(1,Math.min(5,note_(k)+d));chiffre.textContent=notes[k];chiffre.style.opacity=.85;finChiffre=performance.now()+1600;if(opts.surNote)opts.surNote(k,notes[k]);return notes[k]}
const octetsLus={t:new Uint8Array(1024).fill(128),bas:new Uint8Array(1024).fill(128)};
/* « Réaction au son » : ce qu'on donne aux visuels est amplifié, et les kicks sont exagérés. Le son des enceintes n'est pas touché. */
let reac=.5,crete=40;const fort=new Uint8Array(1024);
function pousser(t,joue,dt){if(!reac||!joue)return t;let m=0;for(const v of t)m=Math.max(m,Math.abs(v-128));crete=Math.max(12,m,crete*Math.exp(-dt/4));
 const niveau=1+reac*(Math.min(6,100/crete)-1),g=Math.max(0,niveau)*(1-.4*reac*(1-K))*(1+2.2*reac*K);
 for(let i=0;i<t.length;i++)fort[i]=Math.max(0,Math.min(255,Math.round(128+(t[i]-128)*g)));return fort}
const rms=a=>{let s=0;for(const v of a){const x=(v-128)/128;s+=x*x}return Math.sqrt(s/a.length)};
function image(ms){if(mort)return;boucle=requestAnimationFrame(image);const t=ms/1000,dt=Math.min(.05,t-(av||t));av=t;
 let son=null;try{son=opts.son()}catch(e){}son=son||octetsLus;const v=rms(son.t),l=rms(son.bas),joue=v>.004;
 pic=Math.max(.08,pic*Math.exp(-dt/20),l);K*=Math.exp(-dt/.16);E*=Math.exp(-dt/.9);
 const coup=joue&&l-avant>pic*.18&&t-dern>.22;if(coup){dern=t;K=Math.max(K,Math.pow(Math.min(1,l/pic),2))}avant=l;
 octets=pousser(son.t,joue,dt);
 /* break : plus de kick depuis un moment ; drop : le kick revient (on compte alors les temps à partir de lui) */
 if(joue&&!calme&&dern&&t-dern>1.4){calme=true;attente='break'}else if(calme&&coup&&l>pic*.55){calme=false;attente='drop';temps=0}
 let un=false;if(coup&&temps++%4==0)un=true;else if(calme&&attente)un=true;
 if(un||(!joue&&depuis>22)){const a=attente;attente=null;if(a=='drop')E=1;mesure(a)}
 V+=(Math.min(1,v*4)-V)*Math.min(1,dt*7);M+=(Math.min(1,v*5)-M)*Math.min(1,dt*7);T+=dt*(.8+V*1.6+K*2.4);depuis+=dt;battements+=dt*(joue?2:.5);
 const r=c.getBoundingClientRect(),q=Math.min(1.5,window.devicePixelRatio||1,1600/(r.width||1600)),w=Math.round(r.width*q),h=Math.round(r.height*q);if(!w||!h)return;if(w!=W||h!=Hh){tailles(w,h);dessus.width=w;dessus.height=h}
 const F=1+reac*1.2,val={T,K:Math.min(1,K*F),V:Math.min(1,V*F),M:Math.min(1,M*F),E};prog_=Math.min(1,prog_+dt/dureeTr);
 const sortie_=cib['O'+iO],prec=cib['O'+(1-iO)];iO=1-iO;precedente=prec.t;
 if(prog_<1){visuel(ancien,cib.A,val);visuel(actuel,cib.B,val);passe(PT,sortie_,{A:cib.A.t,B:cib.B.t,P:prec.t},{p:prog_,T,K,m:mode})}else visuel(actuel,sortie_,val);
 titreT+=dt;const tr=cib['T'+iT],tp=cib['T'+(1-iT)];iT=1-iT;const u=titreT-(tenue-1.7),pose=titreT>=0&&titreT<tenue?1:0,emporte=Math.min(1,Math.max(0,u-.7));
 if(titreT>=0&&u<7)passe(PR,tr,{P:tp.t,X:txTitre,S:sortie_.t},{T,pose,w:pose&&u<.9?0:emporte,age:titreT,m:titreM});else{gl.bindFramebuffer(gl.FRAMEBUFFER,tr.f);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)}
 passe(PF,null,{A:sortie_.t,X:tr.t},{f:Math.min(1,Math.max(0,(u-.8)/1.4)),z:reac*K});
 envois(dt);if(finChiffre&&performance.now()>finChiffre){chiffre.style.opacity=0;finChiffre=0}}
boucle=requestAnimationFrame(image);
charger().then(()=>{if(mort)return;const lib=window.butterchurn.default||window.butterchurn,A=window.AudioContext||window.webkitAudioContext;audioViz=new A();
 toileMilk.width=W||1280;toileMilk.height=Hh||720;vizW=vizH=0;viz=lib.createVisualizer(audioViz,toileMilk,{width:toileMilk.width,height:toileMilk.height});
 preset=noms[Math.random()*noms.length|0];viz.loadPreset(presets[preset],0);aller(tirer(),null);if(opts.pret)opts.pret()}).catch(e=>{console.warn('MilkDrop indisponible',e);if(opts.erreur)opts.erreur(e)});
return{
 suivant(){aller(tirer())},
 precedent(){const v=passes.pop();if(v)aller(v,null,true)},
 choisir(x){if(x.startsWith('rp:')){const i=scenes.findIndex(s=>'rp:'+s.nom===x);if(i>0)aller({i})}else if(viz&&presets[x])aller({i:0,p:x})},
 liste(){return{maison:scenes.filter(s=>!s.milk).map(s=>s.nom),milk:noms}},
 auto(v){if(v!==undefined){auto=!!v;depuis=0}return auto},
 texte,coeurs,danseurs,noter,reaction(v){reac=Math.max(0,Math.min(1,v/100))},micro(v){microOuvert=!!v},
 nom(){return titreVisuel()},note(){return note_(cle())},notes(n){notes=Object.assign({},n)},
 detruire(){mort=true;cancelAnimationFrame(boucle);try{gl.getExtension('WEBGL_lose_context').loseContext()}catch(e){}try{audioViz&&audioViz.close()}catch(e){}c.remove();dessus.remove();chiffre.remove()}
}};
})();
