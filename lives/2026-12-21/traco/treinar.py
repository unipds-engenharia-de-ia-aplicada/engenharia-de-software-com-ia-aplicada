"""Treino local. Uso: python treinar.py [caminho/para/mnist.npz]"""
import hashlib, json, sys, urllib.request
from pathlib import Path
import numpy as np
import torch
from torch import nn
import torch.nn.functional as F

base = Path(__file__).resolve().parent
path = Path(sys.argv[1] if len(sys.argv)>1 else 'mnist.npz')
if not path.exists():
    urllib.request.urlretrieve('https://storage.googleapis.com/tensorflow/tf-keras-datasets/mnist.npz', path)
if hashlib.sha256(path.read_bytes()).hexdigest() != '731c5ac602752760c8e48fbffcf8c3b850d9dc2a2aedcf2cc48468fc17b673d1':
    raise ValueError('Confira o arquivo MNIST')
data = np.load(path)
def load(split):
    return (torch.from_numpy(data['x_'+split]).float()[:,None]/255,
            torch.from_numpy(data['y_'+split]).long())

torch.set_num_threads(4)
torch.manual_seed(21)
x,y = load('train')
model = nn.Sequential(nn.Conv2d(1,8,3),nn.ReLU(),nn.MaxPool2d(2),
                      nn.Conv2d(8,16,3),nn.ReLU(),nn.MaxPool2d(2),
                      nn.Flatten(),nn.Linear(400,10))
opt = torch.optim.Adam(model.parameters(),lr=.004)
for epoch in range(5):
    for idx in torch.randperm(len(x)).split(256):
        batch = x[idx]
        # Pequenas variações de posição, inclinação, escala e espessura.
        theta = torch.eye(2,3).repeat(len(idx),1,1)+torch.randn(len(idx),2,3)*.058
        batch = F.grid_sample(batch,F.affine_grid(theta,batch.size(),align_corners=False),align_corners=False)
        if torch.rand(1).item()<.25:
            batch = .5*batch+.5*F.max_pool2d(batch,3,1,1)
        opt.zero_grad()
        loss = F.cross_entropy(model(batch),y[idx])
        loss.backward()
        opt.step()
    print('Época',epoch+1,flush=True)

# Medir o modelo com os mesmos pesos arredondados enviados ao navegador.
with torch.no_grad():
    for p in model.parameters():
        p.copy_(p.round(decimals=6))
    x,y = load('test')
    logits = torch.cat([model(t) for t in x.split(256)])
    correct = logits.argmax(1)==y
    print('Acertos',correct.sum().item())
    ids = [int(torch.where((y==i)&correct)[0][0]) for i in range(10)]
    ids.append(int(torch.where(~correct)[0][0]))
    info = dict(weights=[p.flatten().double().numpy().round(6).tolist() for p in model.parameters()],
                hits=int(correct.sum()),samples=[dict(pixel=data['x_test'][i].flatten().tolist(),
                label=int(y[i]),index=i,logits=logits[i].tolist()) for i in ids])
    (base/'modelo.js').write_text('const modelo = '+json.dumps(info,separators=(',',':'))+';\n')
