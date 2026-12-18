import * as esbuild from 'esbuild'
import {readFileSync as read,writeFileSync as write,mkdirSync, readdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const dev=process.argv.includes('--serve')
const check=process.argv.includes('--check')
const out=dev?'.dev':'../docs/ocean'
const files=new Map()
for(const name of ['index.html','style.css']) files.set(name,read(name))
for(const name of readdirSync('assets'))files.set(name,read('assets/'+name))
const fontDir='node_modules/@fontsource-variable/noto-sans-kr/'
files.set('font-license.txt',read(fontDir+'LICENSE'))
files.set('three-license.txt',read('node_modules/three/LICENSE'))
// Embed only font ranges that are used by the interface.
const ui=read('index.html','utf8')+read('game.js','utf8')
const chars=[...new Set(ui)].map(c=>c.codePointAt(0))
const css=read(fontDir+'index.css','utf8').split('}').filter(rule=>{
  const ranges=rule.matchAll(/U\+([0-9a-f]+)(?:-([0-9a-f]+))?/gi)
  for(const [,lo,hi=lo] of ranges)if(chars.some(c=>c>=parseInt(lo,16)&&c<=parseInt(hi,16)))return true
  return false
}).map(rule=>rule+'}').join('\n').replace(/url\(([^)]+)\)/g,(_,file)=>'url(data:font/woff2;base64,'+read(fontDir+file).toString('base64')+')')
assert(css.includes('data:font/woff2'))
files.set('font.css',Buffer.from(css))
const options={entryPoints:['game.js'],bundle:true,format:'esm',minify:true,outfile:out+'/game.js'}
const result=await esbuild.build({...options,write:false})
files.set('game.js',Buffer.from(result.outputFiles[0].contents))
for(const [,name] of (ui+read('style.css','utf8')).matchAll(/['"(]([\w.-]+\.(?:css|js|webp|png|jpg))['")]/g)) assert(files.has(name),name)
if(!check)mkdirSync(out,{recursive:true})
for(const [name,data] of files){
  const file=out+'/'+name
  if(check)assert(read(file).equals(data),file+' differs from the build')
  else write(file,data)
}
console.log(files.size+' files '+(check?'verified in ':'built in ')+out)
if(dev){
  const context=await esbuild.context(options)
  await context.watch()
  const {port}=await context.serve({host:'127.0.0.1',servedir:out})
  console.log('http://127.0.0.1:'+port+'/')
}
