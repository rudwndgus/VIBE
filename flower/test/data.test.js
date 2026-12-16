import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
const read=path=>JSON.parse(readFileSync(path,'utf8'))
test('117 languages with matching fonts',()=>{
 const words=read('src/utils/languageData.json')
 const fonts=read('src/fonts/manifest.json')
 assert.equal(new Set(words.map(w=>w.lang)).size,117)
 for(const w of words)assert.ok(w.text&&fonts.some(f=>f.key===w.font))
 for(const f of fonts)assert.equal(statSync('src/fonts/'+f.file).size,f.bytes)
})
