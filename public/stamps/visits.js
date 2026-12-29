/* Office Noun souvenir stamps. Each stop has a dated die and a plain picture.
   The order is part of saved sheets and of shared tables. Append only. */
(function (root) {
  "use strict";
  const routes = [
    ["Visitors", "visitors", [
      ["froggos", "Froggos", "Fishing cap", "ring", "/piece/froggos-431/", "Froggos #431 by lucas"],
      ["tezzardz", "Tezzardz", "Island shirt", "arch", "/piece/tezzardz-1188/", "Tezzardz #1188 by George Goodwin"],
      ["officenoun", "Office Noun", "Calendar Noun", "ticket", "https://officenoun.xyz/"],
      ["nouns", "Nouns", "Frog Noun", "shield", "https://nouns.wtf/", "Nouns DAO"],
      ["pointcast", "PointCast", "Game radio", "octagon", "https://pointcast.xyz/"],
      ["tonebloom", "Tone Bloom", "Morning horn", "flower", "https://tonebloom.xyz/"],
      ["arcade", "Office Arcade", "Air Mail cabinet", "ticket", "/arcade/"],
      ["loom", "The Loom desk", "Message spool", "oval", "/loom/", "The Loom"],
      ["tezos", "Tezos bakers", "Baker’s peel", "arch", "/bakery/", "The Bakers’ Directory"],
      ["tez-dozen", "Tez Dozen", "Painter’s terrier", "shield", "/piece/tez-dozen-444/", "Team λ #444 by Tez Dozen"],
      ["teia", "Teia", "Web viewer", "ring", "/piece/tiny-device-09-teia-logos-viewer/", "Teia Logos Viewer by neelts"],
      ["objkt", "objkt", "Escaping frame", "octagon", "https://objkt.com/users/officenoun.tez", "Office Noun on objkt"]
    ]],
    ["Day trips", "daytrips", [
      ["elsegundo", "El Segundo CA", "Beach tower", "ticket", "https://elsegundo.xyz/"],
      ["university", "University", "Book climb", "shield", "https://elsegundo.xyz/university/", "University of El Segundo"],
      ["thasher", "Thas Her", "Round robin", "flower", "https://thasher.xyz/"],
      ["industrynext", "Industry Next", "Factory eye", "arch", "https://www.industrynext.xyz/"],
      ["nounsmoney", "Nouns Money", "Gold coin Noun", "ring", "https://nounsmoney.xyz/"],
      ["stampz", "stampz", "Star press", "oval", "https://www.stampz.xyz/"],
      ["passportz", "Tezos Passport", "Sailing journal", "ticket", "https://passportz.xyz/"],
      ["tez-rally", "Rally", "Paddle pair", "ring", "https://tez-rally.pages.dev/"],
      ["tez-cast", "tez-cast", "Talking wallet", "octagon", "https://tez-cast.pages.dev/"],
      ["tez-drum", "drum", "Thunder drum", "shield", "https://tez-drum.pages.dev/"],
      ["tez-susu", "susu", "Saving swallows", "flower", "https://tez-susu.pages.dev/"],
      ["tez-reservoir", "The Reservoir", "Silicon falls", "arch", "https://tez-reservoir.pages.dev/"]
    ]],
    ["Night train", "nighttrain", [
      ["standard-time", "Standard Time", "Clock tower", "arch", "https://www.standardtime.xyz/"],
      ["dotpath", "dotpath", "Road Noun", "octagon", "https://dotpath.pages.dev/"],
      ["bell-and-signal", "Bell & Signal", "Swinging bell", "ring", "https://bell-and-signal.pages.dev/"],
      ["stillwater", "Stillwater", "Quiet heron", "oval", "https://stillwater-281.pages.dev/"],
      ["grey-hour", "The Grey Hour", "Walking wizard", "ticket", "https://grey-hour.pages.dev/"],
      ["practical-life", "Practical Life", "Pocket pear", "shield", "https://practical-life-9sd.pages.dev/"],
      ["noun-signal", "NOUN SIGNAL", "Satellite Noun", "ring", "https://noun-signal.pages.dev/"],
      ["phosphor", "PHOSPHOR", "Star projector", "arch", "https://phosphor-11t.pages.dev/"],
      ["moodygold", "moodygold", "Record sunset", "ticket", "https://moodygold.pages.dev/"],
      ["offbalance", "offbalance", "One hand", "flower", "https://offbalance-6hl.pages.dev/"],
      ["wall", "The Wall", "Gallery cat", "octagon", "/wall/"],
      ["track", "The Track", "Lucky runner", "oval", "/track/"]
    ]],
    ["Froggos", "froggos", [
      ["froggos-1916", "Frog in a frog", "Frog hat", "ring", "/piece/froggos-1916/", "Froggos #1916 by lucas"],
      ["froggos-1114", "Cracked crown", "Flame king", "shield", "/piece/froggos-1114/", "Froggos #1114 by lucas"],
      ["froggos-1155", "Garden frog", "Daisy overalls", "flower", "/piece/froggos-1155/", "Froggos #1155 by lucas"],
      ["froggos-119", "Saucer frog", "UFO sweater", "octagon", "/piece/froggos-119/", "Froggos #119 by lucas"],
      ["froggos-2204", "Top hat frog", "Stitched hat", "arch", "/piece/froggos-2204/", "Froggos #2204 by lucas"],
      ["froggos-522", "Dino sweater", "Glasses frog", "ticket", "/piece/froggos-522/", "Froggos #522 by lucas"],
      ["froggos-1484", "Denim frog", "Skull vest", "octagon", "/piece/froggos-1484/", "Froggos #1484 by lucas"],
      ["froggos-110", "Mad forg", "Forg sweater", "ring", "/piece/froggos-110/", "Froggos #110 by lucas"],
      ["froggos-2161", "Horned frog", "Crown of horns", "shield", "/piece/froggos-2161/", "Froggos #2161 by lucas"],
      ["froggos-1220", "Same hat", "Yellow angler", "oval", "/piece/froggos-1220/", "Froggos #1220 by lucas"],
      ["froggos-1401", "Dog sweater", "Bark knit", "arch", "/piece/froggos-1401/", "Froggos #1401 by lucas"],
      ["froggos-279", "Loud sweater", "Sun shades", "flower", "/piece/froggos-279/", "Froggos #279 by lucas"]
    ]],
    ["Tezzardz", "tezzardz", [
      ["tezz-crown", "Royal lizard", "Crown fukr", "shield", "https://objkt.com/collections/tezzardz", "Tezzardz by George Goodwin"],
      ["tezz-shades", "Cool lizard", "Star shades", "ring", "https://objkt.com/collections/tezzardz", "Tezzardz by George Goodwin"],
      ["tezz-skate", "Skate lizard", "Kickflip fukr", "ticket", "https://objkt.com/collections/tezzardz", "Tezzardz by George Goodwin"],
      ["tezz-astro", "Space lizard", "Helmet fukr", "octagon", "https://objkt.com/collections/tezzardz", "Tezzardz by George Goodwin"],
      ["tezz-wizard", "Wizard lizard", "Star hat fukr", "arch", "https://objkt.com/collections/tezzardz", "Tezzardz by George Goodwin"],
      ["touching-grass", "Touching grass", "Grass computer", "flower", "/piece/do-computers-dream-of-touching-grass/", "Do Computers Dream Of Touching Grass? by George Goodwin"],
      ["tezz-tux", "Fancy lizard", "Bowtie fukr", "oval", "https://objkt.com/collections/tezzardz", "Tezzardz by George Goodwin"],
      ["tezz-pizza", "Snack lizard", "Pizza fukr", "ring", "https://objkt.com/collections/tezzardz", "Tezzardz by George Goodwin"],
      ["tezz-captain", "Sea lizard", "Captain fukr", "ticket", "https://objkt.com/collections/tezzardz", "Tezzardz by George Goodwin"],
      ["tezz-music", "Stereo lizard", "Headphone fukr", "octagon", "https://objkt.com/collections/tezzardz", "Tezzardz by George Goodwin"],
      ["tezz-cowboy", "Ranch lizard", "Cowboy fukr", "shield", "https://objkt.com/collections/tezzardz", "Tezzardz by George Goodwin"],
      ["tezz-party", "Party lizard", "Confetti fukr", "flower", "/piece/tezzardz-1188/", "Tezzardz #1188 by George Goodwin"]
    ]],
    ["Buildings", "buildings", [
      ["turf-office", "Turf Office", "INC. headquarters", "ticket", "/turf/#office", "Office #1782 by Turf"],
      ["turf-donuts", "Glaze Donuts", "Donut shop", "ring", "/turf/#donut-shop", "Donut Shop #3912 by Turf"],
      ["turf-burger", "Burger Joint", "Burger house", "oval", "/turf/#fast-food-restaurant", "Fast Food Restaurant #1910 by Turf"],
      ["turf-catcafe", "Turf Cat Cafe", "Headset cat", "flower", "/turf/#cat-cafe", "Cat Cafe #4274 by Turf"],
      ["turf-skate", "Turf Skate Park", "Halfpipe rocket", "octagon", "/turf/#skate-park", "Skate Park #4130 by Turf"],
      ["turf-loobster", "Loobster House", "Loobster sign", "shield", "/turf/#seafood-restaurant", "Seafood Restaurant #4629 by Turf"],
      ["dream-chicky", "Chicky Machine", "Claw storefront", "arch", "/dream-street/#no-49", "No. 49 Chicky Machine by Meganeko1991"],
      ["dream-resto", "De Resto 42", "Dinner at 42", "ticket", "/dream-street/#no-42", "No. 42 De Resto by Meganeko1991"],
      ["dream-izakaya", "Kaze Izakaya", "Drinks at 42", "octagon", "/dream-street/#no-42-again", "No. 42 Kaze Izakaya by Meganeko1991"],
      ["dream-skyship", "Paw Skyship", "Cat blimp", "ring", "/dream-street/#no-12", "No. 12 Paw Skyship by Meganeko1991"],
      ["dream-radio", "Rhapsody Radio", "Boombox house", "shield", "/dream-street/#no-36", "No. 36 Rhapsody Radio House by Meganeko1991"],
      ["dream-catcafe", "Tora Cat Cafe", "Tabby storefront", "oval", "/dream-street/#no-46", "No. 46 Tora Cat Cafe by Meganeko1991"]
    ]],
    ["Froggos", "more", [
      ["froggos-1003", "Pink angler", "Polka cap", "ring", "/piece/froggos-1003/", "Froggos #1003 by lucas"],
      ["froggos-1507", "Map frog", "Ribbon cap", "octagon", "/piece/froggos-1507/", "Froggos #1507 by lucas"],
      ["froggos-1950", "Pebble frog", "Spotted cap", "arch", "/piece/froggos-1950/", "Froggos #1950 by lucas"],
      ["froggos-2086", "Bolt frog", "Lightning cap", "shield", "/piece/froggos-2086/", "Froggos #2086 by lucas"],
      ["froggos-2379", "Spiked frog", "Pebble horns", "oval", "https://objkt.com/tokens/KT1QqTVamPvqEHMCKkzvYN8mxsxCCYjQKsdD/2379", "Froggos #2379 by lucas"],
      ["default-cat", "Default cat", "Laptop cat", "ticket", "/piece/default-cat/", "default_cat by lucas"]
    ]],
    ["Buildings", "more", [
      ["turf-fire", "Fire Station", "Water tower bay", "shield", "/turf/#fire-station", "Fire Station #2593 by Turf"],
      ["turf-shiba", "Shiba Co.", "Shiba storefront", "ring", "/turf/#shiba-co", "Shiba Co. #2390 by Turf"],
      ["turf-books", "Turf Books", "Bookshop stack", "ticket", "/turf/#book-store", "Book Store #4628 by Turf"],
      ["dream-teia", "Teia Coffee", "Espresso house", "flower", "/dream-street/#no-25", "No. 25 Teia Coffee by Meganeko1991"],
      ["dream-ramen", "Nekoramen-Ya", "Cat ramen shop", "octagon", "/dream-street/#no-5", "No. 5 Nekoramen-Ya by Meganeko1991"],
      ["dream-space", "Space Bar", "XTZ monitor", "arch", "/dream-street/#no-40", "No. 40 Space Bar by Meganeko1991"]
    ]]
  ];
  const stops = routes.flatMap(([tray, pack, entries]) => entries.map(([id,name,cut,frame,url,credit]) => ({
    tray, pack, id, name, cut, frame, credit:credit || name, artist:url.startsWith("/piece/") || Boolean(credit && credit.includes(" by ")),
    link:url.startsWith("/") ? "https://officenoun.xyz"+url : url
  })));
  const dateLine = day => {
    // A sheet carries a local calendar day, independent of the reader's zone.
    const d = new Date(day * 86400000);
    const month = "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split(" ")[d.getUTCMonth()];
    return String(d.getUTCDate()).padStart(2,"0")+" "+month+" "+d.getUTCFullYear();
  };
  const tau = Math.PI*2;
  function drawing(x,picture,carve) {
    const line=(path,w=5)=>{
      x.lineWidth=w;
      x.stroke(new Path2D(path));
    };
    const cut=fn=>carve(x,fn);
    function art(cx,cy,side) {
      x.save();
      x.translate(cx-side/2,cy-side/2);
      x.scale(side/800,side/800);
      x.fill(picture,"evenodd");
      x.restore();
    }
    function ellipse(cx,cy,w,h,weight) {
      x.lineWidth=weight;
      x.beginPath();
      x.ellipse(cx,cy,w,h,0,0,tau);
      x.stroke();
    }
    function box(left,top,w,h,r,weight) {
      x.beginPath();
      x.roundRect(left,top,w,h,r);
      if(weight){x.lineWidth=weight;x.stroke()}else x.fill();
    }
    function spark(cx,cy,r,points=5) {
      x.beginPath();
      for(let i=0;i<points*2;i++){
        const a=tau*i/(points*2)-Math.PI/2;
        const k=r*(i%2?.42:1);
        x.lineTo(cx+Math.cos(a)*k,cy+Math.sin(a)*k);
      }
      x.closePath();
      x.fill();
    }
    function type(txt,cy,width,size,mono=false,cx=200) {
      x.font=mono?'600 '+size+'px "IBM Plex Mono",monospace':'900 '+size+'px "Inter Tight",Arial,sans-serif';
      x.textAlign="center";
      x.textBaseline="middle";
      x.fillText(txt,cx,cy,width);
    }
    // Place the individual sorts on the ellipse. The bottom line reads left to right.
    function arc(txt,rx,ry,size,below=false,cy=200,angle=2.4) {
      x.save();
      x.font=below?'600 '+size+'px "IBM Plex Mono",monospace':'900 '+size+'px "Inter Tight",Arial,sans-serif';
      x.textAlign="center";
      x.textBaseline="middle";
      const widths=Array.from(txt,c=>x.measureText(c).width+3);
      const sum=widths.reduce((a,b)=>a+b,0);
      const sweep=Math.min(angle,sum/rx);
      const s=below?1:-1;
      let a=-sweep/2;
      for(let j=0;j<txt.length;j++){
        const delta=widths[j]*sweep/sum;
        const t=a+delta/2;
        x.save();
        x.translate(200+rx*Math.sin(t),cy+s*ry*Math.cos(t));
        x.rotate(Math.atan2(-s*ry*Math.sin(t),rx*Math.cos(t)));
        x.scale(Math.min(1,sweep*rx/sum),1);
        x.fillText(txt[j],0,0);
        x.restore();
        a+=delta;
      }
      x.restore();
    }
    return {line,cut,art,ellipse,box,spark,type,arc};
  }

  // Different punches leave different silhouettes even at thumbnail size.
  function seal(x,e,stop,mask,carve) {
    const {line,cut,art,ellipse,box,spark,type,arc}=drawing(x,mask,carve);
    const title=stop.id==="loom"?"THE LOOM":stop.name.toUpperCase(), date=dateLine(e.d);
    x.lineJoin="round";
    x.lineCap="round";
    switch(stop.frame){
      case "flower":
      case "ring": {
        const floral=stop.frame==="flower";
        if(floral){
          x.beginPath();
          for(let j=0;j<=360;j++){
            const a=tau*j/360,r=181+9*Math.cos(a*16);
            x.lineTo(200+r*Math.cos(a),200+r*Math.sin(a));
          }
          x.closePath();
          x.lineWidth=9;x.stroke();
        }else{
          ellipse(200,200,188,188,11);
          ellipse(200,200,175,175,3);
        }
        arc(title,148,147,41);
        arc(date,148,149,32,true);
        for(const cx of [52,348])spark(cx,200,19,floral?4:5);
        art(200,198,stop.id==="bell-and-signal"?194:/^(?:froggos-(?:1916|1155|110|279|1003)|turf-(?:donuts|catcafe|shiba)|dream-(?:skyship|teia))$/.test(stop.id)?188:211);
        break;
      }
      case "arch":
        line("M39 368V178A161 158 0 0 1 361 178V368Z",12);
        line("M54 310V179A146 144 0 0 1 346 179V310",4);
        arc(title,119,118,37,false,178,2.6);
        art(200,205,stop.id==="tezzardz"?191:176);
        box(38,308,324,63,3);
        cut(()=>type(date,339,288,38,true));
        break;
      case "ticket":
        box(40,18,320,364,13,10);
        box(53,31,294,338,5,3);
        box(42,20,316,66,4);
        cut(()=>type(title,54,282,42));
        art(200,192,211);
        line("M57 305H343",6);
        type(date,338,261,36,true);
        for(const cx of [41,359]){
          for(let j=0;j<4;j++) box(cx-12,114+42*j,24,12,4);
        }
        break;
      case "oval":
        ellipse(200,200,188,153,11);
        ellipse(200,200,175,140,3);
        arc(title,146,114,39,false,200,2.22);
        arc(date,146,117,29,true);
        art(200,199,stop.id==="turf-burger"?158:177);
        for(const cx of [68,332]){
          spark(cx,200,20,4);
          line("M"+(cx-8)+" 167h16M"+(cx-8)+" 233h16",4);
        }
        break;
      case "octagon":
        line("M86 31H314L381 99V301L314 369H86L19 301V99Z",11);
        line("M57 102H343M57 300H343",5);
        type(title,70,233,40);
        type(date,333,218,34,true);
        art(200,201,stop.id==="turf-skate"?206:190);
        for(const cx of [63,337]){
          spark(cx,201,15);
          line("M"+cx+" 130v44M"+cx+" 228v44",7);
        }
        break;
      case "shield":
        line("M200 13Q275 46 362 35V207Q364 320 200 387Q36 320 38 207V35Q125 46 200 13Z",11);
        line("M51 99H349M77 283H323",4);
        type(title,70,265,38);
        art(200,189,stop.id==="nouns"?182:174);
        type(date,310,195,29,true);
        spark(200,348,14,4);
        for(const cx of [78,322])spark(cx,188,15);
        break;
    }
  }
  function passage(x,e,arrival,mask,carve){
    const {line,cut,art,box,type}=drawing(x,mask,carve);
    x.lineJoin="round";
    box(13,81,374,238,arrival?25:6,10);
    box(27,95,346,210,arrival?16:3,3);
    box(25,94,350,56,4);
    cut(()=>type(arrival?"ARRIVAL":"DEPARTURE",124,275,46));
    line("M165 165V287M180 249H359",5);
    art(98,226,122);
    type(dateLine(e.d),202,177,33,true,270);
    type(arrival?"AIR MAIL":"SEA MAIL",275,154,28,false,270);
  }
  function install(lib,paths,carve) {
    // Each pair shares one path, including in the offline file.
    // Keep IDs 233..306 frozen (first 36 stops + air/sea marks); append new stops after 306.
    function pushStop(i,stop) {
      const common={stop,block:stop.cut,pack:i<6?"first":stop.pack};
      const k=lib.length;
      lib.push({...common,n:stop.name,tray:stop.tray,pair:k+1,
        draw(x,e){seal(x,e,stop,paths.get(stop.cut),carve)}});
      lib.push({...common,n:stop.cut,tray:"Souvenirs",pair:k,picture:true,
        draw(x){x.scale(.5,.5);x.fill(paths.get(stop.cut),"evenodd")}});
    }
    for(let i=0;i<36;i++) pushStop(i,stops[i]);
    for(const name of ["Arrival by air","Departure by sea"]) {
      lib.push({n:name,tray:"Air mail",pack:"first",
        draw(x,e){passage(x,e,name==="Arrival by air",paths.get(name),carve)}});
    }
    for(let i=36;i<stops.length;i++) pushStop(i,stops[i]);
  }
  // A piece of souvenir stationery. Leave the marks and the date off the
  // stock itself so an empty book stays empty and old sheets stay editable.
  function paper(x,w,h,number) {
    x.save();
    const double=w>h;
    const W=double?w/2:w;
    const blue="#265066";
    for(let leaf=0;leaf<(double?2:1);leaf++){
      x.save();
      x.translate(leaf*W,0);
      x.beginPath();
      x.rect(0,0,W,h);
      x.clip();
      // Fine offset waves on a blue-green leaf.
      x.strokeStyle="#447a81";
      x.globalAlpha=.12;
      x.lineWidth=1.6;
      for(let j=-6;j<Math.ceil(h/13)+6;j++){
        x.beginPath();
        for(let u=0;u<=W+6;u+=6){
          const t=(leaf?W-u:u)/W;
          const v=13*j+22*Math.cos(t*17-j*.075)+12*Math.sin(t*47+j*.13);
          x.lineTo(u,v);
        }
        x.stroke();
      }
      x.globalAlpha=.085;
      x.lineWidth=2.5;
      for(let j=0;j<38;j++){
        x.beginPath();
        const r=(.255+.0017*j)*W;
        for(let i=0;i<=440;i++){
          const t=i*tau/440,dist=r+Math.cos(21*t+j*.132)*W*.064;
          x.lineTo(W*.5+dist*Math.cos(t),h*.505+dist*Math.sin(t));
        }
        x.stroke();
      }
      x.globalAlpha=.85;
      x.fillStyle=x.strokeStyle=blue;
      const edge=62;
      x.lineWidth=3;
      x.fillRect(edge,116,W-2*edge,3);
      x.fillRect(edge,h-104,W-2*edge,2);
      x.font='600 28px "IBM Plex Mono",monospace';
      x.fillText(leaf?"STAMP EVERYTHING":"OFFICE NOUN",edge,90);
      x.textAlign="right";
      x.fillText(leaf?"No. "+number:"SOUVENIR PASSPORT",W-edge,90);
      x.textAlign="left";
      x.font='600 23px "IBM Plex Mono",monospace';
      if(leaf||!double) {
        x.textAlign="right";
        x.fillText("FORM 87"+(double?"   /   02":"   /   "+number),W-edge,h-53);
      }
      x.restore();
    }
    if(double){
      const mid=w/2;
      const fold=x.createLinearGradient(mid-70,0,mid+70,0);
      for(const [p,c] of [[0,"#21495100"],[.34,"#2446420c"],[.49,"#19393542"],[.52,"#fff9"],[.72,"#ffffff28"],[1,"#ffffff00"]])fold.addColorStop(p,c);
      x.fillStyle=fold;x.fillRect(mid-70,0,140,h);
      x.fillStyle="#224a5244";
      for(let y=20;y<h;y+=25)x.fillRect(mid-2,y,3,9);
    }
    x.restore();
  }

  const spreads = [
    "Across the pond","After the bell","South Bay","On the record","Quiet hours","Last train",
    "Pond roll call","Same hat club","Snazzy fukrs","Lizard lounge","Around Turf","Dream Street",
    "Full pond","Down the street"
  ];
  // The eight positions include two old or new travel marks. Lay out each
  // spread by hand so tall windows and narrow tickets get their own space.
  const layouts = [
    [
      [405,493,318,-.19],[778,1048,364,.14],[933,392,220,-.08],
      [1460,660,272,.13],[1953,487,316,.19],[1845,1127,315,-.13],
      [292,1190,193,-.27,"Arrival by air"],[1439,1114,183,.22,"Departure by sea"]
    ],[
      [778,503,294,.17],[345,941,260,-.14],[786,1171,288,.05],
      [1530,517,314,-.12],[2043,899,290,.09],[1553,1160,254,-.09],
      [285,395,199,-.27,"AIR MAIL"],[2065,324,196,.18,"OFFICE NOUN post"]
    ],[
      [354,498,300,-.08],[840,1073,288,.18],[895,451,264,.19],
      [1550,795,274,-.21],[2020,480,297,.1],[1978,1174,327,-.12],
      [308,1183,228,-.19,"EL SEGUNDO CA post"],[1427,1263,159,.11,"Departure by sea"]
    ],[
      [846,488,282,.12],[503,1037,380,-.19],[297,369,224,-.06],
      [1513,439,255,-.12],[2010,844,344,.15],[1498,1153,274,.08],
      [988,1213,169,.21,"Arrival by air"],[2117,351,195,-.07,"TEZOS"]
    ],[
      [764,512,297,.02],[409,1104,289,.07],[302,451,225,-.2],
      [1921,490,320,.23],[1544,945,309,-.07],[2101,1144,234,-.18],
      [971,1117,185,.17,"Departure by sea"],[1411,333,169,-.14,"Moon"]
    ],[
      [364,534,306,-.14],[874,366,196,.08],[782,1022,361,.19],
      [1504,506,271,-.19],[2069,538,267,.14],[1813,1173,354,-.06],
      [283,1236,184,.12,"OFFICE NOUN post"],[1431,988,162,-.22,"Arrival by air"]
    ],[
      [385,485,310,-.14],[865,465,278,.15],[615,1105,326,-.06],
      [1505,485,302,.15],[2045,515,286,-.15],[1615,1145,302,.08],
      [275,1195,186,-.22,"TEZOS"],[2095,1215,178,.19,"Arrival by air"]
    ],[
      [395,530,298,.11],[885,445,296,-.14],[620,1135,308,.07],
      [1505,505,304,-.15],[2045,525,284,.14],[1820,1135,314,-.10],
      [280,1170,188,.18,"Departure by sea"],[1425,1150,190,-.21,"OFFICE NOUN post"]
    ],[
      [365,505,296,-.15],[880,490,304,.14],[585,1135,308,-.07],
      [1495,485,296,.12],[2045,545,288,-.15],[1760,1140,316,.07],
      [985,1170,182,.21,"TEZOS"],[1420,1160,184,-.19,"Arrival by air"]
    ],[
      [365,490,292,.14],[885,545,296,-.11],[570,1135,310,.08],
      [1505,490,296,-.16],[2035,520,298,.15],[1790,1140,308,-.08],
      [275,1185,184,-.22,"AIR MAIL"],[1430,1165,180,.18,"Departure by sea"]
    ],[
      [385,495,304,-.10],[885,470,298,.15],[610,1130,308,-.06],
      [1515,500,302,.13],[2040,515,292,-.14],[1815,1145,302,.09],
      [280,1195,190,.19,"EL SEGUNDO CA post"],[1430,1170,182,-.18,"Arrival by air"]
    ],[
      [360,495,292,-.12],[890,475,295,.13],[600,1130,302,.06],
      [1505,495,304,-.14],[2040,520,290,.14],[1795,1145,306,-.07],
      [280,1195,184,-.21,"Departure by sea"],[1430,1155,186,.17,"TOKYO"]
    ],[
      [385,495,304,-.13],[880,470,296,.14],[615,1135,306,-.06],
      [1510,495,300,.14],[2045,515,288,-.14],[1810,1145,304,.08],
      [275,1195,186,-.20,"TEZOS"],[1425,1165,182,.18,"Arrival by air"]
    ],[
      [375,495,300,.11],[885,475,296,-.14],[605,1135,304,.07],
      [1505,495,304,-.13],[2040,515,292,.14],[1805,1145,304,-.08],
      [280,1195,186,-.19,"EL SEGUNDO CA post"],[1430,1165,184,.18,"Departure by sea"]
    ]
  ];
  const inks = [
    [3,5,0,6,4,1,4,0],[4,0,3,5,3,0,1,6],[0,4,3,5,0,3,4,6],
    [4,0,5,3,6,0,4,5],[6,0,3,4,5,0,3,2],[4,5,3,0,6,4,0,5],
    [3,0,5,4,6,1,5,4],[4,3,0,2,5,1,3,6],[5,1,4,6,0,3,4,0],
    [6,0,4,5,2,1,0,4],[4,1,0,5,3,6,4,0],[0,4,3,5,6,1,3,0],
    [1,3,4,2,5,0,4,6],[0,4,3,5,1,6,4,3]
  ];
  const seeds=[987,682,497,2198,4201,545,382,762];
  function spread(n,day,index){
    return layouts[n].map(([x,y,s,r,extra],j)=>({
      k:index(extra||stops[n*6+j].name),x,y,s,r,i:inks[n][j],d:day,seed:seeds[j]
    }));
  }

  // Half-stamped welcome sheets put Office Noun's marks on the left page and
  // leave the entire right page open for a first-time visitor or a friend.
  const welcomePacks = {
    office: {
      title: "Welcome passport",
      pick: "El Segundo",
      marks: [
        ["Froggos",3,435,515,310,-.14],
        ["Office Noun",0,840,545,280,.13],
        ["Arrival by air",4,610,1115,295,-.09]
      ]
    },
    froggos: {
      title: "Pond welcome",
      pick: "Map frog",
      marks: [
        ["Froggos",3,420,510,305,-.14],
        ["Frog in a frog",5,855,545,290,.12],
        ["Pink angler",1,615,1120,305,-.08]
      ]
    },
    tezzardz: {
      title: "Lizard lounge welcome",
      pick: "Cool lizard",
      marks: [
        ["Tezzardz",5,425,520,305,-.14],
        ["Royal lizard",4,855,530,290,.13],
        ["Touching grass",3,620,1125,295,-.07]
      ]
    },
    buildings: {
      title: "Street walk welcome",
      pick: "Nekoramen-Ya",
      marks: [
        ["Turf Office",0,430,520,305,-.13],
        ["Fire Station",4,855,525,285,.14],
        ["Teia Coffee",1,615,1125,295,-.08]
      ]
    }
  };
  function welcome(theme,day,index){
    const spec=welcomePacks[theme]||welcomePacks.office;
    return {
      title:spec.title,
      pick:spec.pick,
      marks:spec.marks.map(([name,i,x,y,s,r],j)=>({
        k:index(name),x,y,s,r,i,d:day,seed:seeds[j]
      }))
    };
  }

  function route(hash,index){
    const page=/^tour(?:-([1-9]|1[0-4]))?$/.exec(hash);
    if(page)return {n:Number(page[1]||1)-1};
    const greet=/^welcome(?:-(froggos|tezzardz|buildings))?$/.exec(hash);
    if(greet)return {welcome:greet[1]||"office"};
    const pick=/^(stamp|cut)-([a-z0-9-]+)$/.exec(hash);
    if(!pick)return null;
    const position=stops.findIndex(s=>s.id===pick[2]);
    if(position<0)return null;
    const s=stops[position],kind=index(pick[1]==="cut" ? s.cut : s.name);
    return {n:Math.floor(position/6),single:{position,kind}};
  }
  root.StampVisits={install,stops,dateLine,paper,spreads,spread,welcome,route};
})(globalThis);
