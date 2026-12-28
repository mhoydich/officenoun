/* Small editions for the print room. All geometry is drawn here.
   Station seals, trade marks, chess and natural history come from four
   different looks at print. See docs/stamps.md for the reference shelves. */
(function (root) {
  "use strict";
  const pi = Math.PI;
  const path = (x, d) => x.fill(new Path2D(d), "evenodd");
  function dot(x, a, b, r) {
    x.beginPath();
    x.arc(a, b, r, 0, 2 * pi);
    x.fill();
  }
  function orbit(x, n, fn) {
    x.save();
    x.translate(200, 200);
    for (let i = 0; i < n; i++) {
      fn(i);
      x.rotate(2 * pi / n);
    }
    x.restore();
  }
  function rule(x, d, weight = 9) {
    x.lineWidth = weight;
    x.stroke(new Path2D(d));
  }
  // Twelve imaginary firms. The punch in the white space is half the mark.
  const firms = {
    "Fold & Co": x => {
      path(x, "M28 300V114L188 33V214ZM211 368V182L372 100V286ZM211 33L348 92L211 157ZM188 245V368L52 309Z");
    },
    "Night watch": (x, cut) => {
      path(x, "M12 200Q200 -61 388 200Q200 459 12 200Z");
      cut(() => dot(x, 200, 200, 100));
      dot(x, 200, 200, 78);
      cut(() => {
        dot(x, 173, 163, 56);
        path(x,"M324 164L332 192L356 200L332 208L324 236L316 208L293 200L316 192Z");
      });
      dot(x, 163, 158, 20);
    },
    "Four leaves": (x, cut) => {
      orbit(x, 4, () => path(x, "M8 -7V-175Q111 -175 111 -93Q111 -49 8 -7Z"));
      cut(() => orbit(x, 4, () => rule(x, "M8 -10Q25 -82 68 -117", 9)));
    },
    "Continuous paper": x => {
      for (let i=0; i<4; i++) {
        x.save(); x.translate(0, i * 40);
        path(x,"M23 128Q106 27 200 93T377 55V86Q294 192 200 125T23 159Z");
        x.restore();
      }
    },
    "Rookery": (x, cut) => {
      path(x,"M38 94L130 29L177 122L212 122L273 28L369 97V210Q355 310 200 374Q38 323 38 188Z");
      cut(() => {
        for (const a of [124,276]) dot(x, a, 179, 68);
        path(x,"M171 232H229L200 296Z");
        for (const a of [105,141,259,295]) rule(x,"M"+a+" 265v52",9);
      });
      dot(x, 143,185,36); dot(x,257,185,36);
    },
    "West window": (x, cut) => {
      path(x, "M26 363V194A174 174 0 0 1 374 194V363Z");
      cut(() => {
        dot(x,200,193,110);
        for (let i=0; i<4; i++) rule(x,"M20 "+(216+i*39)+"H380",13);
      });
      x.fillRect(192,44,16,302); x.fillRect(37,185,326,17);
      path(x,"M76 342L137 194H152L121 342ZM324 342L263 194H248L279 342Z");
    },
    "Type foundry": x => {
      path(x,"M30 118L244 25L374 87L158 184ZM30 141L147 201V366L30 301ZM169 203L374 110V272L169 366Z M203 223V321L341 258V160Z");
      path(x,"M226 226L322 182V208L287 224V273L261 285V236L226 252Z");
    },
    "Six needles": (x,cut) => {
      orbit(x,6,()=>path(x,"M-19 -31L-13 -188L35 -108L18 -31Z"));
      cut(()=>orbit(x,6,()=>rule(x,"M0 -52L4 -103",10)));
      dot(x,200,200,15);
    },
    "Ferry works": (x, cut) => {
      path(x,"M22 208H370L298 290H93ZM81 190V98H251L318 190ZM112 87V40H160V87Z");
      cut(()=>{for(let a=105;a<272;a+=45) dot(x,a,150,16)});
      rule(x,"M22 323q40 -42 86 0t90 0t90 0t90 0",24);
    },
    "Roller & Son": (x,cut) => {
      path(x,"M23 298L105 138Q146 63 211 63H374L292 229Q257 298 190 298Z");
      cut(()=>dot(x,199,180,93));
      dot(x,199,180,66); cut(()=>dot(x,199,180,27));
      x.fillRect(24,322,350,16);
    },
    "Northbound": x => {
      path(x,"M25 268L200 20L375 268L243 203L200 380L157 203ZM200 94L124 190L200 155L276 190Z");
    },
    "Double take": (x,cut) => {
      orbit(x,2,()=>path(x,"M-174 0V-166H-98L-9 -65V-166H147L15 -21L-98 -21L-98 -62L-150 0Z"));
      cut(()=>dot(x,200,200,43));
      dot(x,200,200,22);
    }
  };

  // The Chess Club issue. Six cut silhouettes sit on a strip of board.
  // Carve broad white details so the pieces survive even a dry ink pad.
  const pieces = {
    Pawn: ["M130 132A70 70 0 1 1 270 132A70 70 0 1 1 130 132M155 195H245L267 217H132ZM159 228H241Q239 263 283 283H117Q161 263 159 228Z",
      "M151 133Q153 96 189 85"],
    Knight: ["M90 277Q96 228 176 186L138 206L91 193L78 161L138 101L138 48L188 73Q298 76 305 277Z",
      "M125 183L180 152L209 120M199 95Q273 116 270 266M168 118l-12 9M229 199l-57 65"],
    Bishop: ["M200 64Q322 168 237 218H163Q78 169 200 64ZM142 230H258L231 247L281 279H119L169 247ZM185 43A15 15 0 1 0 215 43A15 15 0 1 0 185 43",
      "M250 103L184 174"],
    Rook: ["M104 64H152V97H177V64H223V97H248V64H296V140L261 168L278 268L297 282H103L122 268L139 168L104 140Z",
      "M105 145H295M129 176H271M144 232H259M200 177V235M170 232V267M231 232V267"],
    Queen: ["M91 107L155 154L142 84L181 138L200 65L219 138L258 84L245 154L309 107L260 208H140ZM144 220H256L274 246H126ZM140 256H260L286 282H114Z",
      "M147 183H252"],
    King: ["M186 36H214V59H243V84H214V111Q310 60 301 146L268 217H132L99 146Q90 60 186 111V84H157V59H186ZM135 229H265L249 247L282 280H118L151 247Z",
      "M200 118V196M144 135L160 192M256 135L240 192"]
  };
  function frame(x,cut,wide) {
    const left=wide?12:47, top=wide?49:12, w=400-2*left, h=400-2*top;
    x.fillRect(left,top,w,h);
    cut(()=>{
      x.fillRect(left+17,top+17,w-34,h-34);
      for(let j=0;j<=16;j++) for (const side of [-1,1]) {
        dot(x,left+j*w/16,200+side*h/2,6.5);
        dot(x,200+side*w/2,top+j*h/16,6.5);
      }
    });
    x.lineWidth=4;
    x.strokeRect(left+25,top+25,w-50,h-50);
  }
  function chess(x,cut,name,i) {
    frame(x,cut,false);
    x.save(); x.translate(48,23); x.scale(.76,.81);
    const [solid,details]=pieces[name];
    path(x,solid);
    if (name==="Queen") for(const [a,b] of [[83,86],[138,62],[200,43],[262,62],[317,86]]) dot(x,a,b,13);
    cut(()=>rule(x,details,13));
    x.restore();
    x.fillRect(109,258,182,12);
    for(let j=0;j<10;j++) x.fillRect(75+25*j,277+25*(j%2),25,25);
    x.font='900 31px "Inter Tight",Arial,sans-serif';
    x.textAlign="center";
    x.fillText(name.toUpperCase(),172,355);
    x.fillRect(257,328,4,33); x.fillText("0"+(i+1),292,355);
  }

  // Imaginary airmail. The bright sky is cut out of a field of fine rules.
  const air = {
    "Flying fox": "M0 20Q-15 -9 -32 -12Q-115 -67 -165 -42Q-118 -25 -122 32Q-79 4 -65 53Q-20 30 -12 74L0 89L12 74Q20 30 65 53Q79 4 122 32Q118 -25 165 -42Q115 -67 32 -12L13 0L14 -27L0 -11L-14 -27L-11 1Z",
    "Blue whale": "M-152 22C-148 -9 -108 -33 -29 -23Q62 -7 100 -36Q91 -62 50 -75Q101 -87 120 -55Q128 -89 165 -91Q162 -45 124 -31C102 64 -76 80 -132 44L-65 31L-143 32Z M-28 25Q-26 60 42 82L22 38",
    "Sunfish": "M-148 12Q-116 -45 -33 -43L-1 -94L26 -44Q78 -39 108 -8L149 -48L135 6L151 57L104 27Q57 55 -1 49L-35 84L-51 44Q-113 43 -148 12Z M-61 -30Q-15 0 -61 35Q-33 0 -61 -30Z",
    "Sea swallow": "M-167 -76Q-74 -55 -23 4L2 -4L87 -94Q79 -24 38 16L107 35L155 29L112 45L141 78L11 50L-54 46L-92 26L-143 28L-98 13L-57 8Z",
    "Alpine hare": "M-132 42Q-115 -35 -26 -14L39 -38L-71 -77Q-6 -91 53 -52L17 -91Q81 -83 91 -45Q136 -42 156 -1L105 12L53 45L134 69L31 63L-19 27L-72 54L-153 68Z",
    "Jellyfish": "M-92 -2A92 76 0 1 1 92 -2Q67 29 46 -1Q23 29 0 -1Q-20 29 -46 -1Q-70 29 -92 -2Z"
  };
  function airmail(x,cut,name,i) {
    frame(x,cut,true);
    x.fillRect(36,72,328,40);
    x.textAlign="center";
    x.font='900 30px "Inter Tight",Arial,sans-serif';
    cut(()=>x.fillText("OFFICE  •  AIR MAIL",200,103));
    for(let j=0;j<16;j++) {
      const a=225+j*4;
      x.fillRect(37,a,326,1.8);
    }
    x.save(); x.translate(200,193); x.scale(.91,.77);
    const d=air[name];
    cut(()=>rule(x,d,13)); path(x,d);
    if(i===5) for(let a=-60;a<=60;a+=30) rule(x,"M"+a+" 0q-26 20 0 42t0 45",9);
    const eyes=[[0,14],[-111,8],[-102,0],[-70,24],[107,-24]];
    if(eyes[i]) cut(()=>dot(x,...eyes[i],5.5));
    if(i===0) cut(()=>{for(const sign of [-1,1]){x.save(); x.scale(sign,1); rule(x,"M10 51L40 -9L51 30M50 -13L102 3M55 -16L118 -34",5);x.restore()}});
    if(i===2) cut(()=>{for(let j=0;j<3;j++)rule(x,"M"+(-20+26*j)+" -29q27 34 -1 64",6)});
    if(i===4) dot(x,-128,8,20);
    if(i===5) cut(()=>rule(x,"M-60 -15Q-58 -49 -19 -59",8));
    x.restore();
    x.font='900 27px "Inter Tight",Arial,sans-serif';
    x.fillText(name.toUpperCase(),176,316,246);
    x.fillRect(299,288,4,39); x.fillText("0"+(i+1),333,316);
  }
  root.StampEditions = function (add,carve) {
    const make = (n,tray,fn) => add(n,tray,x=>fn(x,f=>carve(x,f)));
    for (const [name,fn] of Object.entries(firms)) make(name,"Shop marks",fn);
    Object.keys(pieces).forEach((name,i)=>make(name,"Chess",(x,cut)=>chess(x,cut,name,i)));
    Object.keys(air).forEach((name,i)=>make(name,"Air mail",(x,cut)=>airmail(x,cut,name,i)));
  };
})(globalThis);
