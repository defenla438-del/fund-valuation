"""
天天基金数据获取模块
"""
import requests
import json
import re
from datetime import datetime

# 天天基金估值接口
FUND_VALUATION_URL = "https://fundgz.1234567.com.cn/js/{fund_code}.js"
# 天天基金详情接口
FUND_DETAIL_URL = "http://fund.eastmoney.com/js/{fund_code}.js"
# 天天基金排行榜接口
FUND_RANK_URL = "http://fund.eastmoney.com/data/rankhandler.aspx"


def get_fund_valuation(fund_code):
    """
    获取基金实时估值

    参数:
        fund_code: 基金代码，如 "000001"

    返回:
        dict: 基金估值信息
    """
    try:
        url = FUND_VALUATION_URL.format(fund_code=fund_code)
        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
            "Referer": "http://fund.eastmoney.com/"
        }

        response = requests.get(url, headers=headers, timeout=10)
        response.encoding = "utf-8"

        # 解析 JSONP 格式: jsonpgz({"fundcode":"000001",...})
        text = response.text
        json_str = re.search(r'jsonpgz\((.*?)\)', text)

        if json_str:
            data = json.loads(json_str.group(1))
            return {
                "fund_code": data.get("fundcode"),
                "fund_name": data.get("name"),
                "net_value": float(data.get("dwjz", 0)),  # 最新净值
                "estimated_value": float(data.get("gsz", 0)),  # 估算值
                "estimated_growth": float(data.get("gszzl", 0)),  # 估算增长率
                "valuation_time": data.get("gztime"),
                "status": "success"
            }
        else:
            return {"status": "error", "message": "未找到估值数据"}

    except Exception as e:
        return {"status": "error", "message": str(e)}


def get_fund_list():
    """
    获取热门基金列表

    返回:
        list: 基金列表
    """
    try:
        # 热门基金代码
        popular_funds = [
            "110011",  # 易方达中小盘混合
            "161725",  # 招商中证白酒指数
            "519674",  # 银河创新成长混合
            "320007",  # 诺安成长混合
            "260108",  # 景顺长城新兴成长混合
            "163406",  # 兴全合润混合
            "005827",  # 易方达蓝筹精选混合
            "003095",  # 中欧医疗健康混合
            "519736",  # 交银优势行业混合
            "001938",  # 中欧时代先锋股票
        ]

        funds = []
        for code in popular_funds:
            result = get_fund_valuation(code)
            if result.get("status") == "success":
                funds.append(result)

        return funds

    except Exception as e:
        return []


def search_fund(keyword):
    """
    搜索基金

    参数:
        keyword: 搜索关键词

    返回:
        list: 搜索结果
    """
    try:
        # 使用东方财富基金搜索接口
        url = f"https://fundsuggest.eastmoney.com/FundSearch/api/FundSearchAPI.ashx"
        params = {
            "m": 1,
            "key": keyword,
            "_": int(datetime.now().timestamp() * 1000)
        }

        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
            "Referer": "http://fund.eastmoney.com/"
        }

        response = requests.get(url, params=params, headers=headers, timeout=10)
        data = response.json()

        results = []
        if data.get("Datas"):
            for item in data["Datas"][:10]:  # 最多返回10条
                results.append({
                    "fund_code": item.get("CODE"),
                    "fund_name": item.get("NAME"),
                    "fund_type": item.get("FundBaseInfo", {}).get("FTYPE", "")
                })

        return results

    except Exception as e:
        return []


def _get_stock_realtime(stock_secids):
    """
    批量获取股票实时行情

    参数:
        stock_secids: 东方财富格式的secid列表，如 ["0.301308", "1.603986"]

    返回:
        dict: {stock_code: {price, change, sector}}
    """
    try:
        if not stock_secids:
            return {}

        url = "https://push2.eastmoney.com/api/qt/ulist.np/get"
        params = {
            "fltt": 2,
            "fields": "f2,f3,f12,f14,f100",
            "secids": ",".join(stock_secids)
        }
        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
            "Referer": "http://quote.eastmoney.com/"
        }

        response = requests.get(url, params=params, headers=headers, timeout=10)
        data = response.json()

        result = {}
        if data.get("data") and data["data"].get("diff"):
            for item in data["data"]["diff"]:
                code = item.get("f12", "")
                result[code] = {
                    "price": item.get("f2"),
                    "change": item.get("f3"),
                    "sector": item.get("f100", "")
                }
        return result

    except Exception:
        return {}


def _code_to_secid(stock_code):
    """股票代码转东方财富secid格式"""
    if stock_code.startswith("6"):
        return f"1.{stock_code}"
    else:
        return f"0.{stock_code}"


def get_fund_holdings(fund_code):
    """
    获取基金十大重仓股（含实时涨跌、行业分布）

    参数:
        fund_code: 基金代码

    返回:
        dict: {holdings: [...], sectors: [...]}
    """
    try:
        # 1. 获取持仓HTML
        url = "http://fundf10.eastmoney.com/FundArchivesDatas.aspx"
        params = {
            "type": "jjcc",
            "code": fund_code,
            "topline": 10,
            "year": "",
            "month": ""
        }
        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
            "Referer": "http://fundf10.eastmoney.com/"
        }

        response = requests.get(url, params=params, headers=headers, timeout=15)
        response.encoding = "utf-8"
        text = response.text

        html_match = re.search(r'content:"(.*?)",arryear', text, re.DOTALL)
        if not html_match:
            return {"holdings": [], "sectors": []}

        html = html_match.group(1)
        rows = re.findall(r'<tr>(.*?)</tr>', html, re.DOTALL)

        holdings = []
        stock_secids = []
        for row in rows[1:]:
            cells = re.findall(r"<td[^>]*>(.*?)</td>", row, re.DOTALL)
            if len(cells) >= 7:
                code_match = re.search(r'>(\d{6})<', cells[1])
                name_match = re.search(r'>([^<]+)</a>', cells[2])
                percent_match = re.search(r'([\d.]+)%', cells[6])
                shares_match = re.search(r'([\d,.]+)', cells[7]) if len(cells) > 7 else None
                value_match = re.search(r'([\d,.]+)', cells[8]) if len(cells) > 8 else None

                if code_match and name_match:
                    stock_code = code_match.group(1)
                    holdings.append({
                        "stock_code": stock_code,
                        "stock_name": name_match.group(1),
                        "percent": percent_match.group(1) if percent_match else "0",
                        "shares": shares_match.group(1) if shares_match else "0",
                        "market_value": value_match.group(1) if value_match else "0",
                        "change": None,
                        "price": None,
                        "sector": ""
                    })
                    stock_secids.append(_code_to_secid(stock_code))

        # 2. 批量获取股票实时行情
        if stock_secids:
            realtime = _get_stock_realtime(stock_secids)
            for h in holdings:
                rt = realtime.get(h["stock_code"], {})
                h["change"] = rt.get("change")
                h["price"] = rt.get("price")
                h["sector"] = rt.get("sector", "")

        # 3. 计算行业分布
        sector_map = {}
        for h in holdings:
            sector = h.get("sector", "") or "其他"
            pct = float(h.get("percent", 0))
            sector_map[sector] = sector_map.get(sector, 0) + pct

        sectors = [{"name": k, "percent": round(v, 2)} for k, v in sorted(sector_map.items(), key=lambda x: -x[1])]

        return {"holdings": holdings, "sectors": sectors}

    except Exception as e:
        return {"holdings": [], "sectors": []}


def get_fund_history(fund_code, days=30, start_date="", end_date=""):
    """
    获取基金历史净值

    参数:
        fund_code: 基金代码
        days: 获取天数（当未指定startDate时使用）
        start_date: 开始日期，格式 YYYY-MM-DD
        end_date: 结束日期，格式 YYYY-MM-DD

    返回:
        list: 历史净值列表
    """
    try:
        # 天天基金历史净值接口（API限制每页最多20条）
        url = "http://api.fund.eastmoney.com/f10/lsjz"
        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
            "Referer": "http://fund.eastmoney.com/"
        }

        history = []
        page = 1
        page_size = 20  # API限制每页最多20条
        max_pages = (days // page_size) + 2 if not start_date else 20  # 最多获取20页（约400条）

        while page <= max_pages:
            params = {
                "fundCode": fund_code,
                "pageIndex": page,
                "pageSize": page_size,
                "startDate": start_date,
                "endDate": end_date
            }

            response = requests.get(url, params=params, headers=headers, timeout=10)
            data = response.json()

            if not data.get("Data") or not data["Data"].get("LSJZList"):
                break

            items = data["Data"]["LSJZList"]
            if not items:
                break

            for item in items:
                history.append({
                    "date": item.get("FSRQ"),
                    "net_value": float(item.get("DWJZ", 0)),
                    "total_value": float(item.get("LJJZ", 0)),
                    "growth_rate": item.get("JZZZL", "0")
                })

            # 如果返回的数据少于page_size，说明已经是最后一页
            if len(items) < page_size:
                break

            page += 1

        return history

    except Exception as e:
        return []


if __name__ == "__main__":
    # 测试
    print("测试获取基金估值...")
    result = get_fund_valuation("110011")
    print(result)
