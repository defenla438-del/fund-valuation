"""
SQLite 数据库操作模块
"""
import sqlite3
import json
from datetime import datetime
import os

# 数据库路径
DB_PATH = os.path.join(os.path.dirname(__file__), "data", "fund.db")


def get_connection():
    """获取数据库连接"""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    """初始化数据库表"""
    conn = get_connection()
    cursor = conn.cursor()

    # 用户自选基金表
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS watchlist (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            fund_code TEXT NOT NULL,
            fund_name TEXT,
            add_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(fund_code)
        )
    """)

    # 用户持仓表
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS portfolio (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            fund_code TEXT NOT NULL,
            fund_name TEXT,
            shares REAL NOT NULL,
            cost_price REAL NOT NULL,
            add_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            update_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # 涨跌提醒设置表
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS alerts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            fund_code TEXT NOT NULL,
            fund_name TEXT,
            alert_type TEXT NOT NULL,
            threshold REAL NOT NULL,
            is_enabled INTEGER DEFAULT 1,
            created_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # 历史净值缓存表
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS history_cache (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            fund_code TEXT NOT NULL,
            date TEXT NOT NULL,
            net_value REAL,
            total_value REAL,
            growth_rate TEXT,
            cache_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(fund_code, date)
        )
    """)

    conn.commit()
    conn.close()


# 自选基金相关操作
def add_to_watchlist(fund_code, fund_name):
    """添加基金到自选"""
    conn = get_connection()
    try:
        conn.execute(
            "INSERT OR IGNORE INTO watchlist (fund_code, fund_name) VALUES (?, ?)",
            (fund_code, fund_name)
        )
        conn.commit()
        return True
    except Exception as e:
        print(f"添加自选失败: {e}")
        return False
    finally:
        conn.close()


def remove_from_watchlist(fund_code):
    """从自选中移除基金"""
    conn = get_connection()
    try:
        conn.execute("DELETE FROM watchlist WHERE fund_code = ?", (fund_code,))
        conn.commit()
        return True
    except Exception as e:
        print(f"移除自选失败: {e}")
        return False
    finally:
        conn.close()


def get_watchlist():
    """获取自选基金列表"""
    conn = get_connection()
    try:
        rows = conn.execute("SELECT fund_code, fund_name FROM watchlist ORDER BY add_time DESC").fetchall()
        return [{"fund_code": row["fund_code"], "fund_name": row["fund_name"]} for row in rows]
    finally:
        conn.close()


# 持仓相关操作
def add_portfolio(fund_code, fund_name, shares, cost_price):
    """添加持仓"""
    conn = get_connection()
    try:
        conn.execute(
            "INSERT INTO portfolio (fund_code, fund_name, shares, cost_price) VALUES (?, ?, ?, ?)",
            (fund_code, fund_name, shares, cost_price)
        )
        conn.commit()
        return True
    except Exception as e:
        print(f"添加持仓失败: {e}")
        return False
    finally:
        conn.close()


def update_portfolio(fund_code, shares, cost_price):
    """更新持仓"""
    conn = get_connection()
    try:
        conn.execute(
            "UPDATE portfolio SET shares = ?, cost_price = ?, update_time = CURRENT_TIMESTAMP WHERE fund_code = ?",
            (shares, cost_price, fund_code)
        )
        conn.commit()
        return True
    except Exception as e:
        print(f"更新持仓失败: {e}")
        return False
    finally:
        conn.close()


def remove_portfolio(fund_code):
    """删除持仓"""
    conn = get_connection()
    try:
        conn.execute("DELETE FROM portfolio WHERE fund_code = ?", (fund_code,))
        conn.commit()
        return True
    except Exception as e:
        print(f"删除持仓失败: {e}")
        return False
    finally:
        conn.close()


def get_portfolio():
    """获取持仓列表"""
    conn = get_connection()
    try:
        rows = conn.execute(
            "SELECT fund_code, fund_name, shares, cost_price FROM portfolio ORDER BY add_time DESC"
        ).fetchall()
        return [dict(row) for row in rows]
    finally:
        conn.close()


# 涨跌提醒相关操作
def add_alert(fund_code, fund_name, alert_type, threshold):
    """添加涨跌提醒"""
    conn = get_connection()
    try:
        conn.execute(
            "INSERT INTO alerts (fund_code, fund_name, alert_type, threshold) VALUES (?, ?, ?, ?)",
            (fund_code, fund_name, alert_type, threshold)
        )
        conn.commit()
        return True
    except Exception as e:
        print(f"添加提醒失败: {e}")
        return False
    finally:
        conn.close()


def get_alerts():
    """获取所有提醒"""
    conn = get_connection()
    try:
        rows = conn.execute("SELECT * FROM alerts ORDER BY created_time DESC").fetchall()
        return [dict(row) for row in rows]
    finally:
        conn.close()


def delete_alert(alert_id):
    """删除提醒"""
    conn = get_connection()
    try:
        conn.execute("DELETE FROM alerts WHERE id = ?", (alert_id,))
        conn.commit()
        return True
    except Exception as e:
        print(f"删除提醒失败: {e}")
        return False
    finally:
        conn.close()


# 初始化数据库
if __name__ == "__main__":
    init_db()
    print("数据库初始化完成")
