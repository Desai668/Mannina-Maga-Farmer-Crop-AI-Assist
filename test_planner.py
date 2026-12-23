import unittest,tempfile,os
from pathlib import Path
from unittest.mock import patch,Mock
temp=tempfile.TemporaryDirectory()
os.environ['DATA_DIR']=temp.name
import markets as m
from app import app

class Tests(unittest.TestCase):
    def test_archive(self):
        row=dict(state='Karnataka',district='Test',market='Sample',commodity='Maize',grade='FAQ',variety='Local',arrival_date=str(m.today()),min_price=1000,modal_price=1300,max_price=1500)
        with patch('markets.requests.get',return_value=Mock(json=lambda:dict(records=[row]))) as api,patch.dict(os.environ,DATA_GOV_IN_KEY='test'):
            self.assertEqual(m.sync(),1)
        self.assertEqual(m.ingest([row]),1)
        records=m.series(m.choices()[0],'Maize')
        self.assertEqual(len(records),1)
        self.assertIsNone(m.forecast(records,m.today()+115*m.DAY,m.today()+120*m.DAY))
    def test_plan(self):
        c=app.test_client()
        self.assertEqual(c.get('/prices').status_code,401)
        c.post('/explore')
        for path in ('/analytics','/dashboard','/about'):
            self.assertEqual(c.get(path).status_code,200)
        for path in ('/yield-predictor','/soil-lab','/crop-advisor'):
            self.assertEqual(c.post(path).status_code,200)
        for path in ('/reports/yield.pdf','/reports/soil.pdf'):
            self.assertTrue(c.get(path).data.startswith(b'%PDF'))
        url='/prices?key=demo1&crop=Maize&sow='+str(m.today())+'&a=115&b='
        self.assertEqual(c.get(url+'110').status_code,400)
        p,q=c.get(url+'120').json['plans']
        self.assertEqual(q['start'],str(m.today()+145*m.DAY))
        self.assertGreaterEqual(p['forecast']['tests'],2)

    def test_nine_demo_markets(self):
        self.assertEqual(len(m.DEMO_MARKETS),9)
        histories=set()
        for key in m.DEMO_MARKETS:
            rows=m.series(key,'Maize')
            histories.add(tuple(r[2] for r in rows[-30:]))
            for offset in (0,30):
                self.assertIsNotNone(m.forecast(rows,m.today()+(115+offset)*m.DAY,m.today()+(120+offset)*m.DAY))
        self.assertEqual(len(histories),9)

    def test_portable_model(self):
        from app import load_model,predict_ml,CROP_PROFILES
        self.assertTrue(load_model()['trees'])
        for crop in CROP_PROFILES:
            self.assertGreater(predict_ml(crop,850,27,62,70,40,45,6.6),0)
