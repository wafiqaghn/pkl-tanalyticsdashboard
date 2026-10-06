import unittest
from pathlib import Path
from load_oracle import read_data,mapped,merge_sql
class LoaderTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls): cls.data=read_data(Path(__file__).parent/'data')
 def test_codes(self):
  material=next(x for x in self.data['financial_transaction'] if x['transaction_type']=='material_take')
  self.assertEqual(mapped('financial_transaction',material)['transaction_type'],'MATERIAL')
  self.assertEqual(mapped('project',self.data['project'][1])['status'],'CRITICAL')
 def test_nulls_and_ids(self):
  self.assertIsNone(mapped('project',self.data['project'][5])['actual_amount'])
  self.assertEqual(mapped('branch',self.data['branch'][0])['is_active'],1)
  for name,rows in self.data.items():
   if name=='branch': continue
   ids=[mapped(name,x)['source_record_id'] for x in rows]
   self.assertEqual(len(ids),len(set(ids))); self.assertLessEqual(max(map(len,ids)),120)
 def test_code_merge_preserves_id(self):
  sql=merge_sql('APP_SOURCE','project',mapped('project',self.data['project'][0]))
  self.assertIn('t.project_code=s.project_code',sql)
  self.assertNotIn('t.source_record_id=s.source_record_id',sql)
  self.assertIn('SYSTIMESTAMP',sql)
if __name__=='__main__': unittest.main()
