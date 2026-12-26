// The picture, drawn with WebGL 2 on a canvas of its own. The land is lit and drawn when the light changes and kept, the
// right way up and as the lake shows it; the Milky Way is painted once, in its own coordinates, and turned with the sky.
// Each frame then puts them together: the sky's colours, the moon or the sun, clouds, the land and the water, and over
// that the stars, thousands of points placed by the graphics card from where they are in the real sky.

import { EYE, grain, lie, mesh, saplings, woods } from './land.js';
import { GALACTIC, rngOf, sky, starHue } from './astro.js';

const HEAD = '#version 300 es\nprecision highp float;precision highp int;\n';
// what the passes share: the view, noise, and where the day is thin enough to see the stars through
const VIEW = `
uniform vec2 uRes;uniform vec3 uCam;uniform float uT;uniform sampler2D uN;uniform vec4 uLens;uniform vec4 uBox;uniform float uDark;
const float EYE=${EYE};
vec3 dirOf(vec2 p){vec2 q=vec2(p.x-uCam.x,uCam.y-p.y)/uCam.z;float s=dot(q,q)*.25;return vec3(q,1.-s)/(1.+s);}
vec2 onto(vec3 v){float k=2./max(.05,1.+v.z);return vec2(uCam.x+v.x*k*uCam.z,uCam.y-v.y*k*uCam.z);}
float boxed(vec2 p,float soft){vec2 d=max(max(uBox.xy-p,p-uBox.zw),0.);return 1.-smoothstep(0.,soft,length(d));}
float thin(vec2 p){float d=distance(p,uLens.xy);vec2 e=(p-(uBox.xy+uBox.zw)*.5)/((uBox.zw-uBox.xy)*vec2(.62,.66)+1.);return uLens.w*(1.-smoothstep(uLens.z*.3,uLens.z,d))*mix(1.,smoothstep(.62,1.25,length(e)),step(0.,uBox.y+1.));}
vec2 onLake(vec2 p){float d=max(.0022,(p.y-uCam.y)/uCam.z),X=(p.x-uCam.x)/uCam.z,a=2.*atan(X*.5);return vec2(sin(a),cos(a))*min(60.,EYE/d);}
`;
const CLOUD = `
uniform float uCover,uDrift,uMist;
float puff(vec2 q){return texture(uN,q*.052).b*.6+texture(uN,q*.171+vec2(.3,.7)).b*.29+texture(uN,q*.61+vec2(.8,.1)).b*.11;}
vec2 aloft(vec3 d){return d.xz/(d.y+.16)*2.1+vec2(uDrift,uDrift*.24);}
float thick(vec2 q){float e=mix(.735,.2,uCover);return smoothstep(e,e+.2,puff(q));}
`;
const QUAD = HEAD + 'void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}';

const MILKY = HEAD + `uniform sampler2D uN;out vec4 o;const float PI=3.14159265;
// where you are in the galaxy's own map: l from -180 to 180 degrees, b from -50 to 50
float f(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*texture(uN,p).b;p=p*2.+vec2(.37,.11);a*=.5;}return s/.97;}
float r(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*texture(uN,p).a;p=p*2.+vec2(.17,.41);a*=.5;}return s/.94;}
float spot(vec2 g,vec2 c,vec2 s){vec2 d=(g-c)/s;d.x=(mod(g.x-c.x+180.,360.)-180.)/s.x;return exp(-dot(d,d));}
void main(){vec2 uv=gl_FragCoord.xy/vec2(2048.,640.);float l=uv.x*360.-180.,b=uv.y*100.-50.;vec2 g=vec2(l,b),q=vec2(l/360.*8.,b/45.);
 q=vec2(uv.x*8.,b/45.);vec2 w=(vec2(f(q),f(q+vec2(.5,.27)))-.5);float bb=b+w.y*9.+1.2*sin(l*.035),al=abs(l);
 float core=exp(-pow(al/42.,2.)),band=exp(-pow(abs(bb)/mix(6.8,10.5,core),1.45))*mix(1.5,1.,smoothstep(150.,30.,al));
 float bulge=exp(-(l*l/520.+bb*bb/95.)),lump=smoothstep(.2,.85,f(q*1.7+w*.3));
 float stars=band*(.42+.95*lump)+bulge*.85;
 stars+=.5*spot(g,vec2(75.,1.),vec2(13.,5.))+.42*spot(g,vec2(27.,-2.),vec2(5.,3.5))+.5*spot(g,vec2(2.,-4.5),vec2(5.,2.5))+.55*spot(g,vec2(-73.,-.6),vec2(6.,3.))+.25*spot(g,vec2(-50.,0.),vec2(8.,4.));
 // the dust: the great rift from the Swan down to the Archer, its fingers, and the Coalsack
 float ribs=r(q*1.25+w*.5),cl=f(q*2.6-w*.4),rift=exp(-pow((bb-1.8-3.*smoothstep(10.,70.,l))/mix(3.1,4.6,smoothstep(-25.,40.,l)),2.))*smoothstep(-62.,-12.,l)*smoothstep(96.,62.,l);
 float dust=rift*smoothstep(.2,.62,cl*.55+ribs*.5)*1.6+exp(-pow(bb/8.,2.))*smoothstep(.58,.86,ribs)*1.15+1.6*spot(g,vec2(-57.,-.6),vec2(3.1,2.7))+1.*spot(g,vec2(0.,7.),vec2(9.,3.))*smoothstep(.45,.7,ribs)+.9*spot(g,vec2(-8.,15.),vec2(8.,3.))*smoothstep(.45,.65,ribs);
 vec3 warm=vec3(1.,.8,.58),cold=vec3(.62,.72,1.),c=mix(cold,warm,clamp(core*.75+bulge*.7,0.,1.))*stars;
 c*=mix(vec3(1.),mix(vec3(1.25,.86,1.),vec3(.86,1.,1.2),lump),smoothstep(60.,140.,al));c*=exp(-dust*vec3(1.35,1.85,2.25));c+=vec3(.16,.07,.05)*rift*stars*.5;
 // clouds of glowing gas, where they are
 vec3 gas=vec3(0.);
#define N(L,B,S,A) gas+=A*spot(g+w*6.*vec2(1.,1.),vec2(L,B),vec2(S))*smoothstep(.25,.8,f(q*7.+w))*.9;
 N(-72.4,-.7,2.6,1.5)N(6.,-1.3,1.5,1.2)N(15.,-.9,1.3,.8)N(17.,.7,1.3,.8)N(85.,-1.,2.6,.75)N(78.,2.,3.5,.4)N(-151.,-19.4,1.5,1.1)N(-154.,-2.,1.5,.8)N(160.,-12.4,2.2,.55)N(135.,1.,1.8,.65)N(-6.,1.,1.3,.8)N(-102.,-8.,9.,.10)N(-65.,-1.5,2.,.5)N(118.,5.,1.8,.35)
 c+=gas*vec3(.86,.24,.34)*exp(-dust*.5);c+=.2*spot(g,vec2(-7.,17.),vec2(2.6))*vec3(.4,.55,1.)+.16*spot(g,vec2(-9.,15.),vec2(1.6))*vec3(1.,.7,.3);
 // our neighbours: the two Clouds of Magellan, and Andromeda
 c+=vec3(.75,.8,1.)*(.62*spot(g,vec2(-79.5,-32.9),vec2(3.6,2.7))*(.6+.8*f(q*6.))+.42*spot(g,vec2(-57.2,-44.3),vec2(1.9,1.6)));vec2 a=g-vec2(121.2,-21.6);a=mat2(.8,.6,-.6,.8)*a;c+=vec3(1.,.86,.72)*(.75*exp(-dot(a/vec2(.35),a/vec2(.35)))+.4*exp(-dot(a/vec2(1.7,.42),a/vec2(1.7,.42))));
 c+=vec3(.5,.62,1.)*.16*spot(g,vec2(166.6,-23.5),vec2(1.1));
 c*=smoothstep(50.,40.,abs(b));o=vec4(sqrt(clamp(c*.62,0.,1.)),1.);}`;

const LAND_LIGHT = `
uniform vec3 uTop,uMid,uLow,uGlow,uSunC,uAll,uToSun,uLit;uniform float uMist,uNight;uniform vec4 uFire;
vec3 airAt(vec3 d){float g=.5+.5*dot(normalize(vec3(d.x,0.,d.z)),normalize(vec3(uToSun.x,0.,uToSun.z)+1e-4));return mix(uLow,uGlow,g*g*mix(.9,.25,smoothstep(.1,.5,uToSun.y)));}
vec3 veil(vec3 c,vec3 at,float R){float h=max(0.,at.y),k=1.-exp(-R*(.0085+uMist*.05)*exp(-h*mix(.07,.3,uMist)));return mix(c,airAt(at/R),clamp(k,0.,.96)*mix(.95,1.,uMist));}
vec3 flame(vec3 at,vec3 n){vec3 d=uFire.xyz-at;float r=length(d);return vec3(1.,.5,.18)*uFire.w*(.35+.65*max(0.,dot(n,d/r)))/(1.+r*r*38.);}
`;
const PLACE = `uniform float uFlip;uniform vec2 uRes;uniform vec3 uCam;const float EYE=${EYE};
vec4 seen(vec3 at,out float R){vec3 v=vec3(at.x,(uFlip>.5?-at.y:at.y)-EYE,at.z);R=length(v);v/=R;float k=2./(1.+v.z)*uCam.z;vec2 p=vec2(uCam.x+v.x*k,uCam.y-v.y*k);return vec4(p.x/uRes.x*2.-1.,1.-p.y/uRes.y*2.,log(R)/4.5*2.-1.,1.);}`;
const LAND_V = HEAD + PLACE + `layout(location=0)in vec3 at;layout(location=1)in vec3 n;out vec3 vAt,vN;out float vR;void main(){vAt=at;vN=n;gl_Position=seen(at,vR);}`;
const LAND_F = HEAD + `in vec3 vAt,vN;in float vR;out vec4 o;uniform sampler2D uN;uniform vec3 uGrass,uWood,uRock,uBloom;uniform vec3 uSnow;` + LAND_LIGHT + `
void main(){if(vAt.y<.0)discard;vec3 n=normalize(vN);float near=smoothstep(3.,2.,vR),s=mix(1.,9.,near);
 vec2 q=vAt.xz*.21*s;vec3 a=texture(uN,q).rgb,b=texture(uN,q*3.7+.3).rgb,c=texture(uN,(vec2(vAt.x*.8+vAt.z*.5,vAt.y*1.1)*mat2(.8,.6,-.6,.8)+(b.br-.5)*1.4)*.24).rgb;vec2 up=vec2(vAt.x+vAt.z*.6,vAt.y*1.4);up=vec2(up.x*.78+up.y*.62,up.y*.78-up.x*.62)+(a.rb-.5)*1.7;float rk=texture(uN,up*.17).a,rf=texture(uN,vec2(up.y+up.x*.3,up.x*1.2)*.57).a;
 float steep=1.-n.y,hills=smoothstep(10.,15.,vR);n=normalize(n+vec3(b.b-.5,0.,a.b-.5)*mix(.4,.7,hills)+vec3(rk-.5+(rf-.5)*.6,(rf-.5)*.5,b.r-.5)*.75*hills);
 float h=vAt.y+(a.b-.5)*1.4+(b.b-.5)*.5;
 vec3 rock=uRock*(.46+.52*rk+.34*rf)*(.8+.3*c.b),green=mix(uWood,uGrass,.35+.5*a.b)*(.7+.5*b.b);
 vec3 col=mix(green,rock,smoothstep(mix(.9,3.2,uSnow.z),mix(2.2,5.4,uSnow.z),h+steep*2.2)*hills);
 float line=uSnow.x*8.4,sn=smoothstep(line-.5,line+1.1,h-smoothstep(.34,.72,steep)*3.4+(c.b-.5)*1.6)*hills;
 col=mix(col,vec3(.9,.94,1.)*(.8+.24*rk),sn);
 {float t1=texture(uN,vAt.xz*vec2(3.1,5.3)).r,t2=texture(uN,vAt.xz*vec2(11.,7.)).r,t3=texture(uN,vAt.xz*.55).b;col=mix(col,mix(uGrass*vec3(.8,.92,.8),uGrass*vec3(1.12,1.04,.86),t3)*(.5+.4*t1+.35*t2),near);}float fl=near*step(.77,texture(uN,vAt.xz*7.3).r)*step(.5,a.g);col=mix(col,uBloom,fl*.85);
 col=mix(col,vec3(.9,.94,1.),near*uSnow.y*.8*smoothstep(.2,.6,a.b));col=mix(col,vec3(.62,.6,.55)*(.7+.5*b.b),near*smoothstep(.024,.008,vAt.y+(b.b-.5)*.012)*.85);
 vec3 L=normalize(vec3(uToSun.x,.42+max(0.,uToSun.y)*.5,-.38));float d=max(0.,dot(n,L)),edge=pow(max(0.,1.-abs(n.z)),2.)*max(0.,uToSun.z)*.2;
 vec3 light=uAll*(.55+.45*n.y)+uSunC*(d*1.05+edge);col=col*light*1.12+col*flame(vAt,n);
 col=mix(col,.76+.22*(1.-exp(-(col-.76)*2.4)),step(.76,col));o=vec4(veil(col,vAt,vR),1.);}`;
const TREE_V = HEAD + PLACE + `layout(location=0)in vec4 a;layout(location=1)in vec4 b;out vec2 vUv;out vec4 vK;out vec3 vAt;out float vR;
void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1);float w=a.w*.667;vec3 r=normalize(vec3(a.z,0.,-a.x));float m=b.y>.5?1.:-1.;vAt=a.xyz+r*(c.x-.5)*w*m+vec3(0.,max(c.y,uFlip*.04)*a.w,0.);vUv=vec2((c.x+b.x)*.25,1.-c.y);vK=b;gl_Position=seen(vAt,vR);}`;
const TREE_F = HEAD + `in vec2 vUv;in vec4 vK;in vec3 vAt;in float vR;out vec4 o;uniform sampler2D uA;uniform vec3 uWood,uWood2,uSnow;uniform float uBright;` + LAND_LIGHT + `
void main(){if(vAt.y<0.)discard;vec4 t=texture(uA,vUv,vK.w>.5?-1.:-.6);if(t.a<.42)discard;t.rgb/=t.a;bool fir=vK.x<1.5,leaf=vK.x>1.5&&vK.x<2.5;
 vec3 pine=mix(vec3(.12,.27,.25),uWood*vec3(.5,.62,.6),.4)*(.75+.5*vK.y),l=mix(uWood,uWood2,step(.62,vK.y));l=mix(l,l*vec3(1.1,1.16,.9)+.05,t.b*.6)*(.82+.36*fract(vK.y*7.));vec3 col=fir?pine:leaf?l:vec3(.34,.29,.28);
 col*=mix(.42,1.5,t.r);float s=t.g*(fir?1.:.7)*uSnow.y*smoothstep(.1,.5,t.g);col=mix(col,vec3(.93,.96,1.),clamp(s,0.,1.));
 vec3 light=uAll*.95+uSunC*(.3+.55*t.r);col*=light;vec3 n=normalize(vec3(0.,.3,-1.));col+=(col+.05)*flame(vAt,n)*.7;
 o=vec4(veil(col,vAt,vR),1.);}`;

const MAIN = HEAD + VIEW + CLOUD + LAND_LIGHT.replace('uniform float uMist,uNight', 'uniform float uNight') + `out vec4 o;
uniform vec3 uDim,uSun,uMoon,uMoonK,uWater;uniform float uMoonUp,uSunUp,uWind,uMilk,uFlash,uAirH,uAirOn,uAurora,uEclipse,uHalo,uIce,uScrim;uniform mat3 uGal;uniform sampler2D uMilky,uAir,uLand,uLake;uniform vec4 uRing[8];uniform vec3 uFireAt;
const float PI=3.14159265;
vec3 milky(vec3 d){vec3 g=uGal*d;vec2 uv=vec2(atan(g.y,g.x)/(2.*PI)+.5,asin(clamp(g.z,-1.,1.))*180./PI/100.+.5);if(uv.y<0.||uv.y>1.)return vec3(0.);vec3 c=textureLod(uMilky,uv,.35).rgb;return c*c;}
vec3 aurora(vec3 d){vec3 s=vec3(0.);if(d.y<.02)return s;float j=texture(uN,gl_FragCoord.xy/256.).r;for(int i=0;i<22;i++){float h=(float(i)+j)/22.;vec2 q=d.xz/d.y*(1.+h*.75)*.5;q.x+=.32*sin(q.y*1.3+uT*.07);float r=texture(uN,vec2(q.x*.12+uT*.0016,q.y*.09)).b,w=exp(-pow((r-.52)*19.,2.)),fold=.35+.9*texture(uN,vec2(q.x*.9-uT*.006,q.y*.12)).r;s+=w*fold*mix(vec3(.16,1.,.5),vec3(.75,.2,.95),smoothstep(.15,.95,h))*exp(-h*2.1);}return s*.13*smoothstep(.02,.2,d.y)*smoothstep(1.,.75,d.y);}
vec3 moonFace(vec2 q,vec3 under){float r=dot(q,q);if(r>1.)return under;vec3 n=vec3(q,sqrt(1.-r));vec2 m=vec2(q.x*.8+q.y*.6,q.y*.8-q.x*.6);float sea=smoothstep(.5,.72,texture(uN,m*.115+vec2(.62,.21)).b),pit=texture(uN,m*.42+.2).b,ray=texture(uN,m*1.1).r;float l=smoothstep(-.03,.16,dot(n,uMoonK));vec3 c=mix(vec3(1.,.985,.93),vec3(.66,.68,.74),sea*.85)*(.82+.3*pit)*(.94+.1*ray);return mix(under*1.02+vec3(.018,.022,.035)*uNight,c*mix(1.,.93,uNight),l*mix(.8,1.,uNight));}
// the sky in a direction, as it is at a place on the screen
vec3 heaven(vec2 p,vec3 d){
 float t=max(d.y,0.);vec3 low=airAt(d),c=mix(low,uMid,smoothstep(.0,.36,t));c=mix(c,uTop,smoothstep(.2,.92,t));
 float sd=dot(d,uSun);c=mix(c,uGlow,clamp((pow(max(0.,sd),7.)*.34+pow(max(0.,sd),70.)*.4)*uSunUp*(1.-uCover*.7)*(1.-uNight),0.,1.));
 float open=thin(p),deep=uDark;vec3 mw=milky(d);
 vec3 dusk=mix(vec3(.13,.2,.46),vec3(.03,.055,.17),smoothstep(.0,.8,t));c=mix(c,dusk,open*.95);deep=max(deep,open);
 float ext=smoothstep(.0,.26,t);c+=mw*uMilk*max(deep*deep,open*.8)*ext*vec3(.95,.93,1.08);c+=vec3(.02,.075,.06)*uNight*smoothstep(.34,.06,t)*smoothstep(.0,.06,t)*(1.-uCover);
 if(uAurora>0.)c+=aurora(d)*uAurora;
 if(uEclipse>0.){vec3 e=mix(vec3(.98,.68,.5),vec3(.44,.5,.68),smoothstep(0.,.3,t));c=mix(c,e,uEclipse*.94);}
 // the sun, the moon
 if(uSunUp>0.){vec2 s=(p-onto(uSun))/(uRes.y*.03);float r=length(s),k=(1.-uCover*.75)*(1.-open)*uSunUp;float disc=smoothstep(1.06,.95,r);c=mix(c,mix(vec3(1.,.985,.92),uGlow*1.12,smoothstep(.22,-.05,uSun.y)*.7),disc*k*(1.-uEclipse));c=mix(c,vec3(1.,.985,.93),k*clamp(.8*exp(-(r-1.)*.95)+.3*exp(-r*.2),0.,1.)*(1.-uEclipse)*mix(1.,.55,smoothstep(.2,-.05,uSun.y)));
  if(uHalo>0.){float a=acos(clamp(sd,-1.,1.))*57.3,ring=exp(-pow((a-22.)/mix(1.6,.8,step(a,22.)),2.));vec3 spec=vec3(exp(-pow((a-21.6)/1.,2.)),exp(-pow((a-22.6)/1.2,2.)),exp(-pow((a-23.8)/1.6,2.)));float level=exp(-pow((d.y-uSun.y)/.045,2.)),dogs=level*exp(-pow((a-23.)/2.4,2.));c+=uHalo*((ring*.05+spec*.12)+dogs*(spec*.42+.1)+level*.04*smoothstep(80.,20.,a)+.16*exp(-pow((a-46.)/2.,2.))*spec*smoothstep(uSun.y,uSun.y+.2,d.y));}
  if(uEclipse>0.){float an=atan(s.y,s.x),st=texture(uN,vec2(an/6.2832,.13+r*.012)).b,st2=texture(uN,vec2(an/6.2832*3.,.4+r*.02)).b;float co=exp(-(r-1.)*mix(2.4,.62,st))*1.1+exp(-(r-1.)*.42)*st2*st*.9;co*=step(1.,r)*k;c=mix(c,vec3(.03,.035,.07),smoothstep(1.03,.97,r)*uEclipse);c+=co*uEclipse*vec3(.95,.97,1.);float gem=smoothstep(.93,.99,1.-abs(uEclipse-.9)*8.);c+=gem*exp(-length(s-vec2(.72,-.72))*3.)*1.6;c+=uEclipse*vec3(1.,.25,.35)*smoothstep(1.09,1.01,r)*step(1.,r)*smoothstep(.62,.7,st2);}}
 vec2 m=(p-onto(uMoon))/(uRes.y*.031);if(uMoonUp>0.){float r=length(m);c+=vec3(.72,.82,1.)*uMoonUp*uNight*(.36*exp(-r*.75)+.15*exp(-r*.2));c=mix(c,moonFace(vec2(m.x,-m.y),c),uMoonUp*mix(.72,1.,uNight));}
 if(uAirOn>0.&&p.y<uAirH){vec4 a=texture(uAir,vec2(p.x/uRes.x,p.y/uAirH));c=c*(1.-a.a)+a.rgb;}
 // the clouds, with light through their edges
 if(d.y>-.02){vec2 q=aloft(d);float k=thick(q),far=smoothstep(.0,.09,d.y);if(k>.004){vec2 to=normalize(uToSun.xz-d.xz*.6+1e-3)*1.5;float s=thick(q+to)*.6+thick(q+to*2.3)*.4,lit=clamp(1.-s*.75-k*.18+(puff(q*.8+.2)-.5)*1.5*uCover+pow(max(0.,sd),5.)*.4*(1.-k),0.,1.);vec3 cc=mix(uDim,uLit,lit);cc+=uGlow*pow(max(0.,sd),14.)*(1.-k)*.45*uSunUp*(1.-uNight);cc+=vec3(.5,.56,.7)*uFlash*(1.-s*.5);vec3 md=uMoon;cc+=vec3(.2,.24,.34)*pow(max(0.,dot(d,md)),24.)*uMoonUp*uNight*(1.2-k);cc=mix(cc,cc*vec3(.62,.68,.86),uEclipse*.7);c=mix(c,mix(low,cc,mix(.45,1.,far)),k*mix(.93,1.,uCover)*(1.-open*.8)*mix(.5,1.,far));}
  vec2 wq=vec2(q.x*.8+q.y*.6,(q.y*.8-q.x*.6)*.3)*.055;wq+=.09*(texture(uN,q*.021).bg-.5);float wisps=smoothstep(.52,.95,texture(uN,wq).b*.6+texture(uN,wq*vec2(2.1,5.)+.4).b*.4)*smoothstep(.1,.4,d.y);c=mix(c,uLit,wisps*.6*(1.-uNight*.85)*(1.-open)*(1.-uCover));}
 return c;}
vec3 lifted(vec3 c){return c*mix(vec3(1.),vec3(.4,.46,.62),uEclipse)+uFlash*vec3(.16,.18,.24);}
void main(){vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y),uv=gl_FragCoord.xy/uRes;vec4 land=texture(uLand,uv);vec3 c;
 if(land.a>.995)c=lifted(land.rgb);
 else if(p.y<uCam.y){c=heaven(p,dirOf(p));c=c*(1.-land.a)+lifted(land.rgb);}
 else{ // the lake: the sky and the land again, shaken by the wind and by whatever fell in
  vec2 w=onLake(p);float R=length(w),near=(p.y-uCam.y)/uRes.y;vec2 g1=texture(uN,w*vec2(.9,1.5)+vec2(uT*.012,uT*.019)).rg-.5,g2=texture(uN,w*vec2(2.6,4.4)-vec2(uT*.021,-uT*.027)).rg-.5;
  vec2 sl=(g1*.7+g2*.5)*(.012+uWind*.085)*smoothstep(26.,1.5,R+.0);float lift=0.;
  for(int i=0;i<8;i++){vec4 k=uRing[i];if(k.w<=0.)continue;vec2 e=w-k.xy;float r=length(e),front=k.z*.42,q=(r-front)*34.;float a=k.w*exp(-k.z*.75)*exp(-q*q*.035)*smoothstep(0.,.05,r+.02);sl+=e/max(r,.01)*cos(q)*a*.12;lift+=cos(q)*a;}
  vec2 off=vec2(sl.x*.6,sl.y)*uCam.z*.95;vec2 m=vec2(p.x+off.x,2.*uCam.y-p.y+off.y);m.y=min(m.y,uCam.y-1.);m.y-=0.;
  vec4 k=texture(uLake,vec2(p.x+off.x,uRes.y-max(uCam.y+.5,p.y-off.y))/uRes);k*=1.-smoothstep(.055,.17,near)*mix(.6,.25,uNight);vec3 s=heaven(m,dirOf(m));c=s*(1.-k.a)+k.rgb*mix(vec3(.9),vec3(.66,.74,.82),smoothstep(.02,.09,near));
  float depth=smoothstep(.0,.27,near);c=mix(c*mix(.96,.9,depth),uWater,mix(.05,.24,depth));
  // long glints under whatever is bright
  float sp=smoothstep(.45,.9,texture(uN,w*vec2(1.7,8.)+vec2(0.,uT*.05)).r*.6+texture(uN,w*vec2(5.,21.)-vec2(uT*.03,uT*.07)).r*.5);
  if(uMoonUp>0.){float x=abs(p.x-onto(uMoon).x)/(uRes.y*(.018+near*.16));c+=vec3(.75,.84,1.)*uMoonUp*uNight*max(.12,uMoonK.z*.5+.5)*exp(-x*x)*sp*.55*(1.-uCover*.8);}
  if(uSunUp>0.){float x=abs(p.x-onto(uSun).x)/(uRes.y*(.022+near*.2));c+=uGlow*uSunUp*exp(-x*x)*sp*.5*(1.-uCover*.9)*(1.-uEclipse*.8);}
  {float x=(p.x-uFireAt.x)/(uRes.y*(.012+max(0.,p.y-uFireAt.y)/uRes.y*.2));float y=(p.y-uFireAt.y)/uRes.y;c+=vec3(1.,.52,.2)*uFireAt.z*exp(-x*x)*smoothstep(0.,.02,y)*exp(-y*9.)*(.25+sp*1.1);}
  c+=lift*mix(.10,.05,uNight)*mix(vec3(1.),uLit,.6);
  c=mix(c,mix(uLit,vec3(.9,.94,1.),.4)*mix(1.,.55,uNight),uIce*smoothstep(.45,.62,texture(uN,w*.33+.2).b+near*.35)*.5);
  c=lifted(c);c=c*(1.-land.a)+land.rgb;}
 // mist lying along the water
 {float y=(p.y-uCam.y)/uRes.y,n=texture(uN,vec2(p.x/uRes.y*.3+uT*.0035,y*1.4)).b*.65+texture(uN,vec2(p.x/uRes.y*.8-uT*.005,y*3.+.4)).b*.35;float a=exp(-pow((y+.012)/mix(.018,.13,uMist),2.))*smoothstep(.3,.75,n+uMist*.3)*clamp(uMist*1.25,0.,.92);c=mix(c,mix(airAt(vec3(0.,0.,1.)),uLit,.35)+uFlash*.15,a);
  if(uMist>.55){float f=(uMist-.55)*1.6;c=mix(c,mix(uLow,uMid,smoothstep(0.,.8,abs(y))),f*(.35+.4*n)*smoothstep(.75,.0,abs(y)));}}
 // a shade where the words are, when they are white
 if(uScrim>0.){float n=(p.y-uCam.y)/uRes.y,r=p.y/uRes.y,s=0.;vec2 e=(p-(uBox.xy+uBox.zw)*.5)/((uBox.zw-uBox.xy)*vec2(.95,.85)+1.);s=max(exp(-dot(e,e)*1.3)*.24*step(0.,uBox.y+1.),smoothstep(.03,.16,n)*.42);c*=1.-max(s,smoothstep(.3,.0,r)*.27)*uScrim;}
 float gr=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));o=vec4(c+(gr-.5)/200.,1.);}`;

const STAR = VIEW + CLOUD + `uniform mat3 uTurn;uniform float uLake,uPx,uLim,uHush;uniform sampler2D uLand,uLakeLand;
float show(vec3 v,vec2 p){float deep=max(uDark*uDark,thin(p)*.9);return deep*smoothstep(.0,.2,v.y)*(1.-thick(aloft(v))*.94*(1.-thin(p)*.8))*(1.-boxed(p,uRes.y*.03)*uHush);}
vec2 shaken(vec2 p,float id){p.y=2.*uCam.y-p.y;vec2 w=onLake(p);vec2 g=textureLod(uN,w*vec2(.9,1.5)+vec2(uT*.012,uT*.019),0.).rg-.5;p+=g*vec2(.5,1.)*uCam.z*.02*smoothstep(26.,1.5,length(w));return p;}
`;
const STAR_V = HEAD + STAR + `layout(location=0)in vec3 a;layout(location=1)in vec2 b;layout(location=2)in vec3 h;out vec4 vC;out float vS,vB;
void main(){vec3 v=uTurn*a;vec2 p=onto(v);float mag=b.x,k=show(v,p);if(v.y<0.||k<.01||mag>uLim+1.){gl_Position=vec4(2.);gl_PointSize=1.;return;}
 float fade=clamp(uLim+.6-mag,0.,1.),low=smoothstep(.5,.05,v.y),tw=1.-(.16+.5*low)*(.5+.5*sin(uT*(2.2+fract(b.y*3.7)*3.)+b.y*6.28))*(mag<3.4||low>.4?1.:.35);
 float big=clamp((3.1-mag)/4.,0.,1.),core=uPx*(.95+.52*pow(max(0.,5.6-mag),1.1)),lum=clamp(1.3-mag*.11,.5,1.);if(mag>5.35)lum=clamp((7.5-mag)*.34,.14,.62);
 vS=core;vB=big;float size=max(2.,core*2.+big*uPx*34.);if(uLake>.5){p=shaken(p,b.y);lum*=.72;}vC=vec4(h,lum*fade*k*tw);gl_PointSize=min(size,96.);gl_Position=vec4(p.x/uRes.x*2.-1.,1.-p.y/uRes.y*2.,0.,1.);vS=core/size;}`;
const STAR_F = HEAD + STAR + `in vec4 vC;in float vS,vB;out vec4 o;void main(){vec2 uv=gl_FragCoord.xy/uRes;float cut=texture(uLand,uv).a;if(uLake>.5)cut=max(cut,texture(uLakeLand,uv).a);vec2 q=gl_PointCoord-.5;float r=length(q),c=smoothstep(vS*1.05,vS*.35,r);
 float halo=vB>0.?(exp(-r*15.)*.55+exp(-r*6.5)*.2)*smoothstep(.5,.3,r)*vB:0.;float ray=vB>.25?exp(-min(abs(q.x),abs(q.y))*150.)*exp(-r*11.)*.5*(vB-.2):0.;vec3 col=mix(vC.rgb,vec3(1.),c*.55)*c+vC.rgb*(halo+ray);o=vec4(col*vC.a*(1.-cut),0.);}`;
const TRAIL_V = HEAD + STAR + `uniform float uArc;layout(location=0)in vec3 a;layout(location=1)in vec2 b;layout(location=2)in vec3 h;out vec4 vC;void main(){float u=float(gl_VertexID>>1)/25.,g=uArc*u,c=cos(g),s=sin(g),g2=g+.001*sign(uArc);vec3 v=uTurn*vec3(a.x*c-a.y*s,a.x*s+a.y*c,a.z),v2=uTurn*vec3(a.x*cos(g2)-a.y*sin(g2),a.x*sin(g2)+a.y*cos(g2),a.z);vec2 p=onto(v),t=normalize(onto(v2)-p+1e-5);p+=vec2(-t.y,t.x)*(float(gl_VertexID&1)-.5)*uPx*max(1.3,2.7-b.x*.35);
 float k=show(v,p)*step(0.,v.y);if(uLake>.5){p.y=2.*uCam.y-p.y;k*=.5;}vC=vec4(h,k*(1.-u)*clamp(1.-b.x*.13,.2,.9));gl_Position=vec4(p.x/uRes.x*2.-1.,1.-p.y/uRes.y*2.,0.,1.);}`;
const TRAIL_F = HEAD + STAR + `in vec4 vC;out vec4 o;void main(){vec2 uv=gl_FragCoord.xy/uRes;float cut=texture(uLand,uv).a;if(uLake>.5)cut=max(cut,texture(uLakeLand,uv).a);o=vec4(vC.rgb*vC.a*(1.-cut),0.);}`;

/** The stars to draw: the real ones, and a dust of fainter ones, thick where the Milky Way is. [x, y, z, magnitude, chance, r, g, b] */
export function starDust(more = 15000) {
  const S = sky().stars, r = rngOf(4), out = []; for (const s of S) out.push(...s.v, s.mag, r(), ...s.hue); const G = GALACTIC;
  for (let i = 0; i < more; i++) { const l = (r() * 2 - 1) * Math.PI, wide = 0.09 + 0.09 * Math.exp(-l * l), b = r() < 0.62 ? (r() + r() + r() - 1.5) * 2 * wide : Math.asin(r() * 2 - 1); if (r() > 0.45 + 0.55 * Math.exp(-l * l / 1.4)) continue; const x = Math.cos(b) * Math.cos(l), y = Math.cos(b) * Math.sin(l), z = Math.sin(b); out.push(G[0] * x + G[3] * y + G[6] * z, G[1] * x + G[4] * y + G[7] * z, G[2] * x + G[5] * y + G[8] * z, 5.4 + 1.9 * r() ** 0.55, r(), ...starHue(r() * 1.7 - 0.2)); }
  return { data: new Float32Array(out), real: S.length, n: out.length / 8 };
}

export class Lens {
  static supported() { try { const g = document.createElement('canvas').getContext('webgl2'); g?.getExtension('WEBGL_lose_context')?.loseContext(); return !!g; } catch { return false; } }
  constructor() { this.canvas = document.createElement('canvas'); this.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; }); this.canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.setup(); this.onBack?.(); }); this.setup(); }

  setup() {
    const g = this.g = this.canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' }); if (!g) throw new Error('Night sky needs WebGL 2');
    this.cam = null; this.year = null; this.fbo = {};
    this.p = { milky: this.link(QUAD, MILKY), land: this.link(LAND_V, LAND_F), tree: this.link(TREE_V, TREE_F), main: this.link(QUAD, MAIN), star: this.link(STAR_V, STAR_F), trail: this.link(TRAIL_V, TRAIL_F) };
    const G = grain(); this.noise = this.texture(G.n, G.n, G.data, g.REPEAT, true); this.atlas = this.texture(0, 0, saplings(), g.CLAMP_TO_EDGE, true);
    this.air = this.texture(1, 1, null, g.CLAMP_TO_EDGE); this.milky = this.texture(2048, 640, null, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.REPEAT);
    const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, this.milky, 0); g.viewport(0, 0, 2048, 640); this.use('milky', {}); this.bind({ uN: this.noise }); g.bindVertexArray(this.none = g.createVertexArray()); g.drawArrays(g.TRIANGLES, 0, 3); g.bindFramebuffer(g.FRAMEBUFFER, null); g.deleteFramebuffer(f); g.bindTexture(g.TEXTURE_2D, this.milky); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
    const D = this.dust = starDust(), buf = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, buf); g.bufferData(g.ARRAY_BUFFER, D.data, g.STATIC_DRAW); this.starsV = g.createVertexArray(); this.trailV = g.createVertexArray();
    for (const [v, div] of [[this.starsV, 0], [this.trailV, 1]]) { g.bindVertexArray(v); [[3, 0], [2, 12], [3, 20]].forEach(([n, at], i) => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, n, g.FLOAT, false, 32, at); g.vertexAttribDivisor(i, div); }); } g.bindVertexArray(null);
  }
  link(v, f) { const g = this.g, p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const q = g.createShader(t); g.shaderSource(q, s); g.compileShader(q); g.attachShader(p, q); p[t] = q; } g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS) && !g.isContextLost()) throw new Error('Night sky: ' + [g.VERTEX_SHADER, g.FRAGMENT_SHADER].map(t => g.getShaderInfoLog(p[t])).join(' ') + g.getProgramInfoLog(p)); p.at = {}; for (let i = 0, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS) || 0; i < n; i++) { const u = g.getActiveUniform(p, i), k = u.name.replace('[0]', ''); p.at[k] = { u: g.getUniformLocation(p, u.name), t: u.type }; } return p; }
  texture(w, h, data, wrap, mips) { const g = this.g, t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); if (data && !ArrayBuffer.isView(data)) { g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, data); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); } else g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, data); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, wrap); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, wrap); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR); if (mips) g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, mips ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR); return t; }
  use(name, vals) {
    const g = this.g, p = this.prog = this.p[name]; g.useProgram(p); this.unit = 0;
    for (const [k, v] of Object.entries(vals)) { const a = p.at[k]; if (!a) continue; if (a.t === g.FLOAT) g.uniform1f(a.u, v); else if (a.t === g.FLOAT_VEC2) g.uniform2fv(a.u, v); else if (a.t === g.FLOAT_VEC3) g.uniform3fv(a.u, v); else if (a.t === g.FLOAT_VEC4) g.uniform4fv(a.u, v); else if (a.t === g.FLOAT_MAT3) g.uniformMatrix3fv(a.u, true, v); }
  }
  bind(t) { const g = this.g; for (const [k, x] of Object.entries(t)) { const a = this.prog.at[k]; if (!a) continue; g.activeTexture(g.TEXTURE0 + this.unit); g.bindTexture(g.TEXTURE_2D, x); g.uniform1i(a.u, this.unit++); } g.activeTexture(g.TEXTURE0); }

  /** Size the picture. cam: {x, y, f} in its own pixels. @returns whether anything changed */
  view(w, h, cam) {
    const g = this.g, key = [w, h, cam.x, cam.y, cam.f].join(); if (key === this.key && this.cam) return false; this.key = key; this.canvas.width = w; this.canvas.height = h; this.w = w; this.h = h;
    for (const t of Object.values(this.fbo)) { g.deleteTexture(t.tex); g.deleteFramebuffer(t.f); } for (const k of ['land', 'lake']) { const tex = this.texture(w, h, null, g.CLAMP_TO_EDGE), f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, tex, 0); this.fbo[k] = { tex, f }; } g.bindFramebuffer(g.FRAMEBUFFER, null);
    const half = w / 2 / cam.f; if (!this.land || !this.cam || Math.abs(this.land.half - half) > 1e-3) {
      this.land = lie(half); const m = mesh(this.land, Math.max(260, Math.min(720, Math.round(w / 2)))); if (this.landV) { g.deleteVertexArray(this.landV.v); g.deleteBuffer(this.landV.b); g.deleteBuffer(this.landV.i); }
      const v = g.createVertexArray(), b = g.createBuffer(), i = g.createBuffer(); g.bindVertexArray(v); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, m.at, g.STATIC_DRAW); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, i); g.bufferData(g.ELEMENT_ARRAY_BUFFER, m.idx, g.STATIC_DRAW); for (const k of [0, 1]) { g.enableVertexAttribArray(k); g.vertexAttribPointer(k, 3, g.FLOAT, false, 24, k * 12); } g.bindVertexArray(null); this.landV = { v, b, i, n: m.idx.length }; this.year = null;
    }
    this.cam = cam; return true;
  }
  /** Light the land and draw it, and what the lake shows of it. fire: [x, y, z, how bright]. */
  bake(L, toSun, fire) {
    const g = this.g, { w, h, cam } = this, Y = L.year, yk = [Y.conifer, Y.bare].join();
    if (this.year !== yk) { this.year = yk; const T = woods(this.land, Y); this.trees = T.length; if (this.treeV) { g.deleteVertexArray(this.treeV.v); g.deleteBuffer(this.treeV.b); } const v = g.createVertexArray(), b = g.createBuffer(); g.bindVertexArray(v); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array(T.flat()), g.STATIC_DRAW); for (const k of [0, 1]) { g.enableVertexAttribArray(k); g.vertexAttribPointer(k, 4, g.FLOAT, false, 32, k * 16); g.vertexAttribDivisor(k, 1); } g.bindVertexArray(null); this.treeV = { v, b }; }
    const all = { uRes: [w, h], uCam: [cam.x, cam.y, cam.f], uTop: L.top, uMid: L.mid, uLow: L.low, uGlow: L.glow, uLit: L.lit, uSunC: L.sun.map(v => v * (L.day ? 0.74 : 1)), uAll: L.all.map(v => v * (L.day ? 0.62 : 1)), uToSun: toSun, uMist: L.mist, uNight: L.night ? 1 : 0, uFire: fire, uGrass: Y.grass, uWood: Y.wood[0], uWood2: Y.wood[1], uRock: Y.rock, uBloom: Y.bloom || Y.grass, uSnow: [Y.snow, Y.white || 0, Y.green || 0] };
    const samples = Math.min(4, g.getParameter(g.MAX_SAMPLES)), done = []; g.enable(g.DEPTH_TEST); g.disable(g.BLEND); g.clearColor(0, 0, 0, 0);
    for (const [k, flip] of [['land', 0], ['lake', 1]]) {   // each on buffers of its own: some drivers mix the two up when they share
      const f = g.createFramebuffer(), kept = [[g.RGBA8, g.COLOR_ATTACHMENT0], [g.DEPTH_COMPONENT24, g.DEPTH_ATTACHMENT]].map(([kind, at]) => { const q = g.createRenderbuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.bindRenderbuffer(g.RENDERBUFFER, q); g.renderbufferStorageMultisample(g.RENDERBUFFER, samples, kind, w, h); g.framebufferRenderbuffer(g.FRAMEBUFFER, at, g.RENDERBUFFER, q); return q; }); done.push(() => { g.deleteFramebuffer(f); kept.forEach(q => g.deleteRenderbuffer(q)); });
      g.viewport(0, 0, w, h); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); this.use('land', { ...all, uFlip: flip }); this.bind({ uN: this.noise }); g.bindVertexArray(this.landV.v); g.drawElements(g.TRIANGLES, this.landV.n, g.UNSIGNED_INT, 0); this.use('tree', { ...all, uFlip: flip }); this.bind({ uA: this.atlas }); g.bindVertexArray(this.treeV.v); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, this.trees);
      g.bindFramebuffer(g.READ_FRAMEBUFFER, f); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, this.fbo[k].f); g.blitFramebuffer(0, 0, w, h, 0, 0, w, h, g.COLOR_BUFFER_BIT, g.NEAREST); g.finish();
    }
    g.bindVertexArray(null); g.disable(g.DEPTH_TEST); g.bindFramebuffer(g.FRAMEBUFFER, null); for (const f of done) f();
  }
  /** What is drawn in the sky by hand (the figures, meteors, rare things), behind the clouds and seen again in the lake. */
  setAir(canvas) { const g = this.g; g.bindTexture(g.TEXTURE_2D, this.air); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, canvas); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); }

  /** One picture. L: the light; s: everything that moves (see engine.js). */
  draw(L, s) {
    const g = this.g, { w, h, cam } = this, tex = { uN: this.noise, uLand: this.fbo.land.tex };
    const all = { uRes: [w, h], uCam: [cam.x, cam.y, cam.f], uTop: L.top, uMid: L.mid, uLow: L.low, uGlow: L.glow, uLit: L.lit, uDim: L.dim, uSunC: L.sun, uAll: L.all, uMist: L.mist, uNight: L.night ? 1 : 0, uCover: L.cover, uWind: L.wind, uIce: L.year.white && L.day ? 0.5 : L.year.white ? 0.3 : 0, ...s };
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, w, h); g.disable(g.BLEND); this.use('main', all); this.bind({ ...tex, uLake: this.fbo.lake.tex, uMilky: this.milky, uAir: this.air }); g.bindVertexArray(this.none); g.drawArrays(g.TRIANGLES, 0, 3);
    if (s.uDark > 0.03 || s.uLens[3] > 0.01) {
      g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); const px = h / 900;
      for (const lake of [0, 1]) { this.use('star', { ...all, uPx: px, uLake: lake }); this.bind({ ...tex, uLakeLand: this.fbo.lake.tex }); g.bindVertexArray(this.starsV); g.drawArrays(g.POINTS, 0, lake ? Math.min(this.dust.n, this.dust.real + 2500) : this.dust.n);
        if (Math.abs(s.uArc) > 0.002) { this.use('trail', { ...all, uPx: px, uLake: lake }); this.bind({ ...tex, uLakeLand: this.fbo.lake.tex }); g.bindVertexArray(this.trailV); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 52, 1300); } }
      g.disable(g.BLEND);
    }
    g.bindVertexArray(null);
  }
  destroy() { this.onBack = null; this.g.getExtension('WEBGL_lose_context')?.loseContext(); }
}
