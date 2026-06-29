"""
基金估值系统 - Flask 后端
"""
from flask import Flask, jsonify, request
from flask_cors import CORS
from fund_api import get_fund_valuation, get_fund_list, search_fund, get_fund_history, get_fund_holdings
from database import (
    init_db, add_to_watchlist, remove_from_watchlist, get_watchlist,
    add_portfolio, update_portfolio, remove_portfolio, get_portfolio,
    add_alert, get_alerts, delete_alert
)

app = Flask(__name__)
CORS(app)  # 允许跨域

# 初始化数据库
init_db()


# ========== 基金数据接口 ==========

@app.route("/api/fund/<fund_code>", methods=["GET"])
def api_get_fund(fund_code):
    """获取单只基金估值"""
    result = get_fund_valuation(fund_code)
    return jsonify(result)


@app.route("/api/fund/list", methods=["GET"])
def api_get_fund_list():
    """获取热门基金列表"""
    funds = get_fund_list()
    return jsonify({"status": "success", "data": funds})


@app.route("/api/fund/search", methods=["GET"])
def api_search_fund():
    """搜索基金"""
    keyword = request.args.get("keyword", "")
    if not keyword:
        return jsonify({"status": "error", "message": "请输入搜索关键词"})

    results = search_fund(keyword)
    return jsonify({"status": "success", "data": results})


@app.route("/api/fund/history/<fund_code>", methods=["GET"])
def api_get_fund_history(fund_code):
    """获取基金历史净值"""
    days = request.args.get("days", 30, type=int)
    start_date = request.args.get("startDate", "")
    end_date = request.args.get("endDate", "")
    history = get_fund_history(fund_code, days, start_date, end_date)
    return jsonify({"status": "success", "data": history})


@app.route("/api/fund/holdings/<fund_code>", methods=["GET"])
def api_get_fund_holdings(fund_code):
    """获取基金十大重仓股 + 行业分布"""
    result = get_fund_holdings(fund_code)
    return jsonify({"status": "success", "data": result})


# ========== 自选基金接口 ==========

@app.route("/api/watchlist", methods=["GET"])
def api_get_watchlist():
    """获取自选基金列表"""
    watchlist = get_watchlist()
    return jsonify({"status": "success", "data": watchlist})


@app.route("/api/watchlist", methods=["POST"])
def api_add_watchlist():
    """添加基金到自选"""
    data = request.get_json()
    fund_code = data.get("fund_code")
    fund_name = data.get("fund_name", "")

    if not fund_code:
        return jsonify({"status": "error", "message": "基金代码不能为空"})

    success = add_to_watchlist(fund_code, fund_name)
    return jsonify({"status": "success" if success else "error"})


@app.route("/api/watchlist/<fund_code>", methods=["DELETE"])
def api_remove_watchlist(fund_code):
    """从自选中移除基金"""
    success = remove_from_watchlist(fund_code)
    return jsonify({"status": "success" if success else "error"})


# ========== 持仓管理接口 ==========

@app.route("/api/portfolio", methods=["GET"])
def api_get_portfolio():
    """获取持仓列表"""
    portfolio = get_portfolio()
    return jsonify({"status": "success", "data": portfolio})


@app.route("/api/portfolio", methods=["POST"])
def api_add_portfolio():
    """添加持仓"""
    data = request.get_json()
    fund_code = data.get("fund_code")
    fund_name = data.get("fund_name", "")
    shares = data.get("shares", 0)
    cost_price = data.get("cost_price", 0)

    if not fund_code or shares <= 0 or cost_price <= 0:
        return jsonify({"status": "error", "message": "参数不完整"})

    success = add_portfolio(fund_code, fund_name, shares, cost_price)
    return jsonify({"status": "success" if success else "error"})


@app.route("/api/portfolio/<fund_code>", methods=["PUT"])
def api_update_portfolio(fund_code):
    """更新持仓"""
    data = request.get_json()
    shares = data.get("shares", 0)
    cost_price = data.get("cost_price", 0)

    success = update_portfolio(fund_code, shares, cost_price)
    return jsonify({"status": "success" if success else "error"})


@app.route("/api/portfolio/<fund_code>", methods=["DELETE"])
def api_remove_portfolio(fund_code):
    """删除持仓"""
    success = remove_portfolio(fund_code)
    return jsonify({"status": "success" if success else "error"})


# ========== 涨跌提醒接口 ==========

@app.route("/api/alerts", methods=["GET"])
def api_get_alerts():
    """获取所有提醒"""
    alerts = get_alerts()
    return jsonify({"status": "success", "data": alerts})


@app.route("/api/alerts", methods=["POST"])
def api_add_alert():
    """添加涨跌提醒"""
    data = request.get_json()
    fund_code = data.get("fund_code")
    fund_name = data.get("fund_name", "")
    alert_type = data.get("alert_type")  # "up" 或 "down"
    threshold = data.get("threshold", 2)

    if not fund_code or alert_type not in ["up", "down"]:
        return jsonify({"status": "error", "message": "参数不完整"})

    success = add_alert(fund_code, fund_name, alert_type, threshold)
    return jsonify({"status": "success" if success else "error"})


@app.route("/api/alerts/<int:alert_id>", methods=["DELETE"])
def api_delete_alert(alert_id):
    """删除提醒"""
    success = delete_alert(alert_id)
    return jsonify({"status": "success" if success else "error"})


# ========== 启动服务 ==========

if __name__ == "__main__":
    print("=" * 50)
    print("基金估值系统启动中...")
    print("访问地址: http://localhost:5000")
    print("=" * 50)
    app.run(debug=True, host="0.0.0.0", port=5000)
