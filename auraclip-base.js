/* AuraClipBase: Aura Browser, a page to see your aura and browse the ones you've found. One file, nothing to install,
   nothing sent anywhere. Put it first in <body>:  <script src="auraclip-base.js"></script>

     AuraClipBase.stay()      show it, and open to it from now on on this phone
     AuraClipBase.show()      show it this time only
     AuraClipBase.hide()      take it away
     AuraClipBase.forget()    stop opening to it, and drop the auras that were kept
     AuraClipBase.active      true while it's on screen

   Without any JavaScript: <button data-auraclip="stay">\u2026</button> (or show, hide, forget).
   Back to your page by hand: two fingers held still in the top third of the screen for two seconds.
   Options, for stay() and show(), or as data-\u2026 on the script tag:
     aura    which one the first reading gives (AuraClipBase.auras lists them); left to chance if not set
     sound   false: silent
     back    false: no two-finger way back
     onBack  called after the two-finger way back
   Event on document: "auraclip", with detail.active
   Font: Michroma, by Vernon Adams (SIL Open Font License 1.1) */
(function () {
  "use strict";
  var KEY = "auraclip", STAY = "auraclip.stay", tag = document.currentScript, current = null, FR = /^fr/i.test(navigator.language || "");
  function T(en, fr) { return FR ? fr : en; }
  // key: [name, line, low light, high light, edge light, root note, out of 100]
  var AURAS = {
    borealis: [T("Borealis", "Bor\u00e9ale"), T("People slow down around you and never quite know why.", "On ralentit pr\u00e8s de vous, sans trop savoir pourquoi."), [.10, 1, .55], [.52, .16, 1], [.55, 1, .85], 220, 12],
    current: [T("Deep Current", "Courant profond"), T("Calm on the surface. A lot going on underneath.", "Calme en surface. Beaucoup de choses en dessous."), [.05, .80, .95], [.12, .22, 1], [.5, .95, 1], 174.6, 12],
    evergreen: [T("Evergreen", "Persistant"), T("The one everybody calls first.", "La personne qu\u2019on appelle en premier."), [.35, 1, .30], [.02, .62, .55], [.85, 1, .55], 196, 12],
    rose: [T("Polar Rose", "Rose polaire"), T("Soft voice, strong opinions.", "Voix douce, opinions fermes."), [.35, 1, .62], [1, .20, .55], [1, .60, .80], 246.9, 12],
    afterglow: [T("Afterglow", "Lueur du soir"), T("You make ordinary evenings worth remembering.", "Avec vous, une soir\u00e9e ordinaire devient un souvenir."), [1, .55, .30], [.80, .15, .65], [1, .85, .55], 207.7, 12],
    violet: [T("Night Violet", "Violette de nuit"), T("Your best ideas show up after eleven.", "Vos meilleures id\u00e9es arrivent apr\u00e8s onze heures."), [.58, .35, 1], [.16, .20, .95], [.95, .60, 1], 185, 12],
    storm: [T("Quiet Storm", "Orage calme"), T("You say little, and then everyone stops talking.", "Vous parlez peu, et puis tout le monde se tait."), [.35, .60, 1], [.45, .10, .85], [.85, .95, 1], 164.8, 6],
    wild: [T("Wildfire", "Feu follet"), T("A room gets louder when you walk in.", "Une pi\u00e8ce s\u2019anime d\u00e8s que vous entrez."), [.60, 1, .25], [1, .10, .16], [1, .75, .30], 261.6, 6],
    wind: [T("Solar Wind", "Vent solaire"), T("Always halfway out the door to somewhere better.", "Toujours sur le point de partir vers mieux."), [1, .80, .25], [.12, .85, .50], [1, .95, .65], 233.1, 6],
    glacier: [T("Blue Glacier", "Glacier bleu"), T("It takes time to know you. It\u2019s worth it.", "Il faut du temps pour vous conna\u00eetre. \u00c7a vaut la peine."), [.55, .95, 1], [.20, .45, .95], [.95, 1, 1], 155.6, 6],
    eclipse: [T("Eclipse", "\u00c9clipse"), T("Rare. People remember where they were when they met you.", "Rare. On se souvient de l\u2019endroit o\u00f9 on vous a rencontr\u00e9."), [1, .40, .12], [.30, .06, .55], [1, .90, .60], 146.8, 2],
    prism: [T("Prism", "Prisme"), T("Rare. You are never the same person twice.", "Rare. Vous n\u2019\u00eates jamais deux fois la m\u00eame personne."), [.20, 1, .80], [1, .20, .85], [1, .90, .35], 277.2, 2]
  };
  var NAMES = Object.keys(AURAS);

  var NOISE = "float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}" +
    "float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}";
  // 1: the light itself, marched through its height so it has real depth (drawn small, then softened)
  var LIGHT = "precision highp float;uniform vec2 r;uniform float t,H,yaw,g,seed,charge,grow,turn;uniform vec3 c1,c2,c3;uniform vec4 P[24];" + NOISE +
    "float curtain(vec2 p){vec2 q=p*.42+seed;vec2 w=vec2(n(q*.8+t*.021),n(q*.8+vec2(9.,3.)-t*.017))-.5;q+=w*2.3;" +
    "float v=n(q*1.15+vec2(t*.012,0.));float e=1.-abs(v*2.-1.);e=pow(e,17.)*1.25;float v2=n(q*1.9+31.);float e2=pow(1.-abs(v2*2.-1.),14.)*.55;" +
    "float fine=.12+2.3*pow(n(p*19.+w*9.+t*.12),1.9)*n(p*3.4-t*.05)*1.9+.45*n(p*7.+t*.06)*n(p*2.1);fine*=.62+.76*n(p*47.+w*14.+t*.16);return (e+e2)*fine*(.22+.78*smoothstep(.16,.62,n(p*.30+seed*3.+t*.009)));}" +
    "void main(){vec2 v=gl_FragCoord.xy/r;float x=(v.x-.5)*r.x/r.y,y=v.y-H;vec3 c=vec3(0.);" +
    "if(y>-.012){vec3 d=normalize(vec3(x*1.15,max(y,0.)*1.25+.015,1.));float a=yaw,cs=cos(a),sn=sin(a);d.xz=mat2(cs,-sn,sn,cs)*d.xz;" +
    "float j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))+turn*.618034);" +
    "for(int i=0;i<30;i++){float k=(float(i)+j)/30.;float al=1.+k*1.25;vec2 p=d.xz*al/(d.y+.13);float q=curtain(p*.92);" +
    "float w=exp(-k*3.3)*smoothstep(0.,.045,k)*1.12;vec3 l=mix(c1,c2,smoothstep(.10,.62,k));l=mix(c3,l,smoothstep(.0,.13,k));c+=l*q*w;}" +
    "float reach=grow*1.25-abs(x)*1.1-n(vec2(x*9.+seed,2.))*.16,top=max(grow-.12,0.)*1.5;float op=smoothstep(0.,.22,reach)*(1.-smoothstep(top,top+.22,y))+step(1.,grow);op=min(op,1.);c*=1.-.72*smoothstep(.46,.78,y);c*=op*(1.+1.6*(1.-grow)*exp(-y*7.));c*=.31*g*(1.+charge*.8);c*=smoothstep(-.01,.10,y);" +
    // what a finger paints: a curtain standing on its path
    "vec3 z=vec3(0.);for(int i=0;i<23;i++){vec4 A=P[i],B=P[i+1];if(A.z>0.&&B.z>0.&&A.w==B.w){float q=B.x-A.x;float u=abs(q)<.0005?0.:clamp((x-A.x)/q,0.,1.);" +
    "float dx=x-mix(A.x,B.x,u);float f=exp(-dx*dx*3800.);float by=mix(A.y,B.y,abs(q)<.004?u:clamp((x-A.x)/q,-1.5,2.5)),s=mix(A.z,B.z,u);float dy=v.y-by;" +
    "float ray=.35+1.1*n(vec2(x*46.+seed,t*.5))*n(vec2(x*13.,t*.3+4.));float b=smoothstep(-.012,.012,dy)*exp(-max(dy,0.)*(6.5-3.*ray));" +
    "z=max(z,mix(mix(c3,c1,smoothstep(0.,.05,dy)),c2,smoothstep(.05,.30,dy))*b*f*s*ray*.95+c3*f*s*exp(-abs(dy)*110.)*.30);}}c+=z;" +
    "}gl_FragColor=vec4(sqrt(1.-exp(-c*1.1)),1.);}";
  // 2: soft glow around it
  var BLUR = "precision mediump float;uniform sampler2D A;uniform vec2 d,r;void main(){vec2 u=gl_FragCoord.xy/r;vec4 c=texture2D(A,u)*.20;" +
    "c+=(texture2D(A,u+d*1.4)+texture2D(A,u-d*1.4))*.18;c+=(texture2D(A,u+d*3.3)+texture2D(A,u-d*3.3))*.13;c+=(texture2D(A,u+d*5.2)+texture2D(A,u-d*5.2))*.09;gl_FragColor=c;}";
  // 3: stars, mountains, trees and water, sharp, with the light on them
  var SCENE = "precision highp float;uniform sampler2D A,G;uniform vec2 r,ar;uniform float t,H,yaw,g,flash,px;uniform vec3 c1,c2,c3;uniform vec4 M;" + NOISE +
    "float f3(vec2 p){return .55*n(p)+.29*n(p*2.07+7.)+.16*n(p*4.3+3.);}" +
    "vec3 light(vec2 u){vec2 e=ar;vec3 a=(texture2D(A,u+e*vec2(1.,.4)).rgb+texture2D(A,u+e*vec2(-.4,1.)).rgb+texture2D(A,u+e*vec2(-1.,-.4)).rgb+texture2D(A,u+e*vec2(.4,-1.)).rgb)*.25,b=texture2D(G,u).rgb;vec3 l=a*a*1.75+b*b*.42+b*.018;return max(vec3(0.),mix(vec3(dot(l,vec3(.30,.50,.20))),l,1.32));}" +
    "vec3 star(vec2 s,float k,float q,float z,float glint){vec2 i=floor(s*k),o=fract(s*k)-.5;float v=h(i+17.);if(v<q)return vec3(0.);float m=(v-q)/(1.-q);" +
    "vec2 e=o-(vec2(h(i+3.),h(i+8.))-.5)*.6;float w=.72+.28*sin(t*(.7+v*3.)+v*700.);float d=length(e)/k*r.y;float b=exp(-d*d/(z*z*px*px))+.10*exp(-d/(z*px*2.6));" +
    "if(glint>0.&&m>.62){vec2 a=abs(e)/k*r.y/px;b+=(exp(-a.x*2.2-a.y*.30)+exp(-a.y*2.2-a.x*.30))*.34*w;}return mix(vec3(.72,.86,1.),vec3(1.,.88,.76),h(i+5.))*b*w*(.12+m*m*1.1);}" +
    "vec3 sky(vec2 u,float x,float y){vec2 s=vec2(x+yaw*.75,y);vec3 c=mix(vec3(.026,.052,.120),vec3(.010,.012,.050),smoothstep(0.,.75,y));" +
    "float band=exp(-pow((y-.42-s.x*.55)*3.0,2.));float nb=f3(s*3.1+3.);c+=band*(vec3(.085,.035,.150)*smoothstep(.35,.8,nb)+vec3(.015,.055,.100)*smoothstep(.4,.85,f3(s*4.4+21.)));" +
    "vec3 l=light(u);float dim=1.-.80*min(1.,dot(l,vec3(.55)));c+=(star(s,13.,.90,1.0,1.)*1.35+star(s+3.,37.,.72,.72,0.)*.95+star(s+7.,88.,.55,.50,0.)*(.34+1.0*band))*dim*smoothstep(-.01,.12,y);" +
    // a shooting star
    "if(M.w>0.){vec2 e=vec2(x,y)-M.xy,dr=normalize(vec2(M.z,-.42));float a=dot(e,-dr),b=abs(dot(e,vec2(dr.y,-dr.x)));c+=vec3(.9,.97,1.)*M.w*step(0.,a)*exp(-a*15.)*exp(-b*r.y/px*.9)*1.6;}" +
    "return c+l;}" +
    "float ridge(float a,float k){vec2 p=vec2(a*k,k*3.1);float q=1.-abs(n(p*1.3)*2.-1.),z=1.-abs(n(p*3.1+5.)*2.-1.),w=1.-abs(n(p*7.3+2.)*2.-1.);return n(p*.55+8.)*(.50*q+.30*z+.13*w)*1.35+.05*n(p*26.);}" +
    "float tree(float a,float y){float b=0.;for(int j=0;j<2;j++){float k=74.+float(j)*47.;float i=floor(a*k),o=fract(a*k)-.5;float q=h(vec2(i,float(j)+2.));float hh=(.010+.026*q*q)*smoothstep(.25,.6,n(vec2(a*5.,3.)));" +
    "float w=(1.-y/hh);float jag=.72+.28*abs(fract(y/hh*6.)*2.-1.);b=max(b,step(0.,w)*step(abs(o+(q-.5)*.3),.40*w*jag));}return b;}" +
    "void main(){vec2 u=gl_FragCoord.xy/r;float as=r.x/r.y,x=(u.x-.5)*as,y=u.y-H;vec3 c;vec3 amb=(c1*.55+c2*.35)*g;float a=x+yaw*.9;" +
    "float m1=.010+.135*ridge(a+4.,2.6),m2=.004+.036*ridge(a*1.2+9.,4.3);float w=1.3/r.y;" +
    "if(y>=0.){c=sky(u,x,y);" +
    "float e1=smoothstep(m1+w,m1-w,y);if(e1>0.){float sl=ridge(a+4.004,2.6)-ridge(a+3.996,2.6);float sh=clamp(.5+sl*5.,0.,1.)*(.55+.45*f3(vec2(a*20.+y*30.,y*42.)));vec3 mt=vec3(.012,.020,.052)+amb*(.030+.150*smoothstep(.25,.75,sh)*smoothstep(-.02,m1,y));mt=mix(mt+amb*.030,mt,smoothstep(0.,.06,y));c=mix(c,mt,e1);}" +
    "float e2=smoothstep(m2+w,m2-w,y);c=mix(c,vec3(.006,.011,.030)+amb*(.018+.05*smoothstep(m2,0.,y)),e2);" +
    "float ys=y;c=mix(c,vec3(.002,.004,.012),max(tree(a*1.4,ys),smoothstep(.0045,.0025,ys-.004*n(vec2(a*30.,1.)))));" +
    "c+=(amb*.20+vec3(.010,.020,.040))*exp(-y*30.)*(.6+.4*n(vec2(a*5.+t*.02,y*20.)));" +
    "}else{float z=-y,dp=1./(z+.035);float r1=n(vec2(x*dp*1.6+t*.05,dp*3.2+t*.55))-.5,r2=n(vec2(x*dp*5.+3.,dp*9.-t*.8))-.5;float am=.004+z*.075;" +
    "float yy=z*1.06+(r1*.8+r2*.45)*am;float xx=x+(r1*.35+r2*.3)*am;yy=max(yy,.0005);vec2 ru=vec2(xx/as+.5,H+yy);" +
    "vec3 s=light(clamp(ru,vec2(.002),vec2(.998)))*smoothstep(1.,.85,ru.y)+mix(vec3(.026,.052,.12),vec3(.010,.014,.05),yy*1.4);" +
    "float ra=xx+yaw*.9;float q1=.010+.135*ridge(ra+4.,2.6);s=mix(s,vec3(.007,.013,.034)+amb*.040,smoothstep(q1+.010,q1-.010,yy));" +
    "float fr=.52+.42*exp(-z*5.5);c=s*fr*vec3(.80,.94,1.);c+=vec3(.002,.005,.014);c+=amb*.05*smoothstep(.34,.5,r1+r2*.4)*exp(-z*7.);c+=(amb*.17+vec3(.009,.018,.036))*exp(-z*42.);}" +
    "c+=(c1*.85+c2*.45)*flash*(.07+1.1*exp(-abs(y)*5.5-x*x*3.));" +
    "c*=1.-.32*dot((u-.5)*vec2(.9,1.),(u-.5)*vec2(.9,1.))*2.;c=c*(1.+c*.12)/(1.+c*.55);c=pow(c,vec3(.90));" +
    "c+=(h(gl_FragCoord.xy+fract(t)*61.)-.5)/170.;gl_FragColor=vec4(c,1.);}";

  var FONT = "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";
  var CSS = "@font-face{font-family:AuraWide;src:url(data:font/woff2;base64," + FONT + ") format('woff2')}" +
    ".acb{position:fixed;inset:0;z-index:2147483000;background:#04061a;color:#f2f6ff;overflow:hidden;font:400 16px/1.45 -apple-system,system-ui,sans-serif;" +
    "--a:#6ff0b8;--b:#8a4bff;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;touch-action:none;opacity:0;transition:opacity 1.1s ease;-webkit-font-smoothing:antialiased}" +
    ".acb.on{opacity:1}.acb canvas{position:absolute;inset:0;width:100%;height:100%;display:block}.acb .fx{pointer-events:none}" +
    ".acb button{font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;-webkit-tap-highlight-color:transparent}.acb button:focus-visible{outline:2px solid var(--a);outline-offset:3px}" +
    ".acb .mark{position:absolute;left:0;right:0;top:calc(max(env(safe-area-inset-top,0px),44px) + 26px);text-align:center;pointer-events:none;transition:opacity 1s ease,transform 1.4s cubic-bezier(.2,.7,.2,1)}" +
    ".acb .mark b{display:flex;justify-content:center;gap:.16em;font:400 38px/1.1 AuraWide,system-ui;filter:drop-shadow(0 1px 5px rgba(2,5,30,.75)) drop-shadow(0 0 18px rgba(110,220,255,.45))}" +
    ".acb .mark i{font:inherit;letter-spacing:0;color:var(--c)}.acb .mark span{display:block;margin-top:9px;font:400 10px/1 AuraWide,system-ui;letter-spacing:.52em;margin-right:-.52em;color:#cfe0ff;opacity:.86}" +
    // opening: a line of light, the letters catch it one by one, then it opens into the sky
    ".acb .dark{position:absolute;inset:0;background:radial-gradient(90% 42% at 50% 47%,#0c1338,#04061a 72%);pointer-events:none;transition:opacity 1.5s ease .1s}.acb:not([data-s=load]) .dark{opacity:0}" +
    ".acb .beam{position:absolute;left:0;right:0;top:47%;height:2px;margin-top:-1px;pointer-events:none;transition:transform 1.3s cubic-bezier(.5,0,.15,1),opacity 1.2s ease .15s}.acb:not([data-s=load]) .beam{transform:scaleY(22);opacity:0}.acb:not([data-s=load]) .beam::before{display:none}" +
    ".acb .beam::before,.acb .beam::after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,transparent 4%,#6ff0b8 28%,#dffcff 50%,#9a6bff 72%,transparent 96%);animation:acbline 1.5s cubic-bezier(.3,.7,.1,1) both}.acb .beam::after{inset:-10px 0;filter:blur(10px);opacity:.8;animation:acbline 1.5s cubic-bezier(.3,.7,.1,1) both,acbwait 1.5s ease-in-out 1.5s infinite alternate}" +
    ".acb .mark{transition:opacity 1s ease,transform 1.5s cubic-bezier(.45,0,.1,1)}.acb[data-s=load] .mark{transform:translateY(var(--mid,30vh)) scale(1.22)}" +
    ".acb .mark i{animation:acbletter 1s cubic-bezier(.2,.7,.2,1) both}.acb .mark i:nth-child(1){animation-delay:.35s}.acb .mark i:nth-child(2){animation-delay:.53s}.acb .mark i:nth-child(3){animation-delay:.71s}.acb .mark i:nth-child(4){animation-delay:.89s}.acb .mark span{animation:acbfade 1s ease 1.25s both}" +
    "@keyframes acbline{from{transform:scaleX(0);opacity:0}to{transform:none;opacity:1}}@keyframes acbwait{to{opacity:.3}}@keyframes acbletter{0%{opacity:0;transform:translateY(16px)}45%{opacity:1;color:#fff}100%{opacity:1;transform:none}}@keyframes acbfade{from{opacity:0}}" +
    ".acb[data-s=aura] .mark{transform:scale(.52);transform-origin:50% 0}.acb[data-s=hold] .mark{opacity:.25}" +
    ".acb .ask{position:absolute;left:28px;right:28px;bottom:calc(env(safe-area-inset-bottom,0px) + 40px);text-align:center;pointer-events:none;transition:opacity .7s ease;opacity:0}.acb[data-s=home] .ask,.acb[data-s=hold] .ask{opacity:1}" +
    ".acb .ask .ring{width:104px;height:104px;margin:0 auto 20px;border-radius:50%;position:relative;transition:transform .6s cubic-bezier(.2,.8,.2,1)}.acb .ask .ring::before{content:'';position:absolute;inset:0;border-radius:50%;padding:1.5px;background:conic-gradient(from 200deg,#8dffd0,#5fb8ff,#a77bff,#8dffd0);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;animation:acbturn 9s linear infinite}" +
    ".acb .ask .ring::after{content:'';position:absolute;inset:13px;border-radius:50%;background:radial-gradient(circle at 50% 62%,rgba(245,255,252,.95),rgba(125,255,208,.75) 20%,rgba(85,190,255,.48) 44%,rgba(140,85,255,.34) 68%,rgba(120,70,255,.06) 100%);box-shadow:0 0 34px rgba(110,235,220,.50),0 0 80px rgba(125,95,255,.34);animation:acbpulse 3.4s ease-in-out infinite}" +
    ".acb[data-s=hold] .ring{transform:scale(1.16)}.acb .ask p{margin:0;font-size:19px;font-weight:500;letter-spacing:-.01em;text-shadow:0 1px 14px rgba(2,5,25,.8)}.acb .ask small{display:block;margin-top:3px;font-size:14px;color:#b9c9ea}" +
    "@keyframes acbturn{to{transform:rotate(360deg)}}@keyframes acbpulse{0%,100%{transform:scale(.90);opacity:.78}50%{transform:scale(1.03);opacity:1}}" +
    ".acb .you{position:absolute;left:0;right:0;bottom:0;padding:120px 26px calc(env(safe-area-inset-bottom,0px) + 26px);background:linear-gradient(transparent,rgba(3,5,22,.52) 40%,rgba(3,5,22,.80));pointer-events:none;opacity:0;transition:opacity .9s ease}.acb[data-s=aura] .you{opacity:1}.acb.up .you{opacity:0;transition-duration:.25s}" +
    ".acb .you .top{font-size:14px;font-weight:500;color:#c4d3f3;display:flex;gap:9px;align-items:center}.acb .you .top i{font-style:normal;font-size:12px;font-weight:600;padding:3px 9px;border-radius:99px;color:#04101c;background:linear-gradient(100deg,var(--a),var(--b))}" +
    ".acb .you h2{margin:9px 0 8px;font:400 33px/1.16 AuraWide,system-ui;letter-spacing:-.015em;color:#fff;text-shadow:0 0 34px var(--a),0 0 2px rgba(255,255,255,.35);text-wrap:balance}.acb .you h2 span{display:inline-block;white-space:pre;opacity:0;transform:translateY(12px);filter:blur(7px);transition:opacity .8s ease,transform .9s cubic-bezier(.2,.7,.2,1),filter .8s ease}.acb[data-s=aura] .you h2 span{opacity:1;transform:none;filter:none}" +
    ".acb .you p{margin:0 0 20px;font-size:18px;line-height:1.4;color:#e3ebff;max-width:24em;text-wrap:pretty}" +
    ".acb .bar{display:flex;gap:10px}.acb[data-s=aura] .bar{pointer-events:auto}.acb .bar button{height:52px;border-radius:26px;display:flex;align-items:center;justify-content:center;gap:9px;font-size:16px;font-weight:600;background:rgba(160,185,255,.16);-webkit-backdrop-filter:blur(18px) saturate(1.5);backdrop-filter:blur(18px) saturate(1.5);box-shadow:inset 0 0 0 .7px rgba(215,228,255,.30);transition:transform .2s ease}" +
    ".acb .bar button:active{transform:scale(.96)}.acb .bar .next{flex:1;background:#f2f6ff;color:#0a1030;box-shadow:none}.acb .bar .sq{flex:none;width:52px}.acb svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}" +
    ".acb .tip{position:absolute;left:0;right:0;top:34%;text-align:center;font-size:17px;font-weight:500;text-shadow:0 1px 16px rgba(2,5,25,.95);opacity:0;transition:opacity .9s ease;pointer-events:none}.acb .tip.on{opacity:.95}" +
    ".acb .veil{position:absolute;inset:0;cursor:pointer;background:rgba(2,4,18,.5);opacity:0;pointer-events:none;transition:opacity .35s ease}.acb.up .veil{opacity:1;pointer-events:auto}" +
    ".acb .sheet{position:absolute;left:0;right:0;bottom:0;max-height:88%;overflow:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;box-sizing:border-box;padding:12px 20px calc(env(safe-area-inset-bottom,0px) + 22px);border-radius:34px 34px 0 0;background:rgba(11,16,44,.93);-webkit-backdrop-filter:blur(34px) saturate(1.6);backdrop-filter:blur(34px) saturate(1.6);box-shadow:inset 0 .7px 0 rgba(215,228,255,.32);transform:translateY(102%);visibility:hidden;transition:transform .5s cubic-bezier(.2,.85,.2,1),visibility 0s .5s}.acb.up .sheet{transform:none;visibility:visible;transition:transform .5s cubic-bezier(.2,.85,.2,1)}" +
    ".acb .sheet .grab{display:block;width:100%;height:30px;margin:-12px 0 2px;touch-action:none}.acb .grab::before{content:'';display:block;width:38px;height:5px;border-radius:3px;background:rgba(200,215,255,.35);margin:0 auto}.acb .sheet h3{margin:0;font:400 20px/1.2 AuraWide,system-ui}.acb .sheet .n{margin:6px 0 18px;color:#b9c9ea;font-size:15px}" +
    ".acb .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:18px 8px}.acb .orb{display:grid;justify-items:center;gap:9px;font-size:13px;font-weight:500;text-align:center;line-height:1.25;align-content:start}.acb .orb i{width:78px;height:78px;border-radius:50%;position:relative;overflow:hidden;background:#0b1130;box-shadow:0 0 26px -4px var(--a),inset 0 0 0 .7px rgba(255,255,255,.28)}" +
    ".acb .orb i::before{content:'';position:absolute;inset:-12%;background:radial-gradient(60% 34% at 40% 66%,var(--a),transparent 72%),radial-gradient(70% 60% at 66% 26%,var(--b),transparent 74%),radial-gradient(40% 14% at 52% 70%,#fff,transparent 80%);filter:blur(4px)}.acb .orb[data-no]{color:#8494bd}.acb .orb[data-no] i{box-shadow:inset 0 0 0 1px rgba(160,180,230,.22);background:rgba(120,140,200,.07)}.acb .orb[data-no] i::before{opacity:.20;filter:blur(9px)}" +
    ".acb .foot{margin:22px 0 0;padding-top:16px;border-top:.7px solid rgba(200,215,255,.18);display:flex;justify-content:space-between;align-items:center;gap:16px;font-size:13px;color:#a9b9de}.acb .foot button{flex:none;min-height:44px;padding:0 4px;color:#f2f6ff;font-weight:600;font-size:15px}" +
    ".acb .pic{position:relative;width:min(56vw,30vh,250px);margin:2px auto 18px;border-radius:26px;overflow:hidden;box-shadow:0 0 0 3px #05071c,0 0 0 4px rgba(200,215,255,.30),0 18px 60px rgba(0,0,0,.55)}.acb .pic img{display:block;width:100%;-webkit-touch-callout:default;-webkit-user-select:auto;user-select:auto;touch-action:auto}" +
    ".acb .clock{position:absolute;left:0;right:0;top:9%;text-align:center;pointer-events:none;color:#fff;font-size:10.5px;font-weight:600}.acb .clock b{display:block;font:600 48px/1.05 -apple-system,system-ui,sans-serif;letter-spacing:-.02em}" +
    ".acb .two{display:grid;grid-template-columns:1fr 1fr;gap:3px;padding:3px;margin:0 0 12px;border-radius:24px;background:rgba(160,185,255,.13)}.acb .two button{min-height:42px;border-radius:21px;font-size:15px;font-weight:600;color:#b9c9ea}.acb .two [aria-pressed=true]{background:rgba(190,208,255,.24);color:#fff}" +
    ".acb .go{display:block;width:100%;height:52px;border-radius:26px;background:#f2f6ff;color:#0a1030;font-size:16px;font-weight:600;margin:0 0 12px}.acb .sheet .c{text-align:center;margin:0 0 4px;color:#b9c9ea;font-size:14px;text-wrap:balance}.acb .wait{height:46vh;display:grid;place-content:center;color:#b9c9ea;font-size:16px}" +
    "@media (max-height:700px){.acb .ask .ring{width:84px;height:84px}.acb .you h2{font-size:28px}}@media (prefers-reduced-motion:reduce){.acb .mark,.acb .beam{transition-duration:.01s}.acb .mark i,.acb .beam::before,.acb .beam::after{animation:acbfade .6s ease both!important}.acb .ring::before,.acb .ring::after{animation:none!important}}";

  function el(tag, cls, parent) { var e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; }
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} }
  function read() { try { var v = JSON.parse(get(KEY)); return Array.isArray(v) ? v.filter(function (x) { return x && AURAS[x.k]; }) : []; } catch (e) { return []; } }
  function call(f) { try { var r = f(window.Aura); if (r && r.catch) r.catch(function () {}); return r; } catch (e) {} }
  function tick(style, intensity) { if (window.Aura) call(function (A) { return A.haptic("impact", { style: style, intensity: intensity }); }); }
  function rgb(c) { return "rgb(" + c.map(function (x) { return Math.round(255 * Math.min(1, x * .85 + .15)); }).join(",") + ")"; }
  function pick() { var x = Math.random() * 100, i = 0; while (i < NAMES.length - 1 && (x -= AURAS[NAMES[i]][6]) >= 0) i++; return NAMES[i]; }

  // ---------------- sound: soft bells in a big room, only when touched ----------------
  function Sound(on) {
    var C = null, out, pad = null, last = 0, S = { on: on };
    function ready() {
      if (!S.on) return false;
      if (!C) try {
        C = new (window.AudioContext || window.webkitAudioContext)(); out = C.createGain(); out.gain.value = .55;
        var L = C.sampleRate * 3.4 | 0, b = C.createBuffer(2, L, C.sampleRate); for (var c = 0; c < 2; c++) for (var d = b.getChannelData(c), i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 2.6);
        var room = C.createConvolver(), wet = C.createGain(); room.buffer = b; wet.gain.value = .55; out.connect(C.destination); out.connect(room); room.connect(wet); wet.connect(C.destination);
      } catch (e) { S.on = false; return false; }
      if (C.state !== "running") C.resume().catch(function () {});
      return true;
    }
    function bell(f, v, at) {
      if (!ready()) return; var t = C.currentTime + (at || 0);
      [[1, 1, 2.4], [2.005, .32, 1.5], [3.01, .12, .8]].forEach(function (p) { var o = C.createOscillator(), g = C.createGain(); o.frequency.value = f * p[0]; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * p[1], t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + p[2]); o.connect(g); g.connect(out); o.start(t); o.stop(t + p[2] + .05); });
    }
    var SCALE = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2, 9 / 4, 5 / 2, 3];
    S.bell = bell; S.wake = function () { if (C && C.state !== "running") C.resume().catch(function () {}); };
    S.paint = function (x, root) { var now = Date.now(); if (now - last < 150) return; last = now; bell(root * SCALE[Math.max(0, Math.min(8, Math.floor(x * 9)))] * 2, .07); };
    S.rise = function (root) { // while a finger holds
      if (pad || !ready()) return; var t = C.currentTime, g = C.createGain(), lp = C.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.setValueAtTime(180, t); lp.frequency.exponentialRampToValueAtTime(2600, t + 3); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.13, t + 2.8); lp.connect(g); g.connect(out);
      pad = { g: g, o: [.5, .752, 1, 1.003, 1.5].map(function (k) { var o = C.createOscillator(); o.type = "triangle"; o.frequency.setValueAtTime(root * k * .75, t); o.frequency.exponentialRampToValueAtTime(root * k, t + 3); o.connect(lp); o.start(t); return o; }) };
    };
    S.fall = function (s) { if (!pad) return; var p = pad, t = C.currentTime; pad = null; p.g.gain.cancelScheduledValues(t); p.g.gain.setTargetAtTime(.0001, t, s || .25); p.o.forEach(function (o) { o.stop(t + 3); }); };
    S.bloom = function (root) { S.fall(.7); [1, 5 / 4, 3 / 2, 2, 5 / 2, 3].forEach(function (k, i) { bell(root * k, .13 - i * .012, i * .085); }); bell(root / 2, .16); };
    S.end = function () { S.fall(.1); if (C) { var c = C; C = null; setTimeout(function () { c.close(); }, 900); } };
    return S;
  }

  function options(o) {
    var d = (tag && tag.dataset) || {}, r = { aura: d.aura, sound: d.sound !== "false", back: d.back !== "false" };
    for (var k in o || {}) if (o[k] !== undefined) r[k] = o[k];
    return r;
  }
  function tell(active) { document.dispatchEvent(new CustomEvent("auraclip", { detail: { active: active } })); }

  function open(o, atOnce) {
    if (current) return;
    o = options(o);
    var found = read(), now = found[0] || null, sound = Sound(o.sound !== false && get("auraclip.quiet") == null);
    var root = el("div", "acb"); el("style", "", root).textContent = CSS;
    root.setAttribute("aria-label", "Aura"); root.dataset.s = "load"; root.style.setProperty("--mid", Math.round(innerHeight * .47 - 172) + "px");
    var cv = el("canvas", "", root), fx = el("canvas", "fx", root), X = fx.getContext("2d"); el("div", "dark", root); el("div", "beam", root);
    var mark = el("div", "mark", root), word = el("b", "", mark); ["#83ffcb", "#70e6f0", "#7cbcff", "#a680ff"].forEach(function (c, i) { var l = el("i", "", word); l.textContent = "AURA"[i]; l.style.setProperty("--c", c); }); el("span", "", mark).textContent = "BROWSER";
    var ask = el("div", "ask", root); el("div", "ring", ask); var askP = el("p", "", ask), askS = el("small", "", ask);
    var you = el("div", "you", root), top = el("div", "top", you), name = el("h2", "", you), line = el("p", "", you), bar = el("div", "bar", you);
    function button(cls, id, html, label) { var b = el("button", cls, bar); b.dataset.do = id; b.innerHTML = html; b.setAttribute("aria-label", label); return b; }
    button("next", "again", T("Read another", "En lire une autre"), T("Read another", "En lire une autre"));
    button("sq", "browse", '<svg viewBox="0 0 24 24"><circle cx="7" cy="7" r="3.4"/><circle cx="17" cy="7" r="3.4"/><circle cx="7" cy="17" r="3.4"/><circle cx="17" cy="17" r="3.4"/></svg>', T("Browse auras", "Parcourir les auras"));
    button("sq", "save", '<svg viewBox="0 0 24 24"><path d="M12 15V3.8M7.8 7.8 12 3.6l4.2 4.2M6.5 11H5v9.5h14V11h-1.500"/></svg>', T("Keep a picture", "Garder une image"));
    var tip = el("div", "tip", root); tip.textContent = T("Swipe to paint the sky", "Glissez pour peindre le ciel");
    var veil = el("button", "veil", root), sheet = el("div", "sheet", root);
    veil.dataset.do = "shut"; veil.tabIndex = -1; veil.setAttribute("aria-label", T("Close", "Fermer"));
    (document.body || document.documentElement).appendChild(root);

    // ---------------- drawing ----------------
    var gl = cv.getContext("webgl", { antialias: false, alpha: false, powerPreference: "high-performance" }), prog = {}, tex = {};
    function make(frag) {
      var P = gl.createProgram();
      [[gl.VERTEX_SHADER, "attribute vec2 v;void main(){gl_Position=vec4(v,0,1);}"], [gl.FRAGMENT_SHADER, frag]].forEach(function (x) { var S = gl.createShader(x[0]); gl.shaderSource(S, x[1]); gl.compileShader(S); if (!gl.getShaderParameter(S, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(S)); gl.attachShader(P, S); });
      gl.bindAttribLocation(P, 0, "v"); gl.linkProgram(P); var U = {}; for (var i = 0, k = gl.getProgramParameter(P, gl.ACTIVE_UNIFORMS); i < k; i++) { var u = gl.getActiveUniform(P, i); U[u.name.replace("[0]", "")] = gl.getUniformLocation(P, u.name); } return { p: P, u: U };
    }
    function target(k, w, h) {
      var x = tex[k]; if (x && x.w === w && x.h === h) return x; if (!x) x = tex[k] = { t: gl.createTexture(), f: gl.createFramebuffer() }; x.w = w; x.h = h; x.fresh = true;
      gl.bindTexture(gl.TEXTURE_2D, x.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p[0], p[1]); });
      gl.bindFramebuffer(gl.FRAMEBUFFER, x.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x.t, 0); return x;
    }
    function setup() { tex = {}; gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); prog = { light: make(LIGHT), blur: make(BLUR), scene: make(SCENE) }; }
    if (gl) { cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); }); cv.addEventListener("webglcontextrestored", setup); } // (iOS can take it back in the background)
    else cv.style.background = "linear-gradient(#0a0a2c,#34197a 34%,#16a37c 68%,#04081c 80%)";

    var CARD = AURAS.borealis, C = [CARD[2].slice(), CARD[3].slice(), CARD[4].slice()], want = CARD, seed = 3.7, wantG = .5;
    var S = { t: Math.random() * 400, H: atOnce || !now ? .52 : .46, yaw: 0, vy: 0, g: 0, flash: 0, charge: 0, grow: 0 }, wantH = .2;
    var path = [], stroke = 0, meteor = { a: 0, next: 5 }, quality = Math.min(window.devicePixelRatio || 1, 2), lightScale = .9, slow = matchMedia("(prefers-reduced-motion: reduce)").matches ? .25 : 1;
    var turn = 0;
    function draw(W, H, big) {
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      if (!gl) return;
      var part = big ? Math.min(.56, 1000 / W) : lightScale / quality, w = Math.round(W * part), h = Math.round(H * part), wide = big ? w / (root.clientWidth * .9) : 1, L = target("light", w, h), a = target("a", w >> 1, h >> 1), b = target("b", w >> 1, h >> 1), p, u;
      function pass(P, to, x, y) { gl.useProgram(P.p); gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.f : null); gl.viewport(0, 0, x, y); gl.uniform2f(P.u.r, x, y); return P.u; }
      function sees(unit, x, loc) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, x.t); gl.uniform1i(loc, unit); }
      function go() { gl.drawArrays(gl.TRIANGLES, 0, 3); }
      function shared(u) { gl.uniform1f(u.t, S.t); gl.uniform1f(u.H, S.H); gl.uniform1f(u.yaw, S.yaw); gl.uniform1f(u.g, S.g); gl.uniform3fv(u.c1, C[0]); gl.uniform3fv(u.c2, C[1]); gl.uniform3fv(u.c3, C[2]); }
      u = pass(prog.light, L, w, h); shared(u); gl.uniform1f(u.seed, seed); gl.uniform1f(u.charge, S.charge); gl.uniform1f(u.grow, big ? 1 : S.grow); p = new Float32Array(96); path.forEach(function (q, i) { p.set([q.x, q.y, Math.max(0, q.s), q.k], i * 4); }); gl.uniform4fv(u.P, p);
      gl.enable(gl.BLEND); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
      for (var q = 0, k = big ? 24 : L.fresh ? 12 : 1; q < k; q++) { gl.blendColor(0, 0, 0, k > 1 ? 1 / (q + 1) : .18); gl.uniform1f(u.turn, turn = (turn + 1) % 64); go(); }
      gl.disable(gl.BLEND); L.fresh = false;
      u = pass(prog.blur, a, a.w, a.h); sees(0, L, u.A); gl.uniform2f(u.d, 1.6 * wide / a.w, 0); go();
      u = pass(prog.blur, b, b.w, b.h); sees(0, a, u.A); gl.uniform2f(u.d, 0, 1.6 * wide / b.h); go();
      u = pass(prog.blur, a, a.w, a.h); sees(0, b, u.A); gl.uniform2f(u.d, 3.6 * wide / a.w, 0); go();
      u = pass(prog.blur, b, b.w, b.h); sees(0, a, u.A); gl.uniform2f(u.d, 0, 3.6 * wide / b.h); go();
      u = pass(prog.scene, null, W, H); shared(u); sees(0, L, u.A); sees(1, b, u.G); gl.uniform1f(u.flash, S.flash); gl.uniform2f(u.ar, 1.1 / w, 1.1 / h); gl.uniform1f(u.px, W / root.clientWidth); gl.uniform4f(u.M, meteor.x || 0, meteor.y || 0, meteor.d || 1, big ? 0 : meteor.a); go();
    }

    // how much light there is in a sky (0 to 1), and how far across it reaches, before anyone sees it
    var lum = .3, level = 1;
    function look(sd, at) {
      if (!gl) return 1; var w = 24, h = 52, x = target("look", w, h), P = prog.light, u = P.u, px = new Uint8Array(w * h * 4), wide = 0, all = 0;
      gl.useProgram(P.p); gl.bindFramebuffer(gl.FRAMEBUFFER, x.f); gl.viewport(0, 0, w, h); gl.uniform2f(u.r, w, h); gl.uniform1f(u.t, at); gl.uniform1f(u.H, .2); gl.uniform1f(u.yaw, S.yaw); gl.uniform1f(u.g, 1); gl.uniform1f(u.seed, sd); gl.uniform1f(u.charge, 0); gl.uniform1f(u.grow, 1);
      gl.uniform3f(u.c1, 1, 1, 1); gl.uniform3f(u.c2, 1, 1, 1); gl.uniform3f(u.c3, 1, 1, 1); gl.uniform4fv(u.P, new Float32Array(96)); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
      for (var i = 0; i < w; i++) { var c = 0; for (var j = 13; j < 35; j++) c += px[(j * w + i) * 4] / 255 / 22; all += c / w; if (c > .26) wide++; }
      lum = all; return all > .62 ? .3 : Math.min(all, .45) * .8 + wide / w * .6;
    }
    // the best of a few, so nobody gets an empty one
    function best(sd) { var top = [-1], i, k, at, v; for (i = 0; i < 14; i++) { k = sd == null ? +(Math.random() * 60).toFixed(3) : sd; at = sd == null ? S.t : Math.random() * 400; v = look(k, at); if (v > top[0]) { top = [v, k, at]; level = Math.max(.9, Math.min(1.8, .36 / (lum + .01))); } } return top; }

    // the dust that gathers under the finger, then flies
    var dust = [], dot = el("canvas"); dot.width = dot.height = 32; (function (x) { var g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, "#fff"); g.addColorStop(.18, "rgba(255,255,255,.75)"); g.addColorStop(.45, "rgba(255,255,255,.16)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 32, 32); })(dot.getContext("2d"));
    var tinted = {}; function tint(c) { var k = rgb(c); if (!tinted[k]) { var d = el("canvas"), x = d.getContext("2d"); d.width = d.height = 32; x.drawImage(dot, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = k; x.fillRect(0, 0, 32, 32); x.globalCompositeOperation = "lighter"; x.globalAlpha = .55; x.drawImage(dot, 0, 0); tinted[k] = d; } return tinted[k]; }
    function sparks(dt) {
      var W = root.clientWidth, H = root.clientHeight, q = Math.min(window.devicePixelRatio || 1, 2); if (fx.width !== Math.round(W * q)) { fx.width = Math.round(W * q); fx.height = Math.round(H * q); }
      X.setTransform(q, 0, 0, q, 0, 0); X.clearRect(0, 0, W, H);
      if (holding) for (var i = 0; i < 2 + S.charge * 5; i++) { var a = Math.random() * 6.283, R = 110 + Math.random() * 190; dust.push({ x: spot.x + Math.cos(a) * R, y: spot.y + Math.sin(a) * R, a: a, R: R, in: 1, l: 0, z: 3 + Math.random() * 7, c: C[Math.random() * 3 | 0] }); }
      if (dust.length > 320) dust.splice(0, dust.length - 320);
      X.globalCompositeOperation = "lighter";
      if (holding || S.charge > .02) { // the ring that fills around the finger
        var ch = S.charge, g = X.createRadialGradient(spot.x, spot.y, 0, spot.x, spot.y, 70 + 130 * ch); g.addColorStop(0, rgb(C[2]).replace("rgb", "rgba").replace(")", "," + (.16 + .5 * ch) + ")")); g.addColorStop(1, "rgba(0,0,0,0)"); X.fillStyle = g; X.fillRect(0, 0, W, H);
        X.lineCap = "round"; X.lineWidth = 3; X.strokeStyle = "rgba(255,255,255,.18)"; X.beginPath(); X.arc(spot.x, spot.y, 66, 0, 6.2832); X.stroke(); X.strokeStyle = rgb(C[0]); X.shadowColor = rgb(C[0]); X.shadowBlur = 18; X.beginPath(); X.arc(spot.x, spot.y, 66, -1.5708, -1.5708 + 6.2832 * ch); X.stroke(); X.shadowBlur = 0;
      }
      dust = dust.filter(function (d) {
        d.l += dt; var al;
        if (d.in) { d.R -= dt * (150 + 230 * S.charge) * (holding ? 1 : -.6); d.a += dt * 1.7; d.x = spot.x + Math.cos(d.a) * d.R; d.y = spot.y + Math.sin(d.a) * d.R; al = Math.min(1, d.l * 3) * Math.min(1, d.R / 40); if (!holding) al *= Math.max(0, 1 - (d.o = (d.o || 0) + dt * 1.6)); if (d.R < 8 || al <= .01 && d.l > .2) return false; }
        else { d.x += d.vx * dt; d.y += d.vy * dt; d.vx *= 1 - 1.3 * dt; d.vy = d.vy * (1 - 1.3 * dt) - 12 * dt; al = Math.max(0, 1 - d.l / d.L); if (!al) return false; al *= .65 + .35 * Math.sin(d.l * 9 + d.z); }
        X.globalAlpha = al; X.drawImage(tint(d.c), d.x - d.z, d.y - d.z, d.z * 2, d.z * 2); return true;
      });
      X.globalAlpha = 1; X.globalCompositeOperation = "source-over";
    }
    function burst(k, x, y, v) { for (var i = 0; i < k; i++) { var a = Math.random() * 6.283, s = v * (.2 + Math.random()); dust.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - v * .35, l: 0, L: 1.1 + Math.random() * 2.2, z: 2 + Math.random() * 7, c: want[2 + (Math.random() * 3 | 0)] }); } }

    // ---------------- what's on screen ----------------
    var holding = false, spot = { x: 0, y: 0 }, alive = true, last = 0, bad = 0, lastTick = 0, hint = false, fingers = {}, backTimer = 0, wait = 0, touched = false, timers = [];
    function later(f, ms) { timers.push(setTimeout(f, ms)); }
    function stage(s) { root.dataset.s = s; }
    function home() {
      want = CARD; wantG = level * .85; askP.textContent = T("Touch and hold to see your aura", "Touchez longuement pour voir votre aura");
      askS.textContent = found.length ? T("Pass the phone to someone", "Passez le t\u00e9l\u00e9phone \u00e0 quelqu\u2019un") : T("Everyone\u2019s is different", "Chacun a la sienne"); stage("home");
    }
    function reveal(x, fresh) {
      now = x; var A = AURAS[x.k]; want = A; if (seed !== x.seed) { seed = x.seed; S.t = best(seed)[2]; } wantG = level * (.44 / Math.max(.34, .30 * (A[2][0] + A[3][0]) / 2 + .50 * (A[2][1] + A[3][1]) / 2 + .20 * (A[2][2] + A[3][2]) / 2)); root.style.setProperty("--a", rgb(A[2])); root.style.setProperty("--b", rgb(A[3]));
      var d = new Date(x.at), today = d.toDateString() === new Date().toDateString(); top.textContent = "";
      el("span", "", top).textContent = (fresh ? T("Your aura", "Votre aura") : T("Seen", "Vue")) + (fresh ? "" : (today ? T(" today at ", " aujourd\u2019hui \u00e0 ") : " " + d.toLocaleDateString([], { month: "long", day: "numeric" }) + T(" at ", " \u00e0 ")) + d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }));
      if (A[6] < 12) el("i", "", top).textContent = T("1 in ", "1 sur ") + Math.round(100 / A[6]);
      name.textContent = ""; name.setAttribute("aria-label", A[0]); A[0].split(" ").forEach(function (w, i, all) { var W = el("span", "", name); W.style.transitionDelay = (fresh ? .35 : .1) + i * .16 + "s"; W.textContent = w; if (i < all.length - 1) name.appendChild(document.createTextNode(" ")); });
      line.textContent = A[1]; requestAnimationFrame(function () { requestAnimationFrame(function () { stage("aura"); }); });
      if (!hint && found.length < 3) { hint = true; later(function () { if (root.dataset.s === "aura" && !path.length) { tip.classList.add("on"); later(function () { tip.classList.remove("on"); }, 4200); } }, 3200); }
    }
    function complete() {
      holding = false; touched = true; var x = { k: (!found.length && AURAS[o.aura]) ? o.aura : next, at: Date.now(), seed: best()[1] };
      found.unshift(x); found = found.slice(0, 60); seed = x.seed; put(KEY, JSON.stringify(found));
      C = [AURAS[x.k][2].slice(), AURAS[x.k][3].slice(), AURAS[x.k][4].slice()]; want = AURAS[x.k]; S.flash = 1; S.g = 1.7; S.grow = .12; S.charge = 0; dust = []; burst(150, spot.x, spot.y, 430); sound.bloom(want[5]); tick("heavy", 1); later(function () { tick("medium", .7); }, 130); later(function () { tick("soft", .5); }, 290);
      stage("bloom"); later(function () { if (alive && root.dataset.s === "bloom") reveal(x, true); }, 900);
    }
    var next = pick();

    function frame(ms) {
      if (!alive) return; requestAnimationFrame(frame);
      var dt = Math.min(.1, (ms - last) / 1000 || .016); if (dt < .015) return; last = ms;
      if (dt > .037) { if (++bad > 14) { bad = 0; if (lightScale > .34) lightScale *= .8; else if (quality > 1) quality = Math.max(1, quality * .8); } } else bad = Math.max(0, bad - .5);
      S.t += dt * slow * (1 + S.charge * 2.5); var k = 1 - Math.exp(-dt * 1.7);
      S.H += (wantH - S.H) * (1 - Math.exp(-dt * .95)); S.g += (wantG * (holding ? 1 - .35 * S.charge : 1) - S.g) * (1 - Math.exp(-dt * .9)); S.flash *= Math.exp(-dt * 2.4); if (root.dataset.s !== "load") S.grow = Math.min(1, S.grow + dt / 3.2);
      S.yaw += S.vy * dt; S.vy *= Math.exp(-dt * 1.5); S.yaw += dt * .0035 * slow;
      if (holding) { // every color goes by while it looks for yours
        var hue = S.t * 1.1, A = AURAS[NAMES[Math.floor(hue) % NAMES.length]]; for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) C[i][j] += (A[2 + i][j] - C[i][j]) * (1 - Math.exp(-dt * 5));
        S.charge = Math.min(1, S.charge + dt / 3); if (S.t - lastTick > (.9 - .7 * S.charge) * (1 + S.charge * 2)) { lastTick = S.t; tick("soft", .3 + .7 * S.charge); } if (S.charge >= 1) complete();
      } else { S.charge = Math.max(0, S.charge - dt * 1.4); for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) C[i][j] += (want[2 + i][j] - C[i][j]) * k; }
      path.forEach(function (q) { q.s -= dt / 7; }); while (path.length && path[0].s <= 0) path.shift();
      if (meteor.a > 0) { meteor.x += meteor.d * dt * .75; meteor.y -= .42 * dt * .75; meteor.a -= dt * 1.25; } else if ((meteor.next -= dt) < 0) { meteor.next = 7 + Math.random() * 12; meteor.d = Math.random() < .5 ? -1 : 1; meteor.x = -meteor.d * Math.random() * .2; meteor.y = .5 + Math.random() * .25; meteor.a = 1; }
      draw(Math.round(root.clientWidth * quality), Math.round(root.clientHeight * quality)); sparks(dt);
    }

    // ---------------- the collection, a picture ----------------
    function up() { root.classList.add("up"); } function shut() { root.classList.remove("up"); }
    function grab() { var g = el("button", "grab", sheet); g.dataset.do = "shut"; g.setAttribute("aria-label", T("Close", "Fermer")); }
    var acts = {
      shut: shut, again: function () { tick("light", .6); next = pick(); home(); },
      browse: function () {
        tick("light", .5); sheet.textContent = ""; grab(); var seen = {}; found.forEach(function (x, i) { if (!(x.k in seen)) seen[x.k] = i; }); var c = Object.keys(seen).length;
        el("h3", "", sheet).textContent = T("Auras", "Auras"); el("p", "n", sheet).textContent = T(c + " of " + NAMES.length + " found", c + " sur " + NAMES.length + (c > 1 ? " trouv\u00e9es" : " trouv\u00e9e")); var G = el("div", "grid", sheet);
        NAMES.forEach(function (k) { var A = AURAS[k], b = el("button", "orb", G), yes = k in seen; b.style.setProperty("--a", rgb(A[2])); b.style.setProperty("--b", rgb(A[3])); el("i", "", b); el("span", "", b).textContent = yes ? A[0] : "1" + T(" in ", " sur ") + Math.round(100 / A[6]); if (yes) { b.dataset.do = "see"; b.dataset.i = seen[k]; } else { b.dataset.no = ""; b.disabled = true; b.setAttribute("aria-label", T("Not found yet", "Pas encore trouv\u00e9e")); } });
        var f = el("div", "foot", sheet); el("span", "", f).textContent = T("Just for fun. Everything stays on this phone.", "Pour le plaisir. Tout reste sur ce t\u00e9l\u00e9phone."); var q = el("button", "", f); q.dataset.do = "quiet"; q.textContent = sound.on ? T("Sound on", "Son activ\u00e9") : T("Sound off", "Son coup\u00e9"); up();
      },
      quiet: function (b) { sound.on = !sound.on; put("auraclip.quiet", sound.on ? null : "1"); if (!sound.on) sound.fall(.05); b.textContent = sound.on ? T("Sound on", "Son activ\u00e9") : T("Sound off", "Son coup\u00e9"); if (sound.on) sound.bell(440, .1); },
      see: function (b) { shut(); stage("bloom"); S.flash = .35; S.g = 1.3; S.grow = .12; sound.bloom(AURAS[found[+b.dataset.i].k][5]); tick("medium", .7); later(function () { reveal(found[+b.dataset.i]); }, 350); },
      save: function () { tick("light", .5); pics = {}; sheet.textContent = ""; grab(); el("div", "wait", sheet).textContent = T("Drawing it in full quality\u2026", "Dessin en pleine qualit\u00e9\u2026"); up(); later(function () { if (root.classList.contains("up")) photo(true); }, 560); },
      wall: function () { tick("light", .4); photo(true); }, named: function () { tick("light", .4); photo(false); },
      share: function () {
        tick("medium", .6); window.Aura.share({ files: [{ data: shot.split(",")[1], type: "image/jpeg", name: "aura.jpg" }] }).catch(function () { shot && note(true); });
      }
    };
    var shot = "", pics = {}, noteLine = null;
    function note(byHand) {
      noteLine.textContent = (byHand ? T("Touch and hold the picture to save it.", "Touchez longuement l\u2019image pour l\u2019enregistrer.") : T("Choose Save Image.", "Choisissez Enregistrer l\u2019image.")) +
        (sheet.dataset.wall ? /Android/.test(navigator.userAgent) ? T(" Then open it in your photos and set it as wallpaper.", " Puis ouvrez-la dans vos photos et choisissez-la comme fond d\u2019\u00e9cran.") : T(" Then in Photos: Share, Use as Wallpaper.", " Puis dans Photos : Partager, Utiliser en fond d\u2019\u00e9cran.") : "");
    }
    function picture(wall) { // the sky by itself in this phone's own size, or with its name
      var q = Math.min(window.devicePixelRatio || 1, 3), a = Math.min(screen.width, screen.height), b = Math.max(screen.width, screen.height), phone = wall && b / a > 1.6, up_ = Math.min(4 / 3, 3800 / (b * q)), W = phone ? Math.round(a * q * up_) : 1290, H = phone ? Math.round(b * q * up_) : 2796;
      var c = el("canvas"), x = c.getContext("2d"), A = AURAS[now.k], keep = [S.H, S.g, S.flash]; c.width = W; c.height = H; S.H = .2; S.g = wantG; S.flash = 0; draw(W, H, true); if (gl) x.drawImage(cv, 0, 0); S.H = keep[0]; S.g = keep[1]; S.flash = keep[2];
      if (!wall) {
        var g = x.createLinearGradient(0, H * .68, 0, H); g.addColorStop(0, "rgba(3,5,22,0)"); g.addColorStop(1, "rgba(3,5,22,.82)"); x.fillStyle = g; x.fillRect(0, 0, W, H); x.textAlign = "center"; x.fillStyle = "#fff"; x.shadowColor = rgb(A[2]); x.shadowBlur = 60; var z = 92; do { x.font = "400 " + z + "px AuraWide,system-ui"; z -= 4; } while (x.measureText(A[0]).width > W - 150 && z > 40); x.fillText(A[0], W / 2, H - 430);
        x.shadowBlur = 0; x.fillStyle = "#e3ebff"; x.font = "400 46px -apple-system,system-ui,sans-serif"; var words = A[1].split(" "), row = "", y = H - 335; words.forEach(function (w) { if (x.measureText(row + w).width > W - 230) { x.fillText(row.trim(), W / 2, y); y += 62; row = ""; } row += w + " "; }); x.fillText(row.trim(), W / 2, y); x.fillStyle = "#cfe0ff"; x.font = "400 30px AuraWide,system-ui"; x.fillText("A  U  R  A", W / 2, H - 130);
      }
      return c.toDataURL("image/jpeg", .97);
    }
    function photo(wall) {
      shot = pics[wall] || (pics[wall] = picture(wall)); wall ? sheet.dataset.wall = "1" : delete sheet.dataset.wall; sheet.textContent = ""; grab();
      var pic = el("div", "pic", sheet), i = el("img", "", pic); i.src = shot; i.alt = AURAS[now.k][0];
      if (wall) { var d = new Date(), k = el("div", "clock", pic); el("span", "", k).textContent = d.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" }); el("b", "", k).textContent = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }).replace(/\s?[AP]M/i, ""); }
      var two = el("div", "two", sheet); [["wall", T("Lock Screen", "\u00c9cran verrouill\u00e9"), wall], ["named", T("With its name", "Avec son nom"), !wall]].forEach(function (o_) { var b = el("button", "", two); b.dataset.do = o_[0]; b.textContent = o_[1]; b.setAttribute("aria-pressed", String(!!o_[2])); });
      var can = !!(window.Aura && window.Aura.share); if (can) { var go = el("button", "go", sheet); go.dataset.do = "share"; go.textContent = T("Save or share", "Enregistrer ou partager"); }
      noteLine = el("p", "c", sheet); note(!can);
    }

    // ---------------- touch ----------------
    function held() { var k = Object.keys(fingers); return k.length === 2 && k.every(function (i) { return fingers[i].y < root.clientHeight / 3; }); }
    function add(e, f) { var W = root.clientWidth, H = root.clientHeight; path.push({ x: (e.clientX - W / 2) / H, y: Math.max(S.H + .01, 1 - e.clientY / H), s: 1, k: f.k }); if (path.length > 24) path.shift(); }
    var sheetDrag = null;
    function input(e) {
      var in_ = function (q) { return e.target.closest && e.target.closest(q); };
      if (e.type === "click") { var b = in_("[data-do]"); if (b && root.contains(b)) acts[b.dataset.do](b); return; }
      if (e.type === "keydown" || e.type === "keyup") {
        if (e.type === "keydown" && e.key === "Escape") return shut();
        if (root.dataset.s !== "home" && root.dataset.s !== "hold" || e.key !== " " && e.key !== "Enter") return;
        e.preventDefault(); if (e.type === "keydown" && !holding && !e.repeat) begin(root.clientWidth / 2, root.clientHeight * .82); else if (e.type === "keyup") stop(); return;
      }
      if (e.type === "pointerdown") {
        if (in_(".sheet")) { sheetDrag = sheet.scrollTop <= 0 ? e.clientY : null; return; } if (in_("button,.veil")) return;
        var f = fingers[e.pointerId] = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, k: ++stroke, far: 0 }; clearTimeout(backTimer);
        if (o.back !== false && held()) { stop(); backTimer = setTimeout(function () { if (held()) { tick("light", .6); forget(); if (o.onBack) o.onBack(); } }, 2000); return; }
        if (root.dataset.s === "home" && Object.keys(fingers).length === 1) begin(e.clientX, e.clientY);
        else if (root.dataset.s === "aura") { burst(9, e.clientX, e.clientY, 90); sound.paint(e.clientX / root.clientWidth, want[5]); tick("soft", .45); }
      } else if (e.type === "pointermove") {
        f = fingers[e.pointerId]; if (!f) return; var dx = e.clientX - f.x, dy = e.clientY - f.y; f.far += Math.hypot(dx, dy);
        if (holding) { f.x = e.clientX; f.y = e.clientY; spot.x = f.x; spot.y = f.y; return; }
        if (root.dataset.s === "aura" && Math.hypot(dx, dy) > 13) { if (f.far > 22) { tip.classList.remove("on"); add(e, f); burst(3, e.clientX, e.clientY, 70); sound.paint(e.clientX / root.clientWidth, want[5]); if (S.t - lastTick > .11) { lastTick = S.t; tick("soft", .35); } S.vy = Math.max(-.22, Math.min(.22, S.vy - dx / root.clientWidth * .12)); } f.x = e.clientX; f.y = e.clientY; }
      } else if (e.type === "pointerup" || e.type === "pointercancel") {
        sound.wake();
        if (sheetDrag != null && e.clientY - sheetDrag > 70) shut(); sheetDrag = null; delete fingers[e.pointerId]; clearTimeout(backTimer); if (!Object.keys(fingers).length) stop();
      }
    }
    function begin(x, y) { spot.x = x; spot.y = y; holding = true; lastTick = 0; stage("hold"); sound.rise(196); tick("medium", .6); }
    function stop() { if (!holding) return; holding = false; sound.fall(); if (root.dataset.s === "hold") { stage("home"); askS.textContent = T("A little longer", "Encore un peu"); } }

    function close() { root.classList.remove("on"); clearTimeout(backTimer); timers.forEach(clearTimeout); sound.end(); if (window.Aura) call(function (A) { return A.proximity.stop(); }); setTimeout(function () { alive = false; root.remove(); var x = gl && gl.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); }, 1150); }
    if (now) { C = [AURAS[now.k][2].slice(), AURAS[now.k][3].slice(), AURAS[now.k][4].slice()]; want = AURAS[now.k]; seed = now.seed; wantG = 1; }
    var born = performance.now();
    function boot() { // the drawing gets ready behind the opening, which goes on for as long as that takes
      if (!alive) return; if (gl) setup(); S.t = best(seed)[2]; requestAnimationFrame(frame);
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        later(function () { stage("rise"); S.H = .47; S.g = .8; S.grow = 0; later(function () { now ? reveal(now) : home(); }, now ? 900 : 1100); }, Math.max(0, 2500 - (performance.now() - born)));
      }); });
    }
    requestAnimationFrame(function () { requestAnimationFrame(function () { later(boot, 90); }); });
    if (window.Aura) call(function (A) { return A.proximity.start(); }); // face down, the screen rests
    if (atOnce) { root.style.transition = "none"; root.classList.add("on"); requestAnimationFrame(function () { root.style.transition = ""; }); }
    else requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add("on"); }); });
    current = { input: input, close: close }; tell(true);
  }
  function hide() { if (!current) return; var c = current; current = null; c.close(); tell(false); }
  function forget() { put(STAY, null); put(KEY, null); hide(); }
  function stay(o) { var keep = {}; o = o || {}; ["aura", "sound", "back"].forEach(function (k) { if (o[k] !== undefined) keep[k] = o[k]; }); put(STAY, JSON.stringify(keep)); open(o); }

  // while it's up, nothing underneath feels a touch, a click or a key (this file loads first, so it hears them first)
  "pointerdown pointermove pointerup pointercancel touchstart touchmove touchend touchcancel mousedown mousemove mouseup click dblclick contextmenu wheel keydown keyup input beforeinput".split(" ").forEach(function (n) {
    window.addEventListener(n, function (e) {
      if (current) { e.stopImmediatePropagation(); current.input(e); return; }
      var b = n === "click" && e.target.closest && e.target.closest("[data-auraclip]"), f = b && window.AuraClipBase[b.dataset.auraclip];
      if (typeof f === "function") f();
    }, { capture: true, passive: false });
  });
  window.AuraClipBase = { stay: stay, show: function (o) { open(o); }, hide: hide, forget: forget, auras: NAMES, get active() { return !!current; }, get staying() { return get(STAY) != null; } };
  var kept = get(STAY); // it stays: it's there before the page is
  if (kept != null) { var k = {}; try { k = JSON.parse(kept) || {}; } catch (e) {} open(k, true); }
})();
