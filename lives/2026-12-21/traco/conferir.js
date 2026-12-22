// Execute com Node.js na pasta do projeto. A inferência usa os mesmos arquivos do HTML.
const fs = require('node:fs')
const vm = require('node:vm')
const source = ['modelo.js','rede.js'].map(f=>fs.readFileSync(f,'utf8')).join('\n')
const {modelo,prever}=vm.runInNewContext(source+'\n;({modelo,prever})')
for (const s of modelo.samples) {
  const pred=prever(Float32Array.from(s.pixel,x=>x/255))
  if(!pred.logits.every((v,i)=>Math.abs(v-s.logits[i])<0.0001)) throw Error('Divergência no exemplo '+s.index)
}
console.log('11 exemplos conferidos com o PyTorch.')
if(process.argv[2]){
  const data=fs.readFileSync(process.argv[2])
  if(data.length!==7850000)throw Error('Esperava 10.000 registros com 784 pixels e um rótulo.')
  let hits=0
  for(let i=0;i<data.length;i+=785){
    const out=prever(Float32Array.from(data.subarray(i,i+784),x=>x/255))
    if(out.prob.indexOf(Math.max(...out.prob))===data[i+784])hits++
  }
  console.log(hits,'acertos em 10.000 exemplos')
  if(hits!==modelo.hits)throw Error('Total divergente')
}
