// Ordem dos tensores: canal, linha, coluna. Cada filtro tem um viés próprio.
function convolucao(entrada, lado, filtros, pesos, vies){
  const n=lado-2, canais=entrada.length/(lado*lado)
  const saida=new Float32Array(filtros*n*n)
  for(let f=0; f<filtros; f++){
    for(let y=0; y<n; y++) for(let x=0; x<n; x++){
      let soma=vies[f], k=f*canais*9
      for(let c=0; c<canais; c++) for(let i=0; i<3; i++) for(let j=0; j<3; j++)
        soma+=entrada[c*lado*lado+(y+i)*lado+x+j]*pesos[k++]
      saida[f*n*n+y*n+x]=Math.max(0,soma) // ReLU
    }
  }
  return saida
}
function maxPool(entrada,lado){
  const n=Math.floor(lado/2), canais=entrada.length/(lado*lado)
  const saida=new Float32Array(canais*n*n)
  for(let c=0; c<canais; c++) for(let y=0; y<n; y++) for(let x=0; x<n; x++){
    const i=c*lado*lado+2*y*lado+2*x
    saida[c*n*n+y*n+x]=Math.max(entrada[i],entrada[i+1],entrada[i+lado],entrada[i+lado+1])
  }
  return saida
}
function prever(entrada){
  const [w1,b1,w2,b2,w3,b3]=modelo.weights
  const mapas=convolucao(entrada,28,8,w1,b1)
  const resumo=maxPool(mapas,26)
  const profundos=convolucao(resumo,13,16,w2,b2)
  const sinais=maxPool(profundos,11)
  const logits=b3.map((b,d)=>sinais.reduce((s,v,i)=>s+v*w3[d*400+i],b))
  const exp=logits.map(v=>Math.exp(v-Math.max(...logits)))
  const total=exp.reduce((a,b)=>a+b,0)
  return {mapas,resumo,logits,prob:exp.map(v=>v/total)}
}
