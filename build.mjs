import fs from 'node:fs';
import path from 'node:path';

const assets={};
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.ttf':'font/ttf','.svg':'image/svg+xml'};
for(const name of fs.readdirSync('docs',{recursive:true})){const file=path.join('docs',name);if(!fs.statSync(file).isFile())continue;assets['/'+name.split(path.sep).join('/')]=[types[path.extname(name)],fs.readFileSync(file).toString('base64')]}
const catalog=fs.readFileSync('docs/catalog.js','utf8').replace(/^export /gm,'');
const server=fs.readFileSync('server.js','utf8').replace(/^import .*?;\r?\n/m,'').replace(/export \{serve\};/,'');
fs.mkdirSync('dist/server',{recursive:true});
fs.writeFileSync('dist/server/index.js',catalog+'\n'+server+'\nconst assets='+JSON.stringify(assets)+`;\nexport default {fetch(req,env){return serve(req,env,path=>{const asset=assets[path];if(!asset)return null;return {type:asset[0],bytes:Uint8Array.from(atob(asset[1]),c=>c.charCodeAt(0))}})}};\n`);
console.log('Sistema compilado, '+Object.keys(assets).length+' recursos.');

