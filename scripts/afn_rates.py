#!/usr/bin/env python3
"""Fetch Kabul Sarai Shahzada (sarafi.af) + Da Afghanistan Bank rates -> nibras/data/rates.json"""
import re, json, urllib.request, datetime, html as H
UA={"User-Agent":"Mozilla/5.0 (AlNibras rates bot)"}
def get(u):
    return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=40).read().decode("utf-8","replace")
def num(s):
    try: return float(s.replace(",","").strip())
    except: return None
out={"updated":datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),"sarai":{},"dab":{}}
try:
    h=get("https://sarafi.af/fa/exchange-rates/sarai-shahzada")
    for m in re.finditer(r'sarai-shahzada/([A-Z]{3})-AFN">.*?is-buy">\s*([\d.,]+)\s*<.*?is-sell">\s*([\d.,]+)\s*<.*?rate-time[^>]*>\s*([\d:]*)\s*<',h,re.S):
        c,b,s,t=m.groups()
        out["sarai"][c]={"buy":num(b),"sell":num(s),"time":t,"per":1000 if c in("PKR","INR","IRR") else 1}
    out["sarai_source"]="sarafi.af — سرای شهزاده کابل"
except Exception as e: out["sarai_error"]=str(e)
try:
    h=get("https://dab.gov.af/exchange-rates")
    upd=re.search(r'Last updated:\s*([^<]+)<',h); out["dab_date"]=upd.group(1).strip() if upd else ""
    tb=h[h.find("<table"):h.find("</table>")]
    names={"USD":"USD","EURO":"EUR","POUND":"GBP","SWISS":"CHF","INDIAN":"INR","PAKISTAN":"PKR","IRAN":"IRT","CNY":"CNY","UAE":"AED","SAUDI":"SAR"}
    for r in re.findall(r"<tr.*?</tr>",tb,re.S):
        cells=[re.sub(r"<[^>]+>","",H.unescape(x)).strip() for x in re.findall(r"<td.*?</td>",r,re.S)]
        if len(cells)>=5:
            k=next((v for n,v in names.items() if cells[0].upper().startswith(n)),None)
            if k: out["dab"][k]={"cash_sell":num(cells[1]),"cash_buy":num(cells[2]),"tr_sell":num(cells[3]),"tr_buy":num(cells[4])}
except Exception as e: out["dab_error"]=str(e)
old={}
try: old=json.load(open("nibras/data/rates.json"))
except: pass
for k in("sarai","dab"):
    if not out[k] and old.get(k): out[k]=old[k]; out[k+"_stale"]=True
json.dump(out,open("nibras/data/rates.json","w"),ensure_ascii=False,indent=1)
print(len(out["sarai"]),len(out["dab"]))
