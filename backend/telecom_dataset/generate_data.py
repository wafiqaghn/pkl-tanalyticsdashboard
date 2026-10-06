#!/usr/bin/env python3
"""Entirely synthetic Nusantara Fiber Network data; Python standard library only."""
import argparse, csv, json, random, math, hashlib
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from collections import Counter, defaultdict
from statistics import mean

START=date(2026,1,1); END=date(2026,10,31)
WIB=timezone(timedelta(hours=7)); ASOF=datetime(2026,11,1,tzinfo=WIB)
FIELDS={
'branch':'branch_id branch_code branch_name region province is_synthetic effective_from effective_to',
'operational_daily':'branch_id business_date register_count pi_count provisioning_count ps_count problem_count technician_count completed_work',
'financial_transaction':'branch_id business_date transaction_type amount',
'project':'branch_id project_code project_name budget_amount actual_amount progress_pct status start_date planned_end_date actual_end_date',
 'ticket':'branch_id ticket_code opened_at closed_at sla_minutes status'}
PROVINCES=[('Jawa Barat','Jawa'),('Jawa Tengah','Jawa'),('Jawa Timur','Jawa'),('DKI Jakarta','Jawa'),('Banten','Jawa'),('DI Yogyakarta','Jawa'),('Sumatera Utara','Sumatera'),('Riau','Sumatera'),('Sumatera Selatan','Sumatera'),('Lampung','Sumatera'),('Aceh','Sumatera'),('Sumatera Barat','Sumatera'),('Kalimantan Timur','Kalimantan'),('Kalimantan Selatan','Kalimantan'),('Kalimantan Barat','Kalimantan'),('Sulawesi Selatan','Sulawesi'),('Sulawesi Utara','Sulawesi'),('Bali','Bali dan Nusa Tenggara'),('Nusa Tenggara Barat','Bali dan Nusa Tenggara'),('Papua','Papua')]
SCENARIOS=['healthy','high_spending_low_progress','operational_problem','sla_problem','financial_problem','incomplete_data']
def clamp(x,a,b): return max(a,min(b,x))
def money(x): return round(x,2)
def category(score): return 'critical' if score>=70 else 'watchlist' if score>=40 else 'healthy'
def generate(seed):
 r=random.Random(seed); data={k:[] for k in FIELDS}; profiles={}; ops=defaultdict(list)
 for i in range(1,66):
  bid=f'BR-{i:03d}'; province,region=PROVINCES[(i-1)%len(PROVINCES)]
  stress=r.betavariate(1.8,3); financial=clamp(.65*stress+r.uniform(-.1,.3),0,1)
  if i<=6: stress=[.05,.92,.95,.85,.65,.35][i-1]; financial=[.05,.86,.48,.55,.99,.3][i-1]
  size=r.uniform(40,130) if i!=3 else 170
  profiles[bid]={'stress':stress,'financial':financial,'size':size,'scenario':SCENARIOS[i-1] if i<=6 else 'mixed'}
  data['branch'].append(dict(zip(FIELDS['branch'].split(),[bid,bid,f'NFN Demo Cabang {i:03d}',region,province,True,START,None])))
  for j in range((END-START).days+1):
   d=START+timedelta(days=j); seasonal=1+.18*j/303+.07*math.sin(j/15)
   weekday=.72 if d.weekday()>=5 else 1
   load=max(8,round(size*seasonal*weekday*r.uniform(.85,1.15)))
   s=clamp(stress+.06*math.sin(j/20)+r.gauss(0,.04),0,1)
   # A short localized spike, not a permanent independent random outlier.
   if i==3 and date(2026,8,10)<=d<=date(2026,8,17): s=1; load=round(load*1.35)
   pi=round(load*clamp(.83-.2*s+r.gauss(0,.035),.4,.96))
   prov=round(pi*clamp(.9-.25*s+r.gauss(0,.04),.4,.98)); ps=round(prov*r.uniform(.87,.99))
   problem=round(prov*clamp(.025+.23*s+r.gauss(0,.015),0,.4))
   tech=max(2,round(size/10*r.uniform(.85,1.15)))
   completed=round(tech*clamp(1.15-.85*s+r.gauss(0,.1),.15,1.5))
   row=dict(zip(FIELDS['operational_daily'].split(),[bid,d,load,pi,prov,ps,problem,tech,completed]))
   ops[bid].append(row); data['operational_daily'].append(row)
 # Weekly recognition on Sunday; last partial week explicitly closes Oct 31.
 for bid,p in profiles.items():
  bucket=[]
  for row in ops[bid]:
   bucket.append(row)
   if row['business_date'].weekday()==6 or row['business_date']==END:
    d=row['business_date']; delivered=sum(x['ps_count'] for x in bucket)
    rev=delivered*r.uniform(210000,290000)*(1-.38*p['financial'])
    ratio=clamp(.55+.6*p['financial']+r.gauss(0,.045),.42,1.35)
    # Selected omissions are absent transactions, never zero transactions.
    if not (bid=='BR-006' and d.month==8):
     for t,a in [('revenue',rev),('cogs',rev*ratio),('material_take',rev*r.uniform(.08,.16)*(1+.5*p['stress']))]:
      data['financial_transaction'].append(dict(zip(FIELDS['financial_transaction'].split(),[bid,d,t,money(a)])))
    bucket=[]
 # Tickets: minimum two per branch, remainder weighted by pressure and size.
 allocation=Counter({bid:2 for bid in profiles})
 weights=[p['size']*(.15+3*p['stress']**2) for p in profiles.values()]
 allocation.update(r.choices(list(profiles),weights=weights,k=325-130))
 tid=0
 for bid,n in allocation.items():
  p=profiles[bid]; dayweights=[max(1,x['problem_count']) for x in ops[bid]]
  for _ in range(n):
   tid+=1; d=r.choices(ops[bid],weights=dayweights,k=1)[0]['business_date']
   opened=datetime.combine(d,datetime.min.time(),WIB)+timedelta(hours=r.randrange(24),minutes=r.randrange(60))
   sla=r.choice([240,480,1440]); duration=clamp(r.lognormvariate(math.log(.4+2.5*p['stress']),.65)*sla,15,72*60)
   closed=opened+timedelta(minutes=round(duration))
   if r.random()<.05 or closed>=ASOF: closed=None
   data['ticket'].append(dict(zip(FIELDS['ticket'].split(),[bid,f'TCK-{tid:05d}',opened,closed,sla,'closed' if closed else 'open'])))
 # Force transparent anchor examples for within-SLA, breach, and active at cutoff.
 data['ticket'][0].update(opened_at=datetime(2026,10,15,9,tzinfo=WIB),closed_at=datetime(2026,10,15,10,tzinfo=WIB),sla_minutes=240,status='closed')
 data['ticket'][-1].update(opened_at=datetime(2026,10,31,23,tzinfo=WIB),closed_at=None,sla_minutes=480,status='open')
 ticket_by=defaultdict(list)
 for t in data['ticket']: ticket_by[t['branch_id']].append(t)
 for i in range(1,111):
  bid=f'BR-{(i-1)%65+1:03d}'; p=profiles[bid]; ts=ticket_by[bid]
  breached=mean(int((t['closed_at'] or ASOF)>t['opened_at']+timedelta(minutes=t['sla_minutes'])) for t in ts)
  start=START+timedelta(days=r.randrange(0,150)); planned=start+timedelta(days=r.randrange(120,245))
  expected=clamp((END-start).days/(planned-start).days*100,0,100)
  progress=clamp(expected-38*p['stress']+r.gauss(0,7),5,100)
  budget=r.choice([r.uniform(.1,1),r.uniform(1,5),r.uniform(5,20)])*1e9
  spend=clamp(progress/100+.35*p['financial']+.18*p['stress']+r.gauss(0,.06),.1,1.35)
  score=clamp(32*p['stress']+20*p['financial']+15*breached+65*max(spend-progress/100,0)+.12*max(expected-progress,0)+r.gauss(0,4),0,100)
  status=category(score)
  if i==1: budget=4e9; spend=.525; progress=75; status='healthy'
  if i==2: budget=4e9; spend=.925; progress=38; status='critical'
  actual_end=None
  if progress==100:
   # Completion is known by snapshot; current status may still reflect overrun.
   actual_end=min(END,max(start+timedelta(days=1),planned+timedelta(days=round(35*p['stress']+r.gauss(0,8)))))
  data['project'].append(dict(zip(FIELDS['project'].split(),[bid,f'NFN-P-{i:04d}',f'Proyek Fiber Sintetis {i:04d}',money(budget),money(budget*spend),round(progress,2),status,start,planned,actual_end])))
 # Controlled metric incompleteness applied after financial/event generation.
 for row in ops['BR-006']:
  if row['business_date'].month==8: row['completed_work']=None; row['technician_count']=None
 for row in data['operational_daily']:
  if row['branch_id']!='BR-006' and r.random()<.002: row['completed_work']=None
 data['project'][5]['actual_amount']=None
 return data,profiles

def validate(data):
 b={x['branch_id'] for x in data['branch']}; checks={}; issues=[]
 def check(name,ok):
  checks[name]='PASS' if ok else 'FAIL'
  if not ok: issues.append(name)
 check('branch PK / code unique',len(b)==65==len({x['branch_code'] for x in data['branch']}))
 check('operational natural key',len({(x['branch_id'],x['business_date']) for x in data['operational_daily']})==19760==len(data['operational_daily']))
 for table,key in [('project','project_code'),('ticket','ticket_code')]: check(table+' unique code',len({x[key] for x in data[table]})==len(data[table]))
 check('FK integrity',all(x['branch_id'] in b for k,rows in data.items() if k!='branch' for x in rows))
 check('all branches downstream',all({x['branch_id'] for x in data[k]}==b for k in data if k!='branch'))
 check('branch effective validity',all(x['is_synthetic'] and x['effective_from']<=START and (x['effective_to'] is None or x['effective_to']>=END) for x in data['branch']))
 check('date coverage',all(START<=x['business_date']<=END for k in ['operational_daily','financial_transaction'] for x in data[k]))
 check('operations range / funnel',all(all(v is None or v>=0 for k,v in x.items() if k not in ['branch_id','business_date']) and x['register_count']>=x['pi_count']>=x['provisioning_count']>=x['ps_count'] and x['problem_count']<=x['provisioning_count'] for x in data['operational_daily']))
 check('finance types / amounts',all(x['transaction_type'] in ['revenue','cogs','material_take'] and x['amount']>=0 for x in data['financial_transaction']))
 check('finance natural key unique',len({(x['branch_id'],x['business_date'],x['transaction_type']) for x in data['financial_transaction']})==len(data['financial_transaction']))
 check('project lifecycle / numeric',all(x['budget_amount']>0 and (x['actual_amount'] is None or x['actual_amount']>=0) and 0<=x['progress_pct']<=100 and x['status'] in ['healthy','watchlist','critical'] and START<=x['start_date']<=END and x['planned_end_date']>x['start_date'] and ((x['actual_end_date'] is None and x['progress_pct']<100) or (x['actual_end_date'] is not None and x['start_date']<x['actual_end_date']<=END and x['progress_pct']==100)) for x in data['project']))
 check('ticket lifecycle',all(START<=x['opened_at'].date()<=END and x['sla_minutes']>0 and ((x['status']=='open' and x['closed_at'] is None) or (x['status']=='closed' and x['opened_at']<x['closed_at']<ASOF)) for x in data['ticket']))
 breaches=[(x['closed_at'] or ASOF)>x['opened_at']+timedelta(minutes=x['sla_minutes']) for x in data['ticket']]
 check('SLA mixed outcomes / active tickets',0<sum(breaches)<len(breaches) and 0<sum(x['status']=='open' for x in data['ticket'])<len(breaches)/4)
 check('scenario high spend low progress',data['project'][1]['actual_amount']/data['project'][1]['budget_amount']>=.9 and data['project'][1]['progress_pct']<=45 and data['project'][1]['status']=='critical')
 check('project status diversity',len({x['status'] for x in data['project']})==3)
 nulls=sum(x['completed_work'] is None for x in data['operational_daily'])
 check('controlled null rate',0<nulls/19760<.02)
 check('missing actual preserved',data['project'][5]['actual_amount'] is None)
 if issues: raise ValueError(issues)
 return checks

def diagnostics(data,profiles):
 out=[]
 for b in data['branch']:
  bid=b['branch_id']; ops=[x for x in data['operational_daily'] if x['branch_id']==bid]; fs=[x for x in data['financial_transaction'] if x['branch_id']==bid]; ts=[x for x in data['ticket'] if x['branch_id']==bid]
  revenue=sum(x['amount'] for x in fs if x['transaction_type']=='revenue'); cogs=sum(x['amount'] for x in fs if x['transaction_type']=='cogs')
  matched=[x for x in ops if x['completed_work'] is not None and x['technician_count'] is not None]
  durations=[(x['closed_at']-x['opened_at']).total_seconds()/3600 for x in ts if x['closed_at']]
  out.append({'branch_id':bid,'scenario':profiles[bid]['scenario'],'problem_rate_pct':round(100*sum(x['problem_count'] for x in ops)/sum(x['provisioning_count'] for x in ops),2),'productivity_assumed':round(100*sum(x['completed_work'] for x in matched)/sum(x['technician_count'] for x in matched),2),'revenue':money(revenue),'cogs':money(cogs),'gross_margin_pct':round(100*(revenue-cogs)/revenue,2) if revenue else None,'ticket_count':len(ts),'sla_breach_pct':round(100*mean((x['closed_at'] or ASOF)>x['opened_at']+timedelta(minutes=x['sla_minutes']) for x in ts),2),'mttr_hours':round(mean(durations),2) if durations else None,'project_statuses':dict(Counter(x['status'] for x in data['project'] if x['branch_id']==bid))})
 return out

def main():
 parser=argparse.ArgumentParser(); parser.add_argument('--seed',type=int,default=20261006); parser.add_argument('--output',type=Path,default=Path('output')); args=parser.parse_args()
 data,profiles=generate(args.seed); checks=validate(data); args.output.mkdir(parents=True,exist_ok=True)
 for table,rows in data.items():
  with (args.output/(table+'.csv')).open('w',newline='',encoding='utf-8') as f:
   w=csv.DictWriter(f,fieldnames=FIELDS[table].split()); w.writeheader()
   for row in rows: w.writerow({k:('true' if v is True else v.isoformat() if isinstance(v,(date,datetime)) else v) for k,v in row.items()})
 report={'synthetic':True,'seed':args.seed,'snapshot_date':str(END),'assessment_exclusive':ASOF.isoformat(),'row_counts':{k:len(v) for k,v in data.items()},'checks':checks,'null_counts':{k:dict(Counter(col for row in rows for col,v in row.items() if v is None)) for k,rows in data.items()},'project_status_counts':dict(Counter(x['status'] for x in data['project'])),'branch_diagnostics':diagnostics(data,profiles),'sha256':{k:hashlib.sha256((args.output/(k+'.csv')).read_bytes()).hexdigest() for k in data}}
 (args.output/'validation_report.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
 print(json.dumps({'rows':report['row_counts'],'checks':checks,'statuses':report['project_status_counts']},indent=2))
if __name__=='__main__': main()
