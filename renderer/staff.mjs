import vm from "node:vm";import fs from "node:fs";
globalThis.window=globalThis;for(const f of["data.js","staff.js"])vm.runInThisContext(fs.readFileSync("../public/billion/"+f,"utf8"));
const S=globalThis.OfficeStaff,out=[],K=new Set(),H=new Set(),G=[];let a=17;
for(let i=0;i<1200&&out.length<24;i++){a=(a*137+91)%343;const n=a+1,f=await S.file(n);if(/void|clouds/.test(f.head)||K.has(f.known)||H.has(f.head)||G.at(-1)===f.glasses||f.known.length>31)continue;K.add(f.known);H.add(f.head);G.push(f.glasses);out.push({n,no:f.no,head:f.head,known:f.known,px:Buffer.from(S.pixels(n)).toString("base64")});}
fs.writeFileSync("staff.json",JSON.stringify(out));console.log(out.length,out.map(x=>x.no+" "+x.head+": "+x.known).join(" | "));
