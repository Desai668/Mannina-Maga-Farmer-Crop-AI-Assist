"""Pure Python inference for this project's one-hot + gradient boosting pipeline."""
import json
import math
import struct

def export(model, path):
    # Only the training scripts use sklearn. The app reads JSON, never pickle.
    pre, reg = model.steps[0][1], model.steps[1][1]
    categories = list(pre.named_transformers_['crop'].categories_[0])
    trees = []
    for est in reg.estimators_[:, 0]:
        t = est.tree_
        trees.append([[int(t.feature[i]),float(t.threshold[i]),int(t.children_left[i]),
                       int(t.children_right[i]),float(t.value[i,0,0])]
                      for i in range(t.node_count)])
    data = dict(categories=categories, initial=float(reg.init_.constant_.item()),
                rate=float(reg.learning_rate), trees=trees)
    path.write_text(json.dumps(data,separators=(',',':')),encoding='utf-8')

def predict(model,crop,values):
    # sklearn's decision trees compare float32 inputs to float64 thresholds.
    row = [float(crop==name) for name in model['categories']]
    row.extend(struct.unpack('<7f',struct.pack('<7f',*values)))
    if not all(math.isfinite(x) for x in row):
        raise ValueError('Invalid crop measurements')
    total = model['initial']
    for nodes in model['trees']:
        feature,threshold,left,right,leaf = nodes[0]
        while left != -1:
            feature,threshold,left,right,leaf = nodes[left if row[feature]<=threshold else right]
        total += model['rate'] * leaf
    return total
