"""Morning-only, fixed-contract CME JPY futures signal. Never publish raw quotes."""
import base64
import csv
import io
import json
import math
import os
import re
import ssl
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

JST = timezone(timedelta(hours=9))
POLICY = 'futures-change-v1'
BRANCH = 'market-data'
DATA_PATH = 'data/financial/nikkei-opening.json'
MONTHS = dict(zip(['Mar', 'Jun', 'Sep', 'Dec'], 'HMUZ'))

def request(url, data=None, token=None, method=None):
    headers = {'User-Agent': 'koyomi-opening-research/1.0', 'Accept': 'application/json'}
    if token:
        headers['Authorization'] = 'Bearer ' + token
    body = json.dumps(data).encode() if data is not None else None
    try:
        import certifi
        context = ssl.create_default_context(cafile=certifi.where())
    except ImportError:
        context = ssl.create_default_context()
    with urllib.request.urlopen(urllib.request.Request(url, data=body, headers=headers, method=method), timeout=25, context=context) as response:
        return response.read()

def chart(symbol, interval, period):
    from urllib.parse import quote
    payload = json.loads(request('https://query1.finance.yahoo.com/v8/finance/chart/' + quote(symbol, safe='') + '?interval=' + interval + '&range=' + period))
    results = payload.get('chart', {}).get('result')
    if not results or len(results) != 1:
        raise ValueError('価格データを取得できませんでした。')
    return results[0]

def contract_symbol(meta):
    if meta.get('symbol') != 'NIY=F' or meta.get('currency') != 'JPY' or meta.get('exchangeName') != 'CME' or meta.get('instrumentType') != 'FUTURE':
        raise ValueError('円建てCME先物の識別情報が一致しません。')
    match = re.fullmatch(r'Nikkei/Yen Futures,(Mar|Jun|Sep|Dec)-(20\d{2})', meta.get('shortName', ''))
    if not match:
        raise ValueError('先物の限月を確認できません。')
    return 'NIY' + MONTHS[match[1]] + match[2][-2:] + '.CME'

def bars(payload):
    times = payload.get('timestamp', [])
    quotes = payload.get('indicators', {}).get('quote', [])
    if not quotes or not times:
        raise ValueError('価格の時刻がありません。')
    closes, opens = quotes[0].get('close', []), quotes[0].get('open', [])
    if len(closes) != len(times) or len(opens) != len(times):
        raise ValueError('価格データの件数が一致しません。')
    if any(not isinstance(t, int) for t in times) or times != sorted(set(times)):
        raise ValueError('価格の時刻順序が不正です。')
    def price(v):
        return isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v) and v > 0
    return [(datetime.fromtimestamp(t, JST), c, o) for t, c, o in zip(times, closes, opens) if price(c) and price(o)]

def direction(change):
    return 'up' if change > .1 else 'down' if change < -.1 else 'flat'

def trading_day(day, holidays):
    return day.weekday() < 5 and day.isoformat() not in holidays and (day.month, day.day) not in [(1, 1), (1, 2), (1, 3), (12, 31)]

def holidays_from_csv(raw, year):
    rows = list(csv.reader(io.StringIO(raw.decode('shift_jis'))))
    dates = {datetime.strptime(r[0], '%Y/%m/%d').date().isoformat() for r in rows[1:] if len(r) == 2 and re.fullmatch(r'\d{4}/\d{1,2}/\d{1,2}', r[0])}
    if sum(d.startswith(str(year)) for d in dates) < 10:
        raise ValueError('今年の祝日カレンダーを確認できません。')
    return dates

def calculate(now, futures, cash, symbol, holidays):
    now = now.astimezone(JST)
    today = now.date()
    if not trading_day(today, holidays) or not (8 <= now.hour < 9):
        raise ValueError('予測は現物営業日の8時台（日本時間）に更新します。')
    meta = futures.get('meta', {})
    if meta.get('symbol') != symbol or meta.get('currency') != 'JPY' or meta.get('exchangeName') != 'CME' or meta.get('instrumentType') != 'FUTURE':
        raise ValueError('同一限月の円建てCME先物を確認できません。')
    if cash.get('meta', {}).get('symbol') != '^N225' or cash['meta'].get('currency') != 'JPY':
        raise ValueError('日経平均の識別情報が一致しません。')
    previous = today - timedelta(days=1)
    while not trading_day(previous, holidays):
        previous -= timedelta(days=1)
    cash_rows = bars(cash)
    prior = next((r for r in reversed(cash_rows) if r[0].date() == previous), None)
    if prior is None:
        raise ValueError('前営業日の現物終値がありません。')
    reference_time = datetime.combine(previous, datetime.min.time(), JST).replace(hour=15, minute=30)
    # Five-minute timestamps are bar starts. Only completed bars may enter a forecast.
    completed = [(t + timedelta(minutes=5), c) for t, c, _ in bars(futures) if t + timedelta(minutes=5) <= now]
    refs = [(t, c) for t, c in completed if reference_time - timedelta(minutes=10) <= t <= reference_time]
    latest = completed[-1] if completed else None
    if not refs or not latest or latest[0] <= reference_time or now - latest[0] > timedelta(minutes=60):
        raise ValueError('比較時点の先物価格がないか、更新が60分以上遅れています。')
    change = (latest[1] - refs[-1][1]) / prior[1] * 100
    if abs(change) > 20:
        raise ValueError('価格差が異常なため判定しません。')
    return {'status': 'ok', 'targetDate': today.isoformat(), 'predictedAt': now.isoformat(), 'observedAt': latest[0].isoformat(),
            'previousDate': previous.isoformat(), 'referenceAt': refs[-1][0].isoformat(), 'symbol': symbol,
            'direction': direction(change), 'indicativeChangePct': round(change, 4), 'policy': POLICY}

def update_history(history, result, cash, now):
    # A recorded pre-open forecast is never reconstructed from later intraday bars.
    kept = {r['targetDate']: dict(r) for r in history if r.get('policy') == POLICY and r.get('direction') in ['up', 'down', 'flat']
            and r.get('targetDate') and datetime.fromisoformat(r['predictedAt']).astimezone(JST).strftime('%Y-%m-%d') == r['targetDate']
            and datetime.fromisoformat(r['predictedAt']).astimezone(JST).hour == 8}
    cash_rows = bars(cash) if cash else []
    for day, record in kept.items():
        if day >= now.astimezone(JST).date().isoformat():
            continue
        current = next((r for r in cash_rows if r[0].date().isoformat() == day), None)
        prior = next((r for r in cash_rows if r[0].date().isoformat() == record.get('previousDate')), None)
        if current and prior:
            record['actual'] = direction((current[2] / prior[1] - 1) * 100)
    if result.get('status') == 'ok':
        kept[result['targetDate']] = dict(result)
    return [kept[d] for d in sorted(kept)][-250:]

def main():
    now = datetime.now(JST)
    repo = os.environ.get('GITHUB_REPOSITORY')
    token = os.environ.get('GH_TOKEN')
    previous, sha = {}, None
    api = 'https://api.github.com/repos/' + repo if repo else None
    if token and api:
        from urllib.error import HTTPError
        try:
            stored = json.loads(request(api + '/contents/' + DATA_PATH + '?ref=' + BRANCH, token=token))
            previous = json.loads(base64.b64decode(stored['content']))
            sha = stored['sha']
        except HTTPError as e:
            if e.code != 404:
                raise
    else:
        path = Path(DATA_PATH)
        if path.exists():
            previous = json.loads(path.read_text(encoding='utf-8'))
    cash = None
    try:
        holidays = holidays_from_csv(request('https://www8.cao.go.jp/chosei/shukujitsu/syukujitsu.csv'), now.year)
        symbol = contract_symbol(chart('NIY=F', '1d', '5d')['meta'])
        cash = chart('^N225', '1d', '1mo')
        result = calculate(now, chart(symbol, '5m', '5d'), cash, symbol, holidays)
    except Exception:
        result = {'status': 'hold', 'targetDate': now.date().isoformat(), 'reason': '更新条件外、欠測、または取得先の応答を確認できないため判定保留です。次の朝の更新をお待ちください。'}
    output = {'schema': 'koyomi-opening/v1', 'updatedAt': now.isoformat(), 'policy': POLICY, 'current': result,
              'history': update_history(previous.get('history', []), result, cash, now),
              'source': 'Yahoo Finance / CME 円建て日経225先物（遅延・非公式取得）'}
    body = json.dumps(output, ensure_ascii=False, indent=2) + '\n'
    Path(DATA_PATH).parent.mkdir(parents=True, exist_ok=True)
    Path(DATA_PATH).write_text(body, encoding='utf-8')
    if token and api:
        from urllib.error import HTTPError
        try:
            request(api + '/git/ref/heads/' + BRANCH, token=token)
        except HTTPError as e:
            if e.code != 404:
                raise
            main_ref = json.loads(request(api + '/git/ref/heads/main', token=token))
            request(api + '/git/refs', {'ref': 'refs/heads/' + BRANCH, 'sha': main_ref['object']['sha']}, token)
        if not sha:
            stored = json.loads(request(api + '/contents/' + DATA_PATH + '?ref=' + BRANCH, token=token))
            sha = stored['sha']
        payload = {'message': 'Update pre-open Nikkei futures signal', 'content': base64.b64encode(body.encode()).decode(), 'branch': BRANCH}
        if sha:
            payload['sha'] = sha
        request(api + '/contents/' + DATA_PATH, payload, token, method='PUT')
    print('Nikkei opening update: ' + result['status'] + '; recorded forecasts: ' + str(len(output['history'])))

if __name__ == '__main__':
    main()
