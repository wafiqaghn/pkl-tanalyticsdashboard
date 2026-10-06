#!/usr/bin/env python3
"""Load the five synthetic CSVs into the supplied APP_SOURCE schema, no DDL/deletes.
Run inside backend: python /data/load_oracle.py --data-dir /data/data --apply
Without --apply: validate and print mapping only, no database connection.
"""
import argparse,csv,re,sys
from pathlib import Path
from datetime import date,datetime
from decimal import Decimal
from collections import Counter
from generate_data import FIELDS,validate

TABLES={'branch':'BRANCH','operational_daily':'OPERATIONAL_DAILY','financial_transaction':'FINANCIAL_TRANSACTION','project':'PROJECT','ticket':'TICKET'}
MONEY={'amount','budget_amount','actual_amount','progress_pct'}
DATES={'business_date','effective_from','effective_to','start_date','planned_end_date','actual_end_date'}
TIMES={'opened_at','closed_at'}
TEXT={'branch_id','branch_code','branch_name','region','province','transaction_type','project_code','project_name','status','ticket_code'}

def read_data(folder):
 data={}
 for name,fields in FIELDS.items():
  with (folder/(name+'.csv')).open(newline='',encoding='utf-8-sig') as f:
   reader=csv.DictReader(f)
   if reader.fieldnames!=fields.split(): raise ValueError(f'{name}: unexpected CSV columns')
   rows=[]
   for raw in reader:
    row={}
    for k,v in raw.items():
     if v=='': row[k]=None
     elif k in DATES: row[k]=date.fromisoformat(v)
     elif k in TIMES:
      row[k]=datetime.fromisoformat(v)
      if row[k].tzinfo is None: raise ValueError(f'{name}: timestamp must include timezone')
     elif k in MONEY: row[k]=Decimal(v)
     elif k=='is_synthetic':
      if v!='true': raise ValueError('Only synthetic branches allowed')
      row[k]=True
     elif k in TEXT: row[k]=v
     else: row[k]=int(v)
    rows.append(row)
   data[name]=rows
 validate(data)
 return data

def mapped(name,row):
 x=dict(row)
 if name=='branch':
  x={k:v for k,v in x.items() if k not in ['is_synthetic','effective_from','effective_to']}; x['is_active']=1
 else:
  if name=='operational_daily': sid=f"SYN-NFN-V1-OP-{x['branch_id']}-{x['business_date']:%Y%m%d}"
  elif name=='financial_transaction':
   x['transaction_type']={'revenue':'REVENUE','cogs':'COGS','material_take':'MATERIAL'}[x['transaction_type']]
   sid=f"SYN-NFN-V1-FIN-{x['branch_id']}-{x['business_date']:%Y%m%d}-{x['transaction_type']}"
  elif name=='project': sid='SYN-NFN-V1-'+x['project_code']; x['status']=x['status'].upper()
  else: sid='SYN-NFN-V1-'+x['ticket_code']; x['status']=x['status'].upper()
  x['source_record_id']=sid
 return x

def merge_sql(schema,name,example):
 table=TABLES[name]; cols=list(example)
 # Respect unique business codes for branch/project/ticket; retain an existing source ID.
 key={'branch':'branch_id','project':'project_code','ticket':'ticket_code'}.get(name,'source_record_id')
 select=', '.join(f':{c} AS {c}' for c in cols)
 updates=[c for c in cols if c not in [key,'source_record_id']]
 update=', '.join(f't.{c}=s.{c}' for c in updates)
 insertcols=cols[:]; vals=[f's.{c}' for c in cols]
 if name!='branch': update+=', t.updated_at=SYSTIMESTAMP'; insertcols+=['updated_at']; vals+=['SYSTIMESTAMP']
 return f'MERGE INTO {schema}.{table} t USING (SELECT {select} FROM dual) s ON (t.{key}=s.{key}) WHEN MATCHED THEN UPDATE SET {update} WHEN NOT MATCHED THEN INSERT ({", ".join(insertcols)}) VALUES ({", ".join(vals)})'

def load(connection,schema,data,oracledb):
 summary={}
 connection.autocommit=False
 try:
  with connection.cursor() as cur:
   # Catch schema mismatch before any write.
   for name,rows in data.items():
    cols=list(mapped(name,rows[0]))+([] if name=='branch' else ['updated_at'])
    cur.execute(f'SELECT {", ".join(cols)} FROM {schema}.{TABLES[name]} WHERE 1=0')
   for name,rows in data.items():
    batch=[mapped(name,x) for x in rows]; sql=merge_sql(schema,name,batch[0]); sizes={}
    for k,v in batch[0].items():
     if k in TIMES: sizes[k]=oracledb.DB_TYPE_TIMESTAMP_TZ
     elif k in DATES: sizes[k]=oracledb.DB_TYPE_DATE
     elif k in MONEY or k not in TEXT and k not in ['source_record_id']: sizes[k]=oracledb.DB_TYPE_NUMBER
     else: sizes[k]=max(1,max(len(str(x[k])) for x in batch if x[k] is not None))
    cur.setinputsizes(**sizes)
    for offset in range(0,len(batch),500): cur.executemany(sql,batch[offset:offset+500])
    summary[name]=len(batch)
   # Verify every imported key exists before committing, including any preexisting code match.
   for name,rows in data.items():
    key={'branch':'branch_id','project':'project_code','ticket':'ticket_code'}.get(name,'source_record_id')
    expected={mapped(name,x)[key] for x in rows}; found=set()
    for offset in range(0,len(expected),500):
     chunk=sorted(expected)[offset:offset+500]; binds={f'k{i}':v for i,v in enumerate(chunk)}
     cur.execute(f'SELECT {key} FROM {schema}.{TABLES[name]} WHERE {key} IN ({", ".join(":"+k for k in binds)})',binds)
     found.update(x[0] for x in cur)
    if found!=expected: raise ValueError(f'{name}: database key count mismatch')
  connection.commit()
  return summary
 except BaseException:
  connection.rollback(); raise

def main():
 p=argparse.ArgumentParser(); p.add_argument('--data-dir',type=Path,default=Path(__file__).parent/'data'); p.add_argument('--apply',action='store_true'); args=p.parse_args()
 data=read_data(args.data_dir)
 print('Synthetic CSV validation: PASS')
 print('Rows:',{k:len(v) for k,v in data.items()})
 if not args.apply:
  print('Dry run: no database connection or writes. Use --apply to load.'); return
 # Reuse backend configuration and existing oracledb dependency; no credentials in this script.
 sys.path.insert(0,str(Path.cwd()))
 import oracledb
 from app.core.config import get_settings
 settings=get_settings(); schema=settings.oracle_schema or settings.oracle_user
 if not re.fullmatch(r'[A-Za-z][A-Za-z0-9_$#]{0,29}',schema or ''): raise ValueError('Invalid Oracle schema')
 dsn=settings.oracle_dsn or oracledb.makedsn(settings.oracle_host,settings.oracle_port,service_name=settings.oracle_service_name)
 if not settings.oracle_user or not settings.oracle_password: raise ValueError('Oracle credentials missing in backend settings')
 connection=oracledb.connect(user=settings.oracle_user,password=settings.oracle_password,dsn=dsn)
 try: print('Oracle committed:',load(connection,schema.upper(),data,oracledb))
 finally: connection.close()
if __name__=='__main__': main()
