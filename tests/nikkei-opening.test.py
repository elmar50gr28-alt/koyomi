import importlib.util
import unittest
from datetime import datetime, timedelta
from pathlib import Path

spec = importlib.util.spec_from_file_location('opening', Path(__file__).resolve().parents[1] / 'scripts/nikkei-opening.py')
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)

def stamp(value):
    return datetime.fromisoformat(value + '+09:00')

def payload(symbol, rows):
    return {'meta': {'symbol': symbol, 'currency': 'JPY', 'exchangeName': 'CME', 'instrumentType': 'FUTURE'},
            'timestamp': [int(stamp(t).timestamp()) for t, c, o in rows],
            'indicators': {'quote': [{'close': [r[1] for r in rows], 'open': [r[2] for r in rows]}]}}

class OpeningTests(unittest.TestCase):
    def setUp(self):
        self.now = stamp('2026-12-02T08:40:00')
        self.cash = payload('^N225', [('2026-12-01T09:00:00', 40000, 39900)])
        self.futures = payload('NIYZ26.CME', [('2026-12-01T15:25:00', 40100, 40100), ('2026-12-02T08:15:00', 40300, 40300)])
    def run_signal(self, **kw):
        return m.calculate(kw.get('now', self.now), kw.get('futures', self.futures), kw.get('cash', self.cash), 'NIYZ26.CME', kw.get('holidays', set()))
    def test_basis_adjustment_and_direction(self):
        result = self.run_signal()
        self.assertEqual(result['direction'], 'up')
        self.assertEqual(result['indicativeChangePct'], .5)
        self.futures['indicators']['quote'][0]['close'][-1] = 39900
        self.assertEqual(self.run_signal()['direction'], 'down')
        self.futures['indicators']['quote'][0]['close'][-1] = 40100
        self.assertEqual(self.run_signal()['direction'], 'flat')
    def test_future_and_partial_bars_excluded(self):
        extra = payload('NIYZ26.CME', [('2026-12-01T15:25:00', 40100, 40100), ('2026-12-02T08:15:00', 40300, 40300), ('2026-12-02T08:39:00', 35000, 35000), ('2026-12-02T09:15:00', 50000, 50000)])
        self.assertEqual(self.run_signal(futures=extra), self.run_signal())
    def test_cutoffs_holidays_and_stale(self):
        for now in [stamp('2026-12-02T09:00:00'), stamp('2026-12-02T07:59:59'), stamp('2026-12-05T08:40:00')]:
            with self.assertRaises(ValueError): self.run_signal(now=now)
        with self.assertRaises(ValueError): self.run_signal(holidays={'2026-12-02'})
        with self.assertRaises(ValueError): self.run_signal(now=stamp('2026-12-02T08:00:00'))
        self.futures['timestamp'][-1] = int(stamp('2026-12-02T07:30:00').timestamp())
        with self.assertRaises(ValueError): self.run_signal()
    def test_wrong_contract_missing_reference_cash_and_nan(self):
        self.futures['meta']['symbol'] = 'NKDZ26.CME'
        with self.assertRaises(ValueError): self.run_signal()
        self.futures['meta']['symbol'] = 'NIYZ26.CME'
        self.futures['indicators']['quote'][0]['close'][0] = float('nan')
        with self.assertRaises(ValueError): self.run_signal()
        with self.assertRaises(ValueError): self.run_signal(cash=payload('^N225', [('2026-11-30T09:00:00', 40000, 40000)]))
    def test_contract_and_holidays(self):
        self.assertEqual(m.contract_symbol({'symbol':'NIY=F','currency':'JPY','exchangeName':'CME','instrumentType':'FUTURE','shortName':'Nikkei/Yen Futures,Dec-2026'}), 'NIYZ26.CME')
        with self.assertRaises(ValueError): m.contract_symbol({'symbol':'NKD=F'})
        with self.assertRaises(ValueError): m.holidays_from_csv(b'date,name\n2025/1/1,holiday', 2026)
        self.assertFalse(m.trading_day(stamp('2026-12-31T08:00:00').date(), set()))
    def test_prospective_record_then_actual_and_no_raw_prices(self):
        result = self.run_signal()
        history = m.update_history([], result, self.cash, self.now)
        self.assertNotIn('actual', history[0])
        self.assertNotIn('40000', str(history))
        cash = payload('^N225', [('2026-12-01T09:00:00', 40000, 39900), ('2026-12-02T09:00:00', 39000, 40200)])
        history = m.update_history(history, {'status':'hold'}, cash, stamp('2026-12-03T08:40:00'))
        self.assertEqual(history[0]['actual'], 'up', 'evaluate opening, not that day close')
        self.assertEqual(history[0]['predictedAt'], result['predictedAt'])
        self.assertEqual(m.update_history(history, result, cash, self.now)[0].get('actual'), None)

unittest.main()
