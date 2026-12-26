"""Build the small offline COI neural classifier for AquaMOTU."""
import os
for key in ("OPENBLAS_NUM_THREADS", "OMP_NUM_THREADS", "MKL_NUM_THREADS"):
    os.environ[key] = "1"
from pathlib import Path
import json
import numpy as np
from sklearn.neural_network import MLPClassifier
import sklearn

folder = Path(__file__).resolve().parent / "dist"
panel = json.loads((folder / "panel.js").read_text().split(" = ", 1)[1].rstrip(";\n"))["main"]
rng = np.random.default_rng(25042)

def profile(a):
    words = np.lib.stride_tricks.sliding_window_view(a, 5)
    scale = np.array([256,64,16,4,1])
    idx = np.minimum(words @ scale, (3 - words[:, ::-1]) @ scale)
    v = np.bincount(idx, minlength=1024).astype(float)
    return v / np.linalg.norm(v)

features, targets = [], []
for label, specimen in enumerate(panel):
    code = np.array(["ACGT".index(ch) for ch in specimen["seq"]])
    for _ in range(360):
        length = int(rng.choice([80,90,100,115,135,150,175,200,250,310,400,525,655]))
        start = int(rng.integers(0, 656-length))
        a = code[start:start+length].copy()
        n_errors = int(rng.integers(0, int(length*0.026)+1))
        positions = rng.choice(length, n_errors, replace=False)
        a[positions] = (a[positions]+rng.integers(1,4,size=n_errors)) % 4
        features.append(profile(a))
        targets.append(label)

net = MLPClassifier(hidden_layer_sizes=(48,24),activation="relu",random_state=42,
                    learning_rate_init=.004,max_iter=110,batch_size=128,tol=0.00001)
net.fit(features,targets)
pack = dict(names=[row["id"] for row in panel], sklearn=sklearn.__version__, n=len(targets),
            layers=[dict(w=w.round(6).tolist(),b=b.round(6).tolist())
                    for w,b in zip(net.coefs_,net.intercepts_)])
(folder/"model.js").write_text("globalThis.MarineModel = "+json.dumps(pack,separators=(',',':'))+";\n")
print("Panel size",len(panel),"training fragments",len(targets),"epochs",net.n_iter_)
