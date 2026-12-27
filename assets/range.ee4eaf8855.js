/* Долоон оргил: 6-12 дугаар анги бүр нэг уул. Гадны сангүй WebGL2.
   window.Range.start(canvas) -> { focus(i|null), light(i), scene(name), project(), onframe } эсвэл null.
   path(s) -> голын хэсгүүдийг гүйлгэхэд камер PATH-ийн дагуу явна; flame(canvas) -> хуудсан доторх тусдаа гал.
   Гэрэл зургийн бус, өнгөт цаасаар эвхсэн мэт талстай уул: нүүр бүр нэг өнгө, сар ба галаар гэрэлтэнэ. */
(function () {
  'use strict';

  var N = 7;
  var PATH = ['lesson1', 'lesson2', 'lesson3', 'flags', 'hearth', 'ridge'];   // нэг шөнийн зам: од, оройн салхи, гал, үүрийн өмнөх

  // --------------------------------------------------------------- тоо
  function rand(seed) { return function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }
  function hash(x, y) { var h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function noise(x, y) {
    var i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j);
    var a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y) { return noise(x, y) * .55 + noise(x * 2.1, y * 2.1) * .3 + noise(x * 4.3, y * 4.3) * .15; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  // Өргөн дэлгэцэд баруун тийш өгсөх нуруу, босоо дэлгэцэд цаашаа өгсөх шат.
  function peaksFor(tall) {
    var wide = [[-30, -12, 8.5, 12], [-25.5, -34, 14, 15], [-14, -18, 15.5, 15], [-3, -36, 21, 20], [13, -24, 23, 20], [29, -42, 31, 26], [50, -34, 38, 30]];
    var high = [[-6.5, 2, 5.4, 8], [7.5, -8, 9.6, 11], [-9.5, -20, 14.5, 14], [9.5, -33, 20.5, 17], [-11, -49, 28, 21], [13, -66, 37.5, 27], [-3, -92, 54, 38]];
    return (tall ? high : wide).map(function (p) { return { x: p[0], z: p[1], h: p[2], r: p[3] }; });
  }

  function terrain(peaks, tall) {
    var x0 = tall ? -58 : -100, x1 = tall ? 58 : 104, z0 = -150, z1 = 62, nx = tall ? 96 : 158, nz = 124;
    var next = rand(12), xs = [], ys = [], zs = [];
    function height(x, z) {
      var y = (fbm(x * .05 + 9, z * .05) - .35) * 5 + (z < -70 ? (fbm(x * .045, z * .03) * 26 - 7) * clamp((-70 - z) / 40, 0, 1) * (tall ? .55 : 1) : 0);
      var near = clamp((z - 6) / 26, 0, 1);
      y *= 1 - near * .72;
      for (var i = 0; i < peaks.length; i++) {
        var p = peaks[i], dx = x - p.x, dz = z - p.z, d = Math.sqrt(dx * dx + dz * dz) / p.r;
        if (d > 1.7) continue;
        var a = Math.atan2(dz, dx);
        var ribs = 1 + .17 * Math.sin(a * 3 + i * 1.9) + .15 * Math.sin(a * 5 + i * 4.1);
        var base = Math.max(0, 1 - d * .82 * ribs);
        var rough = (fbm(x * .16 + i * 7, z * .16) - .5) * p.h * .17 * smooth(clamp(d * 2.2, 0, 1));
        var v = p.h * Math.pow(base, 1.42) + rough * Math.min(1, base * 3);
        y = Math.max(y, v, (y + v) * .5 + 1.1 * Math.max(0, 1 - Math.abs(y - v) / 4));
      }
      return y;
    }
    for (var j = 0; j <= nz; j++) for (var i = 0; i <= nx; i++) {
      var u = i / nx, v = j / nz, gz = z1 + (z0 - z1) * Math.pow(v, 1.12);
      var stepx = (x1 - x0) / nx, stepz = (z1 - z0) / nz;
      var x = x0 + (x1 - x0) * u + (next() - .5) * stepx * .6, z = gz + (next() - .5) * stepz * .6;
      xs.push(x); zs.push(z); ys.push(height(x, z));
    }
    peaks.forEach(function (p) {   // оройг торын хамгийн ойр цэгт яг тааруулна
      var best = 0, bd = 1e9;
      for (var k = 0; k < xs.length; k++) { var d = Math.pow(xs[k] - p.x, 2) + Math.pow(zs[k] - p.z, 2); if (d < bd) { bd = d; best = k; } }
      xs[best] = p.x; zs[best] = p.z; ys[best] = p.h;
    });
    var out = [];
    function face(ax, ay, az, bx, by, bz, cx, cy, cz, kind) {
      var ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
      var nxx = uy * vz - uz * vy, nyy = uz * vx - ux * vz, nzz = ux * vy - uy * vx, l = Math.hypot(nxx, nyy, nzz) || 1;
      if (nyy < 0 && kind >= 0) l = -l;
      nxx /= l; nyy /= l; nzz /= l;
      var r = kind < 0 ? kind : next();
      out.push(ax, ay, az, nxx, nyy, nzz, r, bx, by, bz, nxx, nyy, nzz, r, cx, cy, cz, nxx, nyy, nzz, r);
    }
    for (j = 0; j < nz; j++) for (i = 0; i < nx; i++) {
      var a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
      var q = (i + j) % 2 ? [a, b, c, b, d, c] : [a, b, d, a, d, c];
      for (var t = 0; t < 6; t += 3) face(xs[q[t]], ys[q[t]], zs[q[t]], xs[q[t + 1]], ys[q[t + 1]], zs[q[t + 1]], xs[q[t + 2]], ys[q[t + 2]], zs[q[t + 2]], 0);
    }
    peaks.forEach(function (p, k) {   // оройд овоолсон түлээ
      var s = .5 + p.h * .008;
      for (var m = 0; m < 7; m++) {
        var g = m / 7 * 6.283 + k, bx = Math.cos(g) * .62 * s, bz = Math.sin(g) * .62 * s, w = .085 * s;
        face(p.x + bx - w * Math.sin(g), p.h - .25, p.z + bz + w * Math.cos(g), p.x + bx + w * Math.sin(g), p.h - .25, p.z + bz - w * Math.cos(g),
          p.x - bx * .18, p.h + 1.15 * s, p.z - bz * .18, -1);
      }
    });
    return new Float32Array(out);
  }

  // ------------------------------------------------------------- шэйдер
  var COMMON = '#version 300 es\nprecision highp float;\n' +
    'uniform float uT; uniform float uTime; uniform vec3 uEye;\n' +
    'float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\n' +
    'float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}\n' +
    'float fb(vec2 p){return ns(p)*.5+ns(p*2.03+7.)*.27+ns(p*4.1+3.)*.15+ns(p*8.3)*.08;}\n' +
    // тэнгэрийн хаяа, манан хоёр нэг өнгөтэй: уул хаяатайгаа уусна
    'vec3 pal(vec3 night,vec3 blue,vec3 dawn){return uT<.55?mix(night,blue,smoothstep(0.,.55,uT)):mix(blue,dawn,smoothstep(.55,1.,uT));}\n' +
    'vec3 hazeC(){return pal(vec3(.245,.315,.72),vec3(.50,.45,.80),vec3(.98,.64,.50));}\n' +
    'vec3 topC(){return pal(vec3(.040,.055,.235),vec3(.115,.13,.44),vec3(.33,.40,.80));}\n' +
    'vec3 midC(){return pal(vec3(.105,.145,.475),vec3(.29,.27,.66),vec3(.83,.55,.66));}\n';

  var SKY_V = '#version 300 es\nin vec2 p;out vec2 q;void main(){q=p;gl_Position=vec4(p,.99999,1.);}';
  var SKY_F = COMMON + 'in vec2 q;out vec4 o;uniform mat4 uInv;uniform vec3 uMoon;uniform vec3 uSun;uniform float uPx;uniform float uDim;\n' +
    'void main(){vec4 f=uInv*vec4(q,1.,1.);vec3 d=normalize(f.xyz/f.w-uEye);float y=d.y;\n' +
    'vec3 c=mix(hazeC(),midC(),smoothstep(-.02,.20,y));c=mix(c,topC(),smoothstep(.12,.62,y));\n' +
    // Сүүн зам ба од
    'float a=atan(d.x,-d.z);vec2 sp=vec2(a*1.6,y*2.3);float band=exp(-pow((sp.y-.62-sp.x*.55)*2.1,2.));\n' +
    'float milk=band*smoothstep(.32,.85,fb(sp*3.2+4.));float night=1.-smoothstep(.25,.8,uT);\n' +
    'c+=vec3(.30,.34,.72)*milk*.42*night;\n' +
    'for(int k=0;k<2;k++){float s=k==0?46.:92.;vec2 g=vec2(a*s*.62,y*s);vec2 id=floor(g);float r=h21(id+float(k)*17.);\n' +
    'if(r>(k==0?.90:.93)-band*.07){vec2 c0=vec2(h21(id+3.1),h21(id+8.7))*.6+.2;float dd=length(fract(g)-c0)/s;float rad=(k==0?.00135:.0009)*(.55+h21(id+1.7));\n' +
    'float tw=.72+.28*sin(uTime*(.6+r*2.)+r*80.);c+=mix(vec3(.75,.84,1.),vec3(1.,.9,.72),h21(id+5.5))*smoothstep(rad+uPx,rad*.3,dd)*tw*night*(1.-.78*uDim)*smoothstep(.0,.16,y);}}\n' +
    // сар
    'float m=distance(d,uMoon);float disc=smoothstep(.062,.0595,m);float sh=fb((d.xy-uMoon.xy)*26.+3.);\n' +
    'float mv=1.-smoothstep(.22,.48,uT);c+=vec3(.42,.52,1.)*exp(-m*5.2)*.42*mv;c=mix(c,mix(mix(vec3(.88,.905,.97),vec3(1.,.985,.94),smoothstep(.30,.60,sh)),vec3(.50,.56,.98),.62*uDim),disc*mv);\n' +
    // нар
    'float s=distance(d,uSun);float sv=smoothstep(.45,1.,uT);c=mix(c,vec3(1.,.72,.42),exp(-s*2.4)*.62*sv);c=mix(c,vec3(1.,.90,.66),exp(-s*8.)*.8*sv);c=mix(c,vec3(1.,.985,.90),smoothstep(.074,.070,s)*sv);\n' +
    // бийрээр татсан мэт нимгэн үүл
    'float cl=smoothstep(.54,.86,fb(vec2(a*2.2+uTime*.004,y*17.)))*smoothstep(.03,.12,y)*smoothstep(.46,.18,y);\n' +
    'c=mix(c,pal(vec3(.34,.41,.86),vec3(.66,.52,.84),vec3(1.,.84,.74)),cl*.42);\n' +
    'c*=mix(vec3(1.),vec3(.70,.72,.84),uDim);c+=(h21(gl_FragCoord.xy)-.5)*.012;o=vec4(c,1.);}';

  var LAND_V = '#version 300 es\nprecision highp float;in vec3 p;in vec3 n;in float r;uniform mat4 uVP;uniform vec3 uEye;out vec3 w;flat out vec3 wf;flat out vec3 nn;flat out float rr;out float dp;\n' +
    'void main(){w=p;wf=p;nn=n;rr=r;dp=distance(p,uEye);gl_Position=uVP*vec4(p,1.);}';
  var LAND_F = COMMON + 'in vec3 w;flat in vec3 wf;flat in vec3 nn;flat in float rr;in float dp;out vec4 o;uniform vec3 uKey;uniform vec4 uP[7];uniform float uFire[7];uniform float uFog;uniform float uDim;\n' +
    'void main(){vec3 n=normalize(nn);\n' +
    'if(rr<-.5){vec3 wd=pal(vec3(.055,.045,.12),vec3(.10,.07,.14),vec3(.22,.12,.13));float g=0.;for(int i=0;i<7;i++){g+=uFire[i]*exp(-distance(w,uP[i].xyz)*1.1);}o=vec4(wd+vec3(1.,.38,.08)*g*.7,1.);return;}\n' +
    'float k=dot(n,uKey)+(rr-.5)*.07;float lit=smoothstep(.02,.12,k)*.38+smoothstep(.26,.36,k)*.30+smoothstep(.50,.60,k)*.32;\n' +
    'float h=0.;for(int i=0;i<7;i++){float q=1.-distance(wf.xz,uP[i].xz)/uP[i].w;h=max(h,q>0.?wf.y/uP[i].y:0.);}\n' +
    'float snow=smoothstep(.46,.60,h+(rr-.5)*.13+(n.y-.62)*.42);\n' +
    'vec3 rs=pal(vec3(.060,.080,.30),vec3(.140,.115,.37),vec3(.36,.20,.40)),rl=pal(vec3(.150,.205,.56),vec3(.35,.28,.64),vec3(.87,.44,.35));\n' +
    'vec3 ss=pal(vec3(.165,.225,.62),vec3(.32,.29,.70),vec3(.56,.42,.74)),sl=pal(vec3(.76,.84,1.),vec3(.88,.80,1.),vec3(1.,.83,.66));\n' +
    'vec3 c=mix(mix(rs,rl,lit),mix(ss,sl,lit),snow);c*=.94+rr*.12;c+=(fb(w.xz*1.7+w.y*2.1)-.5)*.055;\n' +
    'for(int i=0;i<7;i++){if(uFire[i]>.001){vec3 L=uP[i].xyz+vec3(0.,1.6,.6)-w;float d2=dot(L,L);float s=.4+uP[i].y*.045;\n' +
    'c=mix(c,c*vec3(1.25,.72,.40)+vec3(.62,.23,.02),uFire[i]*(1.-uT*.75)*(.45+.55*max(0.,dot(n,normalize(L))))*clamp(4.2*s/(d2*.11+3.*s),0.,1.));}}\n' +
    'float fog=1.-exp(-max(0.,dp-uFog*.45)/uFog*.62);float mist=smoothstep(11.,-2.,w.y+(fb(w.xz*.09+uTime*.012)-.5)*9.)*smoothstep(uFog*.18,uFog*.95,dp);\n' +
    'c=mix(c,hazeC(),clamp(fog*.72+mist*.78,0.,.96));o=vec4(c*mix(vec3(1.),vec3(.36,.38,.58),uDim),1.);}';

  var FIRE_V = '#version 300 es\nprecision highp float;in vec2 p;uniform mat4 uVP;uniform vec3 uAt;uniform vec3 uRight;uniform float uSize;out vec2 q;\n' +
    'void main(){q=p;vec3 w=uAt+uRight*p.x*uSize+vec3(0.,1.,0.)*(p.y+.62)*uSize;gl_Position=uVP*vec4(w,1.);}';
  var FIRE_F = COMMON + 'in vec2 q;out vec4 o;uniform float uOn;uniform float uSeed;\n' +
    'void main(){float t=uTime*1.5+uSeed*9.;vec2 g=q*2.6;float y=(q.y+.62)*1.55;\n' +
    'float sway=(ns(vec2(y*2.2-t*1.3,uSeed*5.))-.5)*.34*y;float nse=fb(vec2(g.x*1.7+uSeed*11.,y*2.6-t*2.1));\n' +
    'float wid=mix(.20,.014,smoothstep(0.,.86,y))*(.72+nse*.85);float e=abs(q.x*1.12+sway)-wid;float body=smoothstep(.03,-.05,e)*smoothstep(-.01,.05,y)*smoothstep(.98,.30,y-nse*.34);\n' +
    'float core=smoothstep(.0,-.10,e+.02)*smoothstep(.62,.05,y);float halo=exp(-length(q-vec2(0.,-.36))*3.1)*smoothstep(1.,.55,length(q));\n' +
    'vec3 c=mix(vec3(1.,.36,.06),vec3(1.,.66,.16),smoothstep(.02,-.07,e+y*.05));c=mix(c,vec3(1.,.94,.66),core);c=c*body+vec3(1.,.40,.10)*halo*.55*(1.-body);float al=body;\n' +
    'for(int i=0;i<6;i++){float s=float(i)*1.37+uSeed*3.;float l=fract(t*.19+s*.31);vec2 sp=vec2(sin(s*7.+l*5.)*.18*(.3+l),-.5+l*1.3);c+=vec3(1.,.6,.2)*smoothstep(.013,.0,length(q-sp))*(1.-l)*1.4;}\n' +
    'o=vec4(c*uOn,al*uOn);}';

  // ------------------------------------------------------------- матриц
  function mul(a, b) {
    var o = new Float32Array(16);
    for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  }
  function norm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function invert(m) {
    var a = [], i, j, k;
    for (i = 0; i < 4; i++) { a[i] = []; for (j = 0; j < 4; j++) { a[i][j] = m[j * 4 + i]; a[i][j + 4] = i === j ? 1 : 0; } }
    for (i = 0; i < 4; i++) {
      var p = i; for (j = i + 1; j < 4; j++) if (Math.abs(a[j][i]) > Math.abs(a[p][i])) p = j;
      var t = a[i]; a[i] = a[p]; a[p] = t; var d = a[i][i];
      for (k = 0; k < 8; k++) a[i][k] /= d;
      for (j = 0; j < 4; j++) if (j !== i) { var f = a[j][i]; for (k = 0; k < 8; k++) a[j][k] -= f * a[i][k]; }
    }
    var o = new Float32Array(16); for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) o[j * 4 + i] = a[i][j + 4]; return o;
  }

  function start(canvas, options) {
    var gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'low-power', preserveDrawingBuffer: !!(options && options.keep) });
    if (!gl) return null;
    var still = !!(options && options.still);

    function program(vs, fs) {
      var p = gl.createProgram();
      [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (s) {
        var sh = gl.createShader(s[0]); gl.shaderSource(sh, s[1]); gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
        gl.attachShader(p, sh);
      });
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (var i = 0; i < n; i++) { var name = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[name] = gl.getUniformLocation(p, name); }
      return { p: p, u: u };
    }
    function buffer(data, attrs, prog, stride) {
      var vao = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      attrs.forEach(function (a) { var l = gl.getAttribLocation(prog.p, a[0]); if (l < 0) return; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, a[1], gl.FLOAT, false, stride * 4, a[2] * 4); });
      return { vao: vao, b: b, n: data.length / stride };
    }

    var sky, land, fire;
    try { sky = program(SKY_V, SKY_F); land = program(LAND_V, LAND_F); fire = program(FIRE_V, FIRE_F); } catch (e) { return null; }
    var quad = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
    var skyB = buffer(quad, [['p', 2, 0]], sky, 2), fireB = buffer(quad, [['p', 2, 0]], fire, 2), landB = null;
    var tall = null, peaks = [], W = 1, H = 1, scale = 1;
    var fires = [], want = [], i;
    for (i = 0; i < N; i++) { fires.push(0); want.push(0); }

    var WAY = {
      lesson1: { e: [-30, 7, 44], l: [-26, 13, -30], f: 44, s: [0, -.62], t: .04 },
      lesson2: { e: [-8, 13, 34], l: [-2, 19, -36], f: 44, s: [0, -.62], t: .12 },
      lesson3: { e: [14, 20, 22], l: [22, 27, -42], f: 44, s: [0, -.62], t: .22 },
      flags: { e: [24, 33, 4], l: [44, 36, -40], f: 46, s: [0, -.66], t: .28 },
      hearth: { e: [-22, 6, 30], l: [6, 15, -30], f: 46, s: [0, -.40], t: .35 },
      ridge: { e: [-10, 16, 26], l: [30, 25, -40], f: 42, s: [0, -.55], t: .50 }
    }, WAY_TALL = {
      lesson1: { e: [-4, 7, 46], l: [-6, 15, -20], f: 50, s: [0, -.70], t: .04 },
      lesson2: { e: [4, 13, 30], l: [6, 22, -33], f: 50, s: [0, -.70], t: .12 },
      lesson3: { e: [-4, 22, 12], l: [-8, 30, -49], f: 50, s: [0, -.70], t: .22 },
      flags: { e: [4, 32, -6], l: [10, 40, -66], f: 50, s: [0, -.72], t: .28 },
      hearth: { e: [0, 8, 44], l: [2, 18, -33], f: 50, s: [0, -.55], t: .35 },
      ridge: { e: [2, 20, 24], l: [-3, 34, -60], f: 48, s: [0, -.62], t: .50 }
    };
    // Камерын байрлалууд: e нүд, l харах цэг, f өнцөг, s линзний шилжилт, t цаг (0 шөнө, 1 үүр)
    function shot(name) {
      if (name.charAt(0) === 'g') {
        var p = peaks[+name.slice(1)], far = (tall ? 15 : 17) + p.h * .52, side = tall ? 0 : (p.x > 20 ? -.30 : .22);
        return { e: [p.x + far * side, p.h * .93 + 1.6, p.z + far], l: [p.x, p.h - (tall ? 1.2 : 2.2), p.z], f: tall ? 44 : 36, s: tall ? [0, .44] : [-.44, .10], t: .02 + (+name.slice(1)) * .035 };
      }
      if (name === 'camp') return tall
        ? { e: [2, 3.6, 34], l: [1, 11, -20], f: 52, s: [0, -.16], t: .50 }
        : { e: [-14, 3.4, 33], l: [2, 9.5, -20], f: 40, s: [0, -.20], t: .50 };
      if (name === 'summit') {
        var q = peaks[N - 1];
        return tall ? { e: [q.x + 6, q.h * .80, q.z + 62], l: [q.x, q.h * .74, q.z], f: 46, s: [0, -.72], t: 1 }
          : { e: [q.x - 34, q.h * .74, q.z + 58], l: [q.x - 4, q.h * .76, q.z], f: 38, s: [.34, -.12], t: 1 };
      }
      var way = (tall ? WAY_TALL : WAY)[name];
      if (way) return way;
      return tall ? { e: [0, 9, 56], l: [0, 17, -40], f: 48, s: [0, -.34], t: 0 } : { e: [-3, 8.5, 47], l: [3, 15.5, -28], f: 41, s: [0, -.13], t: 0 };
    }
    var cur = null, goal = 'range', from = null, k = 1, dur = 1, sway = [0, 0], swayTo = [0, 0], lift = 0, bonus = 0, bonusTo = 0;
    var way = 0, wayTo = 0, dim = 0;   // dim: бичвэр дээр нь уншигдахаар уулсыг бараан болгоно
    var VP = null, EYE = [0, 0, 0], RIGHT = [1, 0, 0], api;

    function copy(s) { return { e: s.e.slice(), l: s.l.slice(), f: s.f, s: s.s.slice(), t: s.t }; }
    function lerp(a, b, u) {
      function v(x, y) { return x.map(function (n, m) { return mix(n, y[m], u); }); }
      return { e: v(a.e, b.e), l: v(a.l, b.l), f: mix(a.f, b.f, u), s: v(a.s, b.s), t: mix(a.t, b.t, u) };
    }
    function along(s) {   // замын s цэг: хоёр хөрш байрлалын хооронд зөөлөн шилжинэ
      var a = clamp(Math.floor(s), 0, PATH.length - 2);
      return lerp(shot(PATH[a]), shot(PATH[a + 1]), smooth(clamp(s - a, 0, 1)));
    }
    function go(name, seconds) {
      if (name === goal && cur) return;
      goal = name; from = cur ? copy(cur) : null; k = from && seconds ? 0 : 1; dur = seconds || 1; api.dirty = true;
    }

    function resize() {
      var w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
      var ratio = Math.min(window.devicePixelRatio || 1, options && options.ratio || 1.75) * scale;
      W = Math.round(w * ratio); H = Math.round(h * ratio);
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      var now = w / h < .95;
      if (now !== tall) {
        tall = now; peaks = peaksFor(tall);
        if (landB) { gl.deleteBuffer(landB.b); gl.deleteVertexArray(landB.vao); }
        landB = buffer(terrain(peaks, tall), [['p', 3, 0], ['n', 3, 3], ['r', 1, 6]], land, 7);
        k = 1; from = null;
      }
      api.dirty = true;
      if (VP) draw(clock);   // хэмжээ солигдоход canvas хоосордог: тэр дор нь дахин зурна, эс бөгөөс хар анивчина
    }

    function draw(time) {
      var target = goal === 'path' ? along(way) : shot(goal), u = smooth(clamp(k, 0, 1));
      cur = from && k < 1 ? lerp(from, target, u) : copy(target);
      if (from && k < 1) cur.e[1] += Math.sin(u * Math.PI) * Math.min(7, Math.hypot(from.e[0] - target.e[0], from.e[2] - target.e[2]) * .10);
      var t = clamp(cur.t + bonus * (goal === 'path' ? .2 : 1) * (1 - cur.t), 0, 1), idle = still ? 0 : time;
      var e = [cur.e[0] + sway[0] * 1.5 + Math.sin(idle * .11) * .5, cur.e[1] + sway[1] * .7 + Math.sin(idle * .17) * .16 + lift * 9, cur.e[2]];
      var l = [cur.l[0], cur.l[1] + lift * 3, cur.l[2]];
      var fz = norm([e[0] - l[0], e[1] - l[1], e[2] - l[2]]), rx = norm(cross([0, 1, 0], fz)), up = cross(fz, rx);
      var view = new Float32Array([rx[0], up[0], fz[0], 0, rx[1], up[1], fz[1], 0, rx[2], up[2], fz[2], 0,
        -(rx[0] * e[0] + rx[1] * e[1] + rx[2] * e[2]), -(up[0] * e[0] + up[1] * e[1] + up[2] * e[2]), -(fz[0] * e[0] + fz[1] * e[1] + fz[2] * e[2]), 1]);
      var asp = W / H, n = .5, far = 420, f = 1 / Math.tan(cur.f * Math.PI / 360) * (tall ? 1 : Math.min(1, asp / 1.6));   // дөрвөлжин дэлгэцэд ч долуул багтана
      var proj = new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, -cur.s[0], -cur.s[1], (far + n) / (n - far), -1, 0, 0, 2 * far * n / (n - far), 0]);
      VP = mul(proj, view); EYE = e; RIGHT = rx;
      var last = peaks[N - 1];
      var sun = norm([last.x + (tall ? 20 : 19) - e[0], mix(-6, tall ? 40 : 27, smooth(clamp((t - .45) / .55, 0, 1))) - e[1] * .55, -170 - e[2]]);
      var moon = norm([tall ? .17 : .27, tall ? .25 : .345, -.95]);
      if (goal === 'path') moon = norm([tall ? .26 : .50, (tall ? .10 : .17) - way * .035, -.95]);
      var key = t < .62 ? norm([-.80, .50, .30]) : norm([-.78, .46, .30]);

      gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
      gl.useProgram(sky.p); common(sky, t, time, e); gl.uniformMatrix4fv(sky.u.uInv, false, invert(VP)); gl.uniform3fv(sky.u.uMoon, moon); gl.uniform3fv(sky.u.uSun, sun); gl.uniform1f(sky.u.uPx, 1.2 / H); gl.uniform1f(sky.u.uDim, dim);
      gl.bindVertexArray(skyB.vao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(land.p); common(land, t, time, e); gl.uniformMatrix4fv(land.u.uVP, false, VP); gl.uniform3fv(land.u.uKey, key); gl.uniform1f(land.u.uFog, tall ? 78 : 84); gl.uniform1f(land.u.uDim, dim);
      var ps = []; peaks.forEach(function (p) { ps.push(p.x, p.h, p.z, p.r * 1.7); }); gl.uniform4fv(land.u.uP, ps);
      gl.uniform1fv(land.u.uFire, fires.map(function (v, m) { return v * (.9 + .1 * Math.sin(time * 9 + m * 5) * Math.sin(time * 5.3 + m)); }));
      gl.bindVertexArray(landB.vao); gl.drawArrays(gl.TRIANGLES, 0, landB.n);

      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      gl.useProgram(fire.p); common(fire, t, time, e); gl.uniformMatrix4fv(fire.u.uVP, false, VP); gl.uniform3fv(fire.u.uRight, rx); gl.bindVertexArray(fireB.vao);
      peaks.forEach(function (p, m) {
        if (fires[m] < .01) return;
        var d = Math.hypot(p.x - e[0], p.h - e[1], p.z - e[2]);
        gl.uniform3f(fire.u.uAt, p.x, p.h + .1, p.z); gl.uniform1f(fire.u.uSize, Math.max(2.9 + p.h * .04, d * .075) * (.4 + .6 * fires[m])); gl.uniform1f(fire.u.uOn, fires[m]); gl.uniform1f(fire.u.uSeed, m * .37 + .1);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      });
      gl.depthMask(true); gl.bindVertexArray(null);
      if (api.onframe) api.onframe();
    }
    function common(p, t, time, e) { gl.uniform1f(p.u.uT, t); gl.uniform1f(p.u.uTime, time); gl.uniform3fv(p.u.uEye, e); }

    // ----------------------------------------------------------- давталт
    var running = false, id = 0, before = 0, clock = 0, slow = 0, count = 0, spent = 0;
    function tick(now) {
      if (!running) return;
      id = requestAnimationFrame(tick);
      var dt = Math.min(.1, (now - before) / 1000 || .016);
      var moving = k < 1 || (goal === 'path' && Math.abs(way - wayTo) > .002) || Math.abs(dim - (goal === 'path' ? 1 : 0)) > .01 || Math.abs(bonus - bonusTo) > .002 || fires.some(function (v, m) { return Math.abs(v - want[m]) > .01; }) ||
        Math.abs(sway[0] - swayTo[0]) + Math.abs(sway[1] - swayTo[1]) > .004;
      if (still && !moving && !api.dirty) { before = now; return; }
      if (!moving && !api.dirty && now - before < 30) return;   // тайван үед 30 кадр хангалттай
      before = now; clock += dt; api.dirty = false; step(dt); draw(clock);
      spent += dt; count++;                                     // удаан төхөөрөмжид нягтралыг багасгана
      if (count === 40) {
        if (spent / count > .042 && scale > .45) { scale *= .75; resize(); } else if (spent / count > .075) { slow++; if (slow > 2) still = true; }
        count = 0; spent = 0;
      }
    }
    function step(dt) {
      if (k < 1) k = Math.min(1, k + dt / dur);
      var a = 1 - Math.exp(-dt * 2.4);
      sway[0] += (swayTo[0] - sway[0]) * a; sway[1] += (swayTo[1] - sway[1]) * a; bonus += (bonusTo - bonus) * (1 - Math.exp(-dt * .9));
      dim += ((goal === 'path' ? 1 : 0) - dim) * (still ? 1 : 1 - Math.exp(-dt * 1.6));
      way += (wayTo - way) * (still ? 1 : 1 - Math.exp(-dt * 5));
      for (var m = 0; m < N; m++) fires[m] += (want[m] - fires[m]) * (1 - Math.exp(-dt * 2.2));
    }

    api = {
      dirty: true, onframe: null, lost: false,
      go: go,
      path: function (s, jump) { if (jump) { way = s; dim = 1; } if (Math.abs(s - wayTo) > .001 || jump) { wayTo = s; api.dirty = true; } },
      light: function (m, on) { want[m] = on === false ? 0 : 1; bonusTo = want.reduce(function (s, v) { return s + v; }, 0) / N * .62; api.dirty = true; },
      lit: function () { return want.slice(); },
      sway: function (x, y) { swayTo = [x, y]; },
      lift: function (v) { if (Math.abs(v - lift) > .001) { lift = v; api.dirty = true; } },
      peak: function (m) {   // оройн дэлгэц дээрх байр (0..1), хойно нь бол null
        var p = peaks[m], x = p.x, y = p.h + 1.2, z = p.z, w = VP[3] * x + VP[7] * y + VP[11] * z + VP[15];
        if (w < .5) return null;
        return { x: ((VP[0] * x + VP[4] * y + VP[8] * z + VP[12]) / w + 1) / 2, y: (1 - (VP[1] * x + VP[5] * y + VP[9] * z + VP[13]) / w) / 2, d: w };
      },
      play: function () { if (!running && !api.lost) { running = true; before = performance.now(); id = requestAnimationFrame(tick); } },
      pause: function () { running = false; cancelAnimationFrame(id); },
      resize: resize,
      frame: function (time) { k = 1; dim = goal === 'path' ? 1 : 0; bonus = bonusTo; fires = want.slice(); draw(time || 0); },   // нэг зураг: нөөц зураг бэлдэхэд
      scale: function () { return scale; }
    };
    canvas.addEventListener('webglcontextlost', function (ev) { ev.preventDefault(); api.lost = true; api.pause(); canvas.classList.remove('on'); });
    resize();
    if (!landB) return null;
    return api;
  }

  // Оргилын галтай ижил гал, тунгалаг canvas дотор. Харагдахгүй үед зогсоно.
  function flame(canvas, still) {
    var gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, powerPreference: 'low-power' });
    if (!gl) return null;
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, '#version 300 es\nin vec2 p;out vec2 q;void main(){q=p;gl_Position=vec4(p,0.,1.);}'], [gl.FRAGMENT_SHADER, FIRE_F]].forEach(function (s) {
      var sh = gl.createShader(s[0]); gl.shaderSource(sh, s[1]); gl.compileShader(sh); gl.attachShader(p, sh);
    });
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var l = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    var time = gl.getUniformLocation(p, 'uTime'), id = 0;
    gl.uniform1f(gl.getUniformLocation(p, 'uOn'), 1); gl.uniform1f(gl.getUniformLocation(p, 'uSeed'), .46);
    function draw(now) {
      var w = Math.round(canvas.clientWidth * Math.min(2, window.devicePixelRatio || 1)); if (canvas.width !== w) { canvas.width = w; canvas.height = w; }
      gl.viewport(0, 0, w, w); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform1f(time, now / 1000); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    function tick(now) { id = requestAnimationFrame(tick); draw(now); }
    new IntersectionObserver(function (e) {
      cancelAnimationFrame(id); id = 0;
      if (e[e.length - 1].isIntersecting) { if (still) draw(1400); else id = requestAnimationFrame(tick); }
    }).observe(canvas);
    return true;
  }

  window.Range = { start: start, flame: flame };
})();
