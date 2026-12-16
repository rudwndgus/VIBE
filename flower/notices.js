import fs from 'node:fs'
import path from 'node:path'
export default function notices(){
 return {name:'license-notices',generateBundle(_,bundle){
 const roots=new Set()
 for(const item of Object.values(bundle))for(const file of Object.keys(item.modules||{})){
 const match=file.replaceAll('\\','/').replace(/^\0/,'').match(/^(.*\/node_modules\/(?:@[^/]+\/)?[^/]+)/)
 if(match&&fs.existsSync(match[1]+'/package.json'))roots.add(match[1])
 }
 const records=[...roots].sort().map(root=>{
 const meta=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'))
 const files=fs.readdirSync(root).filter(f=>/^(licen[sc]e|notice)(?:\..*)?$/i.test(f)&&fs.statSync(path.join(root,f)).isFile())
 const label=[meta.name,meta.version,meta.license].join(' ')
 if(meta.name==='@react-three/fiber')return label+'\nSee Fiber-LICENSE.txt'
 if(meta.name==='gsap')return label+'\nCopyright 2008-2026, GreenSock. All rights reserved. Subject to the terms at https://gsap.com/standard-license'
 if(!files.length)console.log('No license file:',label)
 return [label,...files.map(f=>fs.readFileSync(path.join(root,f),'utf8').trim())].join('\n')
 })
 this.emitFile({type:'asset',fileName:'ThirdParty.txt',source:records.join('\n\n')})
 }}
}
