// Rebuild the existing Three.js subset; no library upgrade or application rewrite.
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const names=JSON.parse(readFileSync(new URL('./three-used-exports.json',import.meta.url),'utf8'));
const result=spawnSync('npx',['--yes','--package=esbuild@0.28.2','esbuild','--bundle','--minify','--format=esm','--legal-comments=eof','--outfile=three-used.module.min.js'],{
 cwd:fileURLToPath(new URL('../public/hum/vendor/',import.meta.url)),
 input:`export {${names.join(',')}} from './three.module.min.js';`,encoding:'utf8'
});
if(result.error)throw result.error;
process.stderr.write(result.stderr||'');process.exitCode=result.status??1;
