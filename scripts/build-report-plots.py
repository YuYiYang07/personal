"""Rebuild report figures from the committed experiment logs; never retrains models."""
import csv,json,base64
from pathlib import Path
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.ticker import PercentFormatter

ROOT=Path(__file__).resolve().parents[1]/'assets'/'reports'
INTER=base64.b64encode((ROOT.parent/'fonts'/'inter-latin-variable.woff2').read_bytes()).decode('ascii')
FONT_STYLE='<style>@font-face{font-family:Inter;src:url(data:font/woff2;base64,'+INTER+") format('woff2');font-weight:100 900}text{font-family:Inter,Arial,sans-serif!important}</style>"
PAPER='#f8f6ef'; INK='#30352e'; GREEN='#829272'; BLUE='#9cabb5'; GRID='#d8d8cd'
plt.rcParams.update({'font.family':'DejaVu Sans','font.size':11,'text.color':INK,'axes.labelcolor':INK,'xtick.color':'#687064','ytick.color':'#687064','svg.fonttype':'none','axes.spines.top':False,'axes.spines.right':False,'axes.spines.left':False,'axes.spines.bottom':True,'axes.edgecolor':INK,'figure.facecolor':PAPER,'axes.facecolor':PAPER,'savefig.facecolor':PAPER})

def plot(name,title,series,percent=False,ylabel='',note='',ylim=None):
    fig,ax=plt.subplots(figsize=(10,5.3));fig.subplots_adjust(left=.095,right=.97,top=.8,bottom=.17)
    for index,(label,x,y,color,dash) in enumerate(series):
        ax.plot(x,y,label=label,color=color,lw=1.9,ls=dash,marker='o',markevery=max(1,len(x)//8),markersize=5,markeredgecolor=INK,markeredgewidth=.7)
    ax.set_title(title,loc='left',fontweight='medium',fontsize=17,pad=47)
    ax.set_xlabel('Epoch',labelpad=12);ax.set_ylabel(ylabel,labelpad=12)
    ax.grid(axis='y',color=GRID,lw=.7);ax.tick_params(axis='both',length=0,pad=9)
    ax.legend(frameon=False,loc='lower left',bbox_to_anchor=(0,1.01),ncol=2,borderaxespad=0,fontsize=10)
    if percent:ax.yaxis.set_major_formatter(PercentFormatter(1,decimals=0))
    if ylim:ax.set_ylim(*ylim)
    ax.set_xlim(min(series[0][1]),max(series[0][1]))
    fig.text(.095,.03,note,fontsize=8.5,color='#707568')
    target=ROOT/(name+'.svg')
    fig.savefig(target);plt.close(fig)
    target.write_text(target.read_text(encoding='utf-8').replace('<defs>','<defs>'+FONT_STYLE,1),encoding='utf-8')

rows=list(csv.DictReader((ROOT/'wro-training.csv').open()))
x=[int(r['epoch']) for r in rows]
plot('wro-validation','Validation across 143 recorded epochs',[
 ('mAP @ 0.5',x,[float(r['metrics/mAP50(B)']) for r in rows],GREEN,'-'),
 ('mAP @ 0.5:0.95',x,[float(r['metrics/mAP50-95(B)']) for r in rows],BLUE,'--')],True,'Validation score', 'Source: lego_yolov11_custom / results.csv. Recorded validation metrics, not an external test set.',(0,1))
plot('wro-loss','Training and validation box loss',[
 ('Training',x,[float(r['train/box_loss']) for r in rows],GREEN,'-'),
 ('Validation',x,[float(r['val/box_loss']) for r in rows],BLUE,'--')],False,'Box loss','Source: the same 143-epoch training run. Lower loss does not establish robot mission success.')
base,regular=json.loads((ROOT/'flower-training.json').read_text(encoding='utf-8'))[:2]
b=base['rows'];r=regular['rows'];x=[v['epoch'] for v in b]
plot('flower-validation','Two experiments, one validation split',[
 ('Baseline CNN',x,[v['val_accuracy'] for v in b],BLUE,'--'),
 ('Augmentation + Dropout',x,[v['val_accuracy'] for v in r],GREEN,'-')],True,'Validation accuracy','Source: saved notebook outputs, cells 52 and 71. Two 30-epoch runs; single-run comparisons.',(.3,1))
plot('flower-gap','The training-validation gap',[
 ('Baseline training',x,[v['accuracy'] for v in b],BLUE,'-'),
 ('Baseline validation',x,[v['val_accuracy'] for v in b],BLUE,'--'),
 ('Regularized training',x,[v['accuracy'] for v in r],GREEN,'-'),
 ('Regularized validation',x,[v['val_accuracy'] for v in r],GREEN,'--')],True,'Accuracy','Source: saved notebook outputs. The final gap narrows from 31.85 to 3.69 percentage points.',(.3,1.02))
print('Built four figures from recorded measurements.')
