// The lake's water, for lens.js: waves that move as real ones do (the long ones faster), and what light makes of them.
// Far off the surface is seen edge-on and is all mirror; close by it lets the eye in, to the stones on the bed.

import { clamp } from './astro.js';

// how the surface leans at a place on the lake; and, in w, how much of that is too fine to be seen from here, which
// blurs what is mirrored. (z: how high it stands.) The breeze comes in patches, so some of the lake lies like glass.
export const WAVES = `
uniform float uWind,uRain;
float gusts(vec2 w){return smoothstep(.36,.68,texture(uN,w*vec2(.11,.2)+vec2(uT*.0021,-uT*.0012)).b);}
vec4 waves(vec2 w,float gust,float f){
 float R=max(.05,length(w)),rough=(.0025+.078*uWind)*mix(.4,1.45,gust),L=.42,h=0.,rest=0.;vec2 e=w/R,q=w+.16*(texture(uN,w*.21).bg-.5),s=vec2(0.),foot=vec2(R*R/(EYE*f),R/f);
 for(int i=0;i<13;i++){float n=float(i),a=1.15+1.25*sin(n*2.4+.6),k=6.2832/L,ph;vec2 d=vec2(cos(a),sin(a));ph=dot(q,d)*k-uT*sqrt(k*.3)+n*1.7;
  float see=smoothstep(2.,6.,L/dot(foot,abs(vec2(dot(d,e),d.x*e.y-d.y*e.x)))),size=rough*mix(.55,1.,smoothstep(1.,5.,n)),top=exp(sin(ph)-1.),lean=top*cos(ph);
  s+=d*lean*size*see;h+=top*see;rest+=size*size*(1.-see*see)*.16;q+=d*lean*L*.05;L*=.74;}
 return vec4(s,h/13.,rest);}
`;

export const LAKE = `
uniform sampler2D uDeep,uCamp;uniform vec4 uCampAt;
vec2 chance(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
// rain: rings that open where each drop falls
vec2 pelted(vec2 w,float foot){vec2 s=vec2(0.);for(int l=0;l<3;l++){float n=float(l),z=9.+n*4.;vec2 q=w*z+n*7.3,c=floor(q);float beat=uT*(1.1+n*.17)+chance(c+n*31.).x*9.;vec2 o=chance(c+floor(beat)*17.+n*5.);float u=fract(beat),r;if(o.x*o.y>.62*min(1.,uRain))continue;vec2 e=fract(q)-.3-.4*o;r=length(e);float x=(r-u*.3)*46.;s+=e/max(r,.02)*cos(x)*exp(-x*x*.06)*(1.-u)*(1.-u)*smoothstep(0.,.04,r);}return s*.32*smoothstep(.02,.004,foot);}
// the stones on the bed: rounded, each of its own shade
vec3 stones(vec2 w){vec3 c=vec3(0.);vec4 kind=textureLod(uN,w*.62+.37,0.);float big=mix(.2,.75,smoothstep(.3,.7,kind.a));for(int l=0;l<2;l++){float z=l==0?46.:104.;vec2 q=w*z+textureLod(uN,w*4.3,0.).bg*1.3,i=floor(q),f=q-i,id=i;float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=g+.12+.76*chance(i+g)-f;float d=dot(o,o);if(d<a){b=a;a=d;id=i+g;}else b=min(b,d);}
  float edge=smoothstep(.0,.36,sqrt(b)-sqrt(a));vec2 k=chance(id+4.7);vec3 t=mix(mix(vec3(.66,.63,.57),vec3(1.,.95,.84),k.x),vec3(.72,.79,.8),step(.7,k.y))*mix(.88,1.,edge)*(1.06-.45*a);c+=t*(l==0?big:1.-big);}return mix(c,vec3(.8,.75,.64)*(.86+.28*textureLod(uN,w*9.,0.).r),smoothstep(.56,.74,kind.b)*.75);}
// sunlight gathered by the waves into a net on the bed
float net(vec2 w){vec2 p=w*24.,i=p;float c=0.,t=uT*.5;for(int n=0;n<4;n++){float k=t*(1.-.9/float(n+1));i=p+vec2(cos(k-i.x)+sin(k+i.y),sin(k-i.y)+cos(k+i.x));c+=1./length(vec2(p.x/(sin(i.x+k)*200.+.001),p.y/(cos(i.y+k)*200.+.001))+1e-4);}c=1.17-pow(c/800.,1.4);return clamp(pow(abs(c),8.),0.,1.);}
vec4 shore(vec2 l){l.y=max(uCam.y+.5,l.y);return texture(uLake,vec2(l.x,uRes.y-l.y)/uRes);}
vec3 lake(vec2 p){
 vec2 w=onLake(p);float R=length(w),near=(p.y-uCam.y)/uRes.y,foot=R*R/(EYE*uCam.z),gust=gusts(w),calm=1.;
 vec2 at=vec2(atan(w.x,w.y)/3.5+.5,log(R/.2)/3.4);float bank=texture(uDeep,at).r;calm=smoothstep(.0,.7,bank);
 vec4 wv=waves(w,gust,uCam.z);vec2 s=wv.xy*mix(.35,1.,calm);float lift=0.;if(uRain>0.){s+=pelted(w,foot);wv.w+=.0012*uRain*smoothstep(.004,.02,foot);}
 for(int i=0;i<8;i++){vec4 k=uRing[i];if(k.w<=0.)continue;vec2 e=w-k.xy;float r=length(e),fine=mix(120.,38.,smoothstep(.35,1.4,length(k.xy))),q=(r-k.z*mix(.13,.3,smoothstep(.35,1.4,length(k.xy))))*fine,a=k.w*exp(-k.z*.8)*exp(-q*q*(q>0.?.12:.014))*smoothstep(0.,.03,r+.01);s+=e/max(r,.01)*cos(q)*a*.13;lift+=cos(q)*a;}
 // the mirror: where a look at this bit of water goes on to
 vec3 v=dirOf(p),n=normalize(vec3(-s.x,1.,-s.y)),r=reflect(v,n);r=normalize(vec3(r.x,max(abs(r.y),.003),r.z));vec2 m=onto(r),l=vec2(m.x,2.*uCam.y-m.y);
 float blur=min(sqrt(wv.w)*1.7*uCam.z,uRes.y*.03);vec4 k=shore(l)*.3+(shore(l+vec2(0.,blur*.55))+shore(l-vec2(0.,blur*.55)))*.22+(shore(l+vec2(0.,blur*1.25))+shore(l-vec2(0.,blur*1.25)))*.13;
 vec3 c=heaven(m,r)*(1.-k.a)+k.rgb;
 {vec2 q=vec2(l.x/uRes.x,(2.*uCampAt.z-l.y-uCampAt.x)/uCampAt.y);if(q.y>0.&&q.y<1.){vec2 b=vec2(0.,blur*.7/uCampAt.y);vec4 a=(texture(uCamp,q)*2.+texture(uCamp,q+b)+texture(uCamp,q-b))*.25;c=c*(1.-a.a)+a.rgb;}}
 // and what comes up from below: the bed near by, and the colour of the water where it is deep
 float dark=smoothstep(.0,.6,uDark),up=clamp(dot(-v,n),0.,1.),shine=mix(.03,1.,pow(1.-up,mix(3.,.85,dark)));
 float deep=min(bank*.05+smoothstep(.75,1.,bank)*.4,.014+.2*max(0.,R-.24));vec3 day=clamp(uAll*.75+uSunC*.4,0.,1.2),tint=mix(vec3(.22,.55,.58),uWater,mix(.45,.9,dark))*mix(day,vec3(.62),dark);tint=mix(tint,uWater*.9,smoothstep(.4,.9,uCover)*.6);
 vec3 below=tint;if(shine<.97&&deep<.16){vec2 b=w+w/R*deep*.8-s*deep*1.6;float dim=smoothstep(.0,.4,uDark)*.8+smoothstep(.6,.85,uDark)*.2;vec3 bed=dim<.99?mix(stones(b),vec3(.6,.57,.52),dim):vec3(.6,.57,.52);float sunny=uSunUp*(1.-uCover*.95)*(1.-dark);bed*=1.03*day*mix(vec3(1.),vec3(.96,.93,.86),.6);bed*=1.+sunny*(sunny>.01?net(b)*.55-.08:0.);below=mix(tint,bed,exp(-deep*vec3(16.,8.,7.5)));}
 below+=tint*(wv.z-.36)*.5*(1.-dark*.6);c=mix(below,c,shine);
 // sparks: the backs of waves that happen to face whatever is bright
 vec2 q=wv.xy+(s-wv.xy)*.12;float lean=.0025+.078*uWind,sp=smoothstep(.15,1.5,(q.y*.8+abs(q.x)*.35)/lean+wv.w*60.+.35*(texture(uN,w*vec2(3.,17.)-vec2(uT*.03,uT*.07)).r));
 if(uMoonUp>0.){float x=abs(m.x-onto(uMoon).x)/(uRes.y*(.022+near*.14));c+=vec3(.75,.84,1.)*uMoonUp*uNight*max(.12,uMoonK.z*.5+.5)*exp(-x*x)*sp*.62*(1.-uCover*.8);}
 if(uSunUp>0.){float x=abs(m.x-onto(uSun).x)/(uRes.y*(.026+near*.2));c+=mix(uGlow,vec3(1.,.98,.92),.5)*uSunUp*exp(-x*x)*sp*sp*.7*(1.-uCover*.95)*(1.-uEclipse*.8);}
 {float x=(m.x-uFireAt.x)/(uRes.y*(.012+max(0.,p.y-uFireAt.y)/uRes.y*.2)),y=(p.y-uFireAt.y)/uRes.y;c+=vec3(1.,.52,.2)*uFireAt.z*exp(-x*x)*smoothstep(0.,.02,y)*exp(-y*9.)*(.12+sp*1.1);}
 c+=lift*mix(.07,.04,uNight)*mix(vec3(1.),uLit,.6);
 // the edge, where it laps at the grass
 float lap=bank+.05*sin(uT*.9+w.x*21.+4.*texture(uN,w*1.3).b);c=mix(c,c*.72,smoothstep(.5,.1,lap)*.5);c=mix(c,uLit,smoothstep(.075,.0,abs(lap-.1))*mix(.34,.12,dark));
 float ice=smoothstep(.45,.62,texture(uN,w*.33+.2).b+near*.35)*smoothstep(.95,.35,bank);return mix(c,mix(uLit,vec3(.9,.94,1.),.4)*mix(1.,.55,uNight),uIce*ice);}
`;

/** How deep the water is, for the lens: by direction across, and by how far (from 0.2 to 6) down. */
export function depths(land, w = 256, h = 128) {
  const out = new Uint8Array(w * h * 4); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) out.fill(255 * clamp(-land.height(((i + 0.5) / w - 0.5) * 3.5, 0.2 * Math.exp((j + 0.5) / h * 3.4)) / 0.05), (j * w + i) * 4, (j * w + i) * 4 + 4);
  return { w, h, data: out };
}
