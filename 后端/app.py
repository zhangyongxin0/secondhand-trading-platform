from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
from datetime import datetime
import pyodbc
import hashlib
import re
import os
import json
import base64
import requests
import urllib.parse
from dotenv import load_dotenv
import time
import uuid
from werkzeug.utils import secure_filename

# 加载环境变量
load_dotenv()

app = Flask(__name__)
CORS(app)

# 配置
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB 最大文件大小
UPLOAD_FOLDER = 'uploads'
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'bmp', 'webp'}

# 创建上传目录
if not os.path.exists(UPLOAD_FOLDER):
    os.makedirs(UPLOAD_FOLDER)

# 数据库配置 - Windows 身份验证
DB_CONFIG = {
    'server': os.getenv('DB_SERVER', 'localhost'),
    'database': os.getenv('DB_NAME', 'CampusSecondHand'),
    'trusted_connection': os.getenv('DB_TRUSTED_CONNECTION', 'yes'),
    'driver': os.getenv('DB_DRIVER', 'ODBC Driver 17 for SQL Server')
}

# 百度AI配置
BAIDU_AI_CONFIG = {
    'API_KEY': os.getenv('BAIDU_AI_API_KEY', ''),
    'SECRET_KEY': os.getenv('BAIDU_AI_SECRET_KEY', '')
}

def get_db_connection():
    """获取数据库连接 - Windows 身份验证"""
    try:
        conn_str = (
            f"DRIVER={DB_CONFIG['driver']};"
            f"SERVER={DB_CONFIG['server']};"
            f"DATABASE={DB_CONFIG['database']};"
            f"Trusted_Connection={DB_CONFIG['trusted_connection']};"
        )
        conn = pyodbc.connect(conn_str)
        return conn
    except Exception as e:
        print(f"数据库连接失败: {e}")
        return None

def allowed_file(filename):
    """检查文件类型"""
    return '.' in filename and \
           filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def save_uploaded_file(file):
    """保存上传的文件"""
    if file and allowed_file(file.filename):
        filename = secure_filename(file.filename)
        # 添加时间戳防止重名
        unique_filename = f"{datetime.now().strftime('%Y%m%d_%H%M%S')}_{filename}"
        file_path = os.path.join(UPLOAD_FOLDER, unique_filename)
        file.save(file_path)
        return file_path
    return None

def init_db():
    """初始化数据库"""
    conn = get_db_connection()
    if conn:
        try:
            cursor = conn.cursor()
            
            # 检查用户表是否存在
            cursor.execute("""
                IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='users' AND xtype='U')
                CREATE TABLE users (
                    user_id INT IDENTITY(1,1) PRIMARY KEY,
                    student_id VARCHAR(20) UNIQUE NOT NULL,
                    password VARCHAR(255) NOT NULL,
                    name NVARCHAR(50) NOT NULL,
                    college NVARCHAR(100),
                    major NVARCHAR(100),
                    email VARCHAR(100),
                    phone VARCHAR(20),
                    avatar NVARCHAR(255),
                    created_time DATETIME2 DEFAULT GETDATE(),
                    updated_time DATETIME2 DEFAULT GETDATE()
                )
            """)
            
            # 检查分类表是否存在
            cursor.execute("""
                IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='categories' AND xtype='U')
                CREATE TABLE categories (
                    category_id INT IDENTITY(1,1) PRIMARY KEY,
                    category_name NVARCHAR(50) UNIQUE NOT NULL,
                    parent_id INT NULL,
                    description NVARCHAR(255),
                    created_time DATETIME2 DEFAULT GETDATE()
                )
            """)
            
            # 检查商品表是否存在
            cursor.execute("""
                IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='products' AND xtype='U')
                CREATE TABLE products (
                    product_id INT IDENTITY(1,1) PRIMARY KEY,
                    seller_id INT NOT NULL,
                    title NVARCHAR(200) NOT NULL,
                    description NVARCHAR(MAX),
                    price DECIMAL(10,2) NOT NULL,
                    category_id INT,
                    condition NVARCHAR(20),
                    status NVARCHAR(20) DEFAULT N'已发布',
                    images NVARCHAR(MAX),
                    created_time DATETIME2 DEFAULT GETDATE(),
                    updated_time DATETIME2 DEFAULT GETDATE()
                )
            """)
            
            # 检查收藏表是否存在
            cursor.execute("""
                IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='favorites' AND xtype='U')
                CREATE TABLE favorites (
                    favorite_id INT IDENTITY(1,1) PRIMARY KEY,
                    user_id INT NOT NULL,
                    product_id INT NOT NULL,
                    created_time DATETIME2 DEFAULT GETDATE(),
                    UNIQUE(user_id, product_id)
                )
            """)
            
            # 检查评论表是否存在
            cursor.execute("""
                IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='comments' AND xtype='U')
                CREATE TABLE comments (
                    comment_id INT IDENTITY(1,1) PRIMARY KEY,
                    user_id INT NOT NULL,
                    product_id INT NOT NULL,
                    content NVARCHAR(500) NOT NULL,
                    parent_id INT NULL,
                    status NVARCHAR(20) DEFAULT N'正常',
                    created_time DATETIME2 DEFAULT GETDATE()
                )
            """)
            
            # 检查搜索关键词表是否存在
            cursor.execute("""
                IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='search_keywords' AND xtype='U')
                CREATE TABLE search_keywords (
                    keyword_id INT IDENTITY(1,1) PRIMARY KEY,
                    keyword NVARCHAR(100) NOT NULL,
                    search_count INT DEFAULT 1,
                    last_searched DATETIME2 DEFAULT GETDATE(),
                    created_time DATETIME2 DEFAULT GETDATE()
                )
            """)
            
            # 检查AI商品数据库表是否存在
            cursor.execute("""
                IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='ai_product_database' AND xtype='U')
                CREATE TABLE ai_product_database (
                    product_id INT IDENTITY(1,1) PRIMARY KEY,
                    product_name NVARCHAR(100) NOT NULL,
                    keywords NVARCHAR(500),
                    confidence FLOAT DEFAULT 0.8,
                    category_id INT,
                    category_name NVARCHAR(50),
                    is_active BIT DEFAULT 1,
                    created_time DATETIME2 DEFAULT GETDATE(),
                    updated_time DATETIME2 DEFAULT GETDATE()
                )
            """)
            
            # 检查图片搜索记录表是否存在
            cursor.execute("""
                IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='image_search_history' AND xtype='U')
                CREATE TABLE image_search_history (
                    search_id INT IDENTITY(1,1) PRIMARY KEY,
                    user_id INT NULL,
                    image_filename NVARCHAR(255),
                    recognition_result NVARCHAR(200),
                    confidence FLOAT,
                    search_keywords NVARCHAR(500),
                    result_count INT,
                    search_time DATETIME2 DEFAULT GETDATE(),
                    ip_address NVARCHAR(50)
                )
            """)
            
            # 插入默认分类数据
            cursor.execute("""
                IF NOT EXISTS (SELECT * FROM categories WHERE category_name = N'图书资料')
                INSERT INTO categories (category_name, description) VALUES
                (N'图书资料', N'教材、参考书、小说等'),
                (N'数码产品', N'手机、电脑、耳机等'),
                (N'生活用品', N'日常用品、家居用品等'),
                (N'服饰鞋包', N'衣服、鞋子、背包等'),
                (N'运动器材', N'体育用品、健身器材等'),
                (N'学习用品', N'文具、笔记本等'),
                (N'其他', N'其他商品')
            """)
            
            # 插入AI商品数据库默认数据
            cursor.execute("""
                IF NOT EXISTS (SELECT * FROM ai_product_database WHERE product_name = N'新视野大学英语')
                INSERT INTO ai_product_database (product_name, keywords, confidence, category_id, category_name) VALUES
                -- 图书资料
                (N'新视野大学英语', N'英语,english,新视野,大学英语', 0.95, 1, N'图书资料'),
                (N'C语言程序设计', N'c语言,程序设计,编程', 0.92, 1, N'图书资料'),
                (N'高等数学', N'高数,数学,高等数学', 0.90, 1, N'图书资料'),
                (N'考研政治', N'考研,政治', 0.88, 1, N'图书资料'),
                (N'四级词汇', N'四级,词汇,cet4', 0.85, 1, N'图书资料'),
                (N'六级真题', N'六级,cet6', 0.83, 1, N'图书资料'),
                (N'数据结构', N'数据结构,算法', 0.82, 1, N'图书资料'),
                (N'计算机组成原理', N'计算机,组成原理', 0.80, 1, N'图书资料'),
                
                -- 数码产品
                (N'笔记本电脑', N'电脑,笔记本,laptop,macbook', 0.88, 2, N'数码产品'),
                (N'智能手机', N'手机,iphone,华为,小米,oppo,vivo', 0.85, 2, N'数码产品'),
                (N'无线耳机', N'耳机,airpods,蓝牙耳机', 0.82, 2, N'数码产品'),
                (N'平板电脑', N'平板,ipad', 0.80, 2, N'数码产品'),
                (N'移动电源', N'充电宝,移动电源', 0.75, 2, N'数码产品'),
                (N'U盘', N'u盘,usb', 0.72, 2, N'数码产品'),
                (N'键盘', N'键盘,keyboard', 0.70, 2, N'数码产品'),
                (N'鼠标', N'鼠标,mouse', 0.68, 2, N'数码产品'),
                
                -- 运动器材
                (N'篮球', N'篮球', 0.80, 5, N'运动器材'),
                (N'羽毛球拍', N'羽毛球,球拍', 0.78, 5, N'运动器材'),
                (N'跑步鞋', N'跑鞋,运动鞋', 0.76, 5, N'运动器材'),
                (N'瑜伽垫', N'瑜伽,瑜伽垫', 0.72, 5, N'运动器材'),
                (N'足球', N'足球', 0.70, 5, N'运动器材'),
                (N'乒乓球拍', N'乒乓球,球拍', 0.68, 5, N'运动器材'),
                (N'跳绳', N'跳绳', 0.65, 5, N'运动器材'),
                
                -- 生活用品
                (N'保温杯', N'水杯,保温杯,杯子', 0.75, 3, N'生活用品'),
                (N'台灯', N'台灯,灯', 0.73, 3, N'生活用品'),
                (N'收纳箱', N'收纳,箱子', 0.70, 3, N'生活用品'),
                (N'吹风机', N'吹风,吹风机', 0.68, 3, N'生活用品'),
                (N'衣架', N'衣架', 0.65, 3, N'生活用品'),
                (N'镜子', N'镜子', 0.63, 3, N'生活用品'),
                (N'床上桌', N'床上桌,小桌子', 0.60, 3, N'生活用品'),
                
                -- 学习用品
                (N'文具套装', N'文具,笔袋,文具盒', 0.72, 3, N'学习用品'),
                (N'计算器', N'计算器', 0.70, 3, N'学习用品'),
                (N'笔记本', N'本子,记事本', 0.65, 3, N'学习用品'),
                (N'钢笔', N'钢笔,笔', 0.63, 3, N'学习用品'),
                (N'铅笔', N'铅笔', 0.60, 3, N'学习用品'),
                (N'橡皮', N'橡皮', 0.58, 3, N'学习用品'),
                (N'尺子', N'尺子,直尺', 0.55, 3, N'学习用品'),
                
                -- 服饰鞋包
                (N'双肩背包', N'背包,书包,双肩包', 0.85, 4, N'服饰鞋包'),
                (N'单肩包', N'单肩包,斜挎包', 0.80, 4, N'服饰鞋包'),
                (N'运动鞋', N'运动鞋,跑鞋,球鞋', 0.82, 4, N'服饰鞋包'),
                (N'休闲鞋', N'休闲鞋,板鞋', 0.78, 4, N'服饰鞋包'),
                (N'卫衣', N'卫衣,运动服', 0.75, 4, N'服饰鞋包'),
                (N'牛仔裤', N'牛仔裤,裤子', 0.73, 4, N'服饰鞋包'),
                (N'T恤', N't恤,短袖', 0.70, 4, N'服饰鞋包'),
                (N'外套', N'外套,夹克', 0.68, 4, N'服饰鞋包')
            """)
            
            conn.commit()
            cursor.close()
            print("✅ 数据库表检查完成")
            
        except Exception as e:
            print(f"数据库表检查失败: {e}")
        
        conn.close()
    else:
        print("❌ SQL Server 数据库连接失败")

# ==================== 评论模块 ====================

@app.route('/api/comment/publish', methods=['POST'])
def publish_comment():
    """发布评论接口 - 显示真实用户信息"""
    data = request.json
    
    print(f"💬 发布评论请求: {data}")
    
    # 参数验证
    required_fields = ['user_id', 'product_id', 'content']
    for field in required_fields:
        if not data.get(field):
            return jsonify({
                "success": False,
                "message": f"缺少必要字段: {field}"
            }), 400
    
    user_id = data.get('user_id')
    product_id = data.get('product_id')
    content = data.get('content').strip()
    parent_id = data.get('parent_id')
    
    # 内容验证
    if not content:
        return jsonify({
            "success": False,
            "message": "评论内容不能为空"
        }), 400
    
    if len(content) > 500:
        return jsonify({
            "success": False,
            "message": "评论内容不能超过500字"
        }), 400
    
    conn = get_db_connection()
    if not conn:
        return jsonify({
            "success": False,
            "message": "数据库连接失败"
        }), 500
    
    cursor = conn.cursor()
    
    try:
        # 验证用户是否存在
        cursor.execute('SELECT user_id, name, student_id FROM users WHERE user_id = ?', (user_id,))
        user = cursor.fetchone()
        if not user:
            return jsonify({
                "success": False,
                "message": "用户不存在"
            }), 404
        
        # 验证商品是否存在
        cursor.execute('SELECT product_id, title FROM products WHERE product_id = ?', (product_id,))
        product = cursor.fetchone()
        if not product:
            return jsonify({
                "success": False,
                "message": "商品不存在"
            }), 404
        
        # 如果是对评论的回复，验证父评论是否存在
        if parent_id:
            cursor.execute('SELECT comment_id FROM comments WHERE comment_id = ? AND product_id = ?', 
                          (parent_id, product_id))
            parent_comment = cursor.fetchone()
            if not parent_comment:
                return jsonify({
                    "success": False,
                    "message": "回复的评论不存在"
                }), 404
        
        # 插入评论数据
        cursor.execute('''
            INSERT INTO comments (user_id, product_id, content, parent_id)
            OUTPUT INSERTED.comment_id
            VALUES (?, ?, ?, ?)
        ''', (user_id, product_id, content, parent_id))
        
        comment_id = cursor.fetchone()[0]
        conn.commit()
        
        print(f"✅ 评论发布成功! 评论ID: {comment_id}, 用户: {user[1]}")
        
        # 返回包含用户信息的评论数据
        comment_data = {
            "comment_id": comment_id,
            "user_id": user_id,
            "user_name": user[1],  # 真实姓名
            "student_id": user[2],  # 学号
            "product_id": product_id,
            "content": content,
            "parent_id": parent_id,
            "created_time": datetime.now().isoformat(),
            "user_avatar": None  # 可以后续添加头像字段
        }
        
        return jsonify({
            "success": True,
            "comment": comment_data,
            "message": "评论发布成功！"
        })
        
    except Exception as e:
        conn.rollback()
        print(f"❌ 评论发布失败: {str(e)}")
        return jsonify({
            "success": False,
            "message": f"评论发布失败: {str(e)}"
        }), 500
    finally:
        cursor.close()
        conn.close()

@app.route('/api/product/<int:product_id>/comments', methods=['GET'])
def get_product_comments(product_id):
    """获取商品评论列表 - 显示真实用户信息"""
    page = request.args.get('page', 1, type=int)
    page_size = request.args.get('page_size', 10, type=int)
    
    conn = get_db_connection()
    if not conn:
        return jsonify({
            "success": False,
            "message": "数据库连接失败"
        }), 500
    
    cursor = conn.cursor()
    
    try:
        # 验证商品是否存在
        cursor.execute('SELECT product_id, title FROM products WHERE product_id = ?', (product_id,))
        product = cursor.fetchone()
        if not product:
            return jsonify({
                "success": False,
                "message": "商品不存在"
            }), 404
        
        # 查询评论总数
        cursor.execute('SELECT COUNT(*) FROM comments WHERE product_id = ? AND status = N\'正常\'', (product_id,))
        total_count = cursor.fetchone()[0]
        
        # 查询评论列表（包含用户信息）
        offset = (page - 1) * page_size
        cursor.execute('''
            SELECT c.comment_id, c.user_id, c.product_id, c.content, c.parent_id, 
                   c.status, c.created_time,
                   u.name as user_name, u.student_id, u.college, u.avatar
            FROM comments c
            LEFT JOIN users u ON c.user_id = u.user_id
            WHERE c.product_id = ? AND c.status = N'正常'
            ORDER BY c.created_time DESC
            OFFSET ? ROWS FETCH NEXT ? ROWS ONLY
        ''', (product_id, offset, page_size))
        
        comments = cursor.fetchall()
        
        # 格式化评论数据
        comment_list = []
        for comment in comments:
            comment_data = {
                "comment_id": comment[0],
                "user_id": comment[1],
                "product_id": comment[2],
                "content": comment[3],
                "parent_id": comment[4],
                "status": comment[5],
                "created_time": comment[6].isoformat() if comment[6] else None,
                "user_info": {
                    "user_name": comment[7],  # 真实姓名
                    "student_id": comment[8],  # 学号
                    "college": comment[9],     # 学院
                    "avatar": comment[10]      # 头像
                }
            }
            comment_list.append(comment_data)
        
        return jsonify({
            "success": True,
            "comments": comment_list,
            "total_count": total_count,
            "total_pages": (total_count + page_size - 1) // page_size,
            "current_page": page,
            "product_id": product_id
        })
        
    except Exception as e:
        return jsonify({
            "success": False,
            "message": f"获取评论失败: {str(e)}"
        }), 500
    finally:
        cursor.close()
        conn.close()

@app.route('/api/comment/<int:comment_id>', methods=['DELETE'])
def delete_comment(comment_id):
    """删除评论接口"""
    data = request.json
    user_id = data.get('user_id')
    
    if not user_id:
        return jsonify({
            "success": False,
            "message": "用户ID不能为空"
        }), 400
    
    conn = get_db_connection()
    if not conn:
        return jsonify({
            "success": False,
            "message": "数据库连接失败"
        }), 500
    
    cursor = conn.cursor()
    
    try:
        # 验证评论是否存在且属于该用户
        cursor.execute('''
            SELECT user_id FROM comments 
            WHERE comment_id = ? AND status = N'正常'
        ''', (comment_id,))
        
        comment = cursor.fetchone()
        if not comment:
            return jsonify({
                "success": False,
                "message": "评论不存在"
            }), 404
        
        if comment[0] != user_id:
            return jsonify({
                "success": False,
                "message": "无权删除此评论"
            }), 403
        
        # 软删除评论（更新状态）
        cursor.execute('''
            UPDATE comments 
            SET status = N'已删除' 
            WHERE comment_id = ?
        ''', (comment_id,))
        
        conn.commit()
        
        return jsonify({
            "success": True,
            "message": "评论删除成功"
        })
        
    except Exception as e:
        conn.rollback()
        return jsonify({
            "success": False,
            "message": f"删除评论失败: {str(e)}"
        }), 500
    finally:
        cursor.close()
        conn.close()

@app.route('/api/user/<int:user_id>/comments', methods=['GET'])
def get_user_comments(user_id):
    """获取用户的所有评论"""
    page = request.args.get('page', 1, type=int)
    page_size = request.args.get('page_size', 10, type=int)
    
    conn = get_db_connection()
    if not conn:
        return jsonify({
            "success": False,
            "message": "数据库连接失败"
        }), 500
    
    cursor = conn.cursor()
    
    try:
        # 验证用户是否存在
        cursor.execute('SELECT user_id FROM users WHERE user_id = ?', (user_id,))
        user = cursor.fetchone()
        if not user:
            return jsonify({
                "success": False,
                "message": "用户不存在"
            }), 404
        
        # 查询评论总数
        cursor.execute('SELECT COUNT(*) FROM comments WHERE user_id = ? AND status = N\'正常\'', (user_id,))
        total_count = cursor.fetchone()[0]
        
        # 查询评论列表（包含商品信息）
        offset = (page - 1) * page_size
        cursor.execute('''
            SELECT c.comment_id, c.product_id, c.content, c.parent_id, 
                   c.created_time,
                   p.title as product_title, p.price, p.images
            FROM comments c
            LEFT JOIN products p ON c.product_id = p.product_id
            WHERE c.user_id = ? AND c.status = N'正常'
            ORDER BY c.created_time DESC
            OFFSET ? ROWS FETCH NEXT ? ROWS ONLY
        ''', (user_id, offset, page_size))
        
        comments = cursor.fetchall()
        
        # 格式化评论数据
        comment_list = []
        for comment in comments:
            comment_data = {
                "comment_id": comment[0],
                "product_id": comment[1],
                "content": comment[2],
                "parent_id": comment[3],
                "created_time": comment[4].isoformat() if comment[4] else None,
                "product_info": {
                    "title": comment[5],
                    "price": float(comment[6]) if comment[6] else 0,
                    "images": json.loads(comment[7]) if comment[7] else []
                }
            }
            comment_list.append(comment_data)
        
        return jsonify({
            "success": True,
            "comments": comment_list,
            "total_count": total_count,
            "total_pages": (total_count + page_size - 1) // page_size,
            "current_page": page,
            "user_id": user_id
        })
        
    except Exception as e:
        return jsonify({
            "success": False,
            "message": f"获取用户评论失败: {str(e)}"
        }), 500
    finally:
        cursor.close()
        conn.close()

# ==================== 图片搜索相关接口 ====================

@app.route('/api/search/image', methods=['POST'])
def image_search():
    """图片搜索接口 - 完整实现"""
    try:
        start_time = time.time()
        
        # 检查是否有文件上传
        if 'image' not in request.files:
            return jsonify({
                "success": False,
                "message": "请上传图片文件"
            }), 400
        
        image_file = request.files['image']
        user_id = request.form.get('user_id')
        
        # 检查文件是否选择
        if image_file.filename == '':
            return jsonify({
                "success": False,
                "message": "未选择文件"
            }), 400
        
        # 检查文件类型
        if not allowed_file(image_file.filename):
            return jsonify({
                "success": False,
                "message": "不支持的文件类型，请上传图片文件 (PNG, JPG, JPEG, GIF, BMP, WEBP)"
            }), 400
        
        print(f"🖼️ 收到图片搜索请求: {image_file.filename}, 用户ID: {user_id}")
        
        # 保存上传的文件
        saved_file_path = save_uploaded_file(image_file)
        if not saved_file_path:
            return jsonify({
                "success": False,
                "message": "文件保存失败"
            }), 500
        
        # 1. 使用百度AI进行图片识别
        recognition_result = None
        try:
            # 获取百度AI访问令牌
            token_url = "https://aip.baidubce.com/oauth/2.0/token"
            token_params = {
                'grant_type': 'client_credentials',
                'client_id': BAIDU_AI_CONFIG['API_KEY'],
                'client_secret': BAIDU_AI_CONFIG['SECRET_KEY']
            }
            
            token_response = requests.post(token_url, params=token_params, timeout=10)
            token_data = token_response.json()
            
            if 'access_token' not in token_data:
                raise Exception(f"获取AI令牌失败: {token_data.get('error_description', '未知错误')}")
            
            access_token = token_data['access_token']
            
            # 读取图片并转换为base64
            with open(saved_file_path, 'rb') as f:
                image_data = f.read()
                image_base64 = base64.b64encode(image_data).decode('utf-8')
            
            # 调用百度AI通用物体识别
            recognize_url = "https://aip.baidubce.com/rest/2.0/image-classify/v2/advanced_general"
            headers = {'Content-Type': 'application/x-www-form-urlencoded'}
            payload = f"image={urllib.parse.quote(image_base64)}"
            
            recognize_response = requests.post(
                recognize_url,
                params={'access_token': access_token},
                data=payload,
                headers=headers,
                timeout=30
            )
            
            ai_result = recognize_response.json()
            
            if 'error_code' in ai_result:
                raise Exception(f"AI识别失败: {ai_result.get('error_msg', '未知错误')}")
            
            # 解析识别结果
            if ai_result.get('result') and len(ai_result['result']) > 0:
                best_match = ai_result['result'][0]
                recognition_result = {
                    'product_name': best_match.get('keyword', '未知商品'),
                    'confidence': best_match.get('score', 0.5),
                    'root': best_match.get('root', ''),
                    'all_results': ai_result['result'][:5]  # 前5个结果
                }
            else:
                recognition_result = {
                    'product_name': '未识别到商品',
                    'confidence': 0.1,
                    'root': '',
                    'all_results': []
                }
                
        except Exception as ai_error:
            print(f"AI识别失败: {ai_error}")
            # AI识别失败时使用基于文件名的简单识别
            filename = image_file.filename.lower()
            recognition_result = {
                'product_name': '图片商品',
                'confidence': 0.3,
                'root': 'general',
                'all_results': [{'keyword': '商品', 'score': 0.3}],
                'fallback': True
            }
        
        # 2. 基于识别结果搜索商品
        search_keyword = recognition_result['product_name']
        conn = get_db_connection()
        if not conn:
            return jsonify({
                "success": False,
                "message": "数据库连接失败"
            }), 500
        
        cursor = conn.cursor()
        
        try:
            # 记录搜索关键词
            cursor.execute('''
                MERGE search_keywords AS target
                USING (SELECT ? AS keyword) AS source
                ON target.keyword = source.keyword
                WHEN MATCHED THEN
                    UPDATE SET search_count = search_count + 1, last_searched = GETDATE()
                WHEN NOT MATCHED THEN
                    INSERT (keyword, search_count, last_searched) VALUES (source.keyword, 1, GETDATE());
            ''', (search_keyword,))
            
            # 记录图片搜索历史
            cursor.execute('''
                INSERT INTO image_search_history 
                (user_id, image_filename, recognition_result, confidence, search_keywords, result_count, ip_address)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            ''', (
                user_id if user_id else None,
                image_file.filename,
                recognition_result['product_name'],
                float(recognition_result['confidence']),
                search_keyword,
                0,  # 暂时设为0，后面更新
                request.remote_addr
            ))
            
            search_id = cursor.fetchval()
            
            # 搜索商品
            where_conditions = ["p.status = N'已发布'"]
            params = []
            
            # 使用识别结果作为关键词搜索
            if search_keyword and search_keyword != '未识别到商品':
                where_conditions.append("(p.title LIKE ? OR p.description LIKE ? OR c.category_name LIKE ?)")
                params.extend([f'%{search_keyword}%', f'%{search_keyword}%', f'%{search_keyword}%'])
            
            where_clause = " AND ".join(where_conditions)
            
            # 查询商品总数
            count_query = f"SELECT COUNT(*) FROM products p LEFT JOIN categories c ON p.category_id = c.category_id WHERE {where_clause}"
            cursor.execute(count_query, params)
            total_count = cursor.fetchone()[0]
            
            # 查询商品列表
            cursor.execute(f'''
                SELECT p.product_id, p.seller_id, p.title, p.description, p.price, 
                       p.category_id, p.condition, p.status, p.images, p.created_time,
                       u.name as seller_name, u.student_id as seller_student_id,
                       c.category_name
                FROM products p
                LEFT JOIN users u ON p.seller_id = u.user_id
                LEFT JOIN categories c ON p.category_id = c.category_id
                WHERE {where_clause}
                ORDER BY p.created_time DESC
            ''', params)
            
            products = cursor.fetchall()
            
            # 格式化返回数据
            product_list = []
            for product in products:
                product_list.append({
                    "product_id": product[0],
                    "seller_id": product[1],
                    "title": product[2],
                    "description": product[3],
                    "price": float(product[4]),
                    "category_id": product[5],
                    "condition": product[6],
                    "status": product[7],
                    "images": json.loads(product[8]) if product[8] else [],
                    "created_time": product[9].isoformat() if product[9] else None,
                    "seller_name": product[10],
                    "seller_student_id": product[11],
                    "category_name": product[12]
                })
            
            # 更新搜索结果数量
            cursor.execute('''
                UPDATE image_search_history 
                SET result_count = ? 
                WHERE search_id = ?
            ''', (len(product_list), search_id))
            
            conn.commit()
            
            search_time = round(time.time() - start_time, 2)
            
            response_data = {
                "success": True,
                "products": product_list,
                "total_count": total_count,
                "search_time": search_time,
                "search_keyword": search_keyword,
                "recognition_result": recognition_result,
                "is_image_search": True,
                "search_id": search_id,
                "message": f"图片识别为: {recognition_result['product_name']} (置信度: {recognition_result['confidence']:.2f})，找到 {len(product_list)} 个相关商品"
            }
            
            print(f"✅ 图片搜索完成: {search_keyword}, 找到 {len(product_list)} 个商品, 耗时: {search_time}秒")
            
            return jsonify(response_data)
            
        except Exception as e:
            conn.rollback()
            raise e
        finally:
            cursor.close()
            conn.close()
        
    except Exception as e:
        print(f"❌ 图片搜索失败: {str(e)}")
        return jsonify({
            "success": False,
            "message": f"图片搜索失败: {str(e)}"
        }), 500

@app.route('/api/search/image/history', methods=['GET'])
def get_image_search_history():
    """获取图片搜索历史"""
    user_id = request.args.get('user_id')
    limit = request.args.get('limit', 10, type=int)
    
    conn = get_db_connection()
    if not conn:
        return jsonify({
            "success": False,
            "message": "数据库连接失败"
        }), 500
    
    cursor = conn.cursor()
    
    try:
        if user_id:
            cursor.execute('''
                SELECT search_id, image_filename, recognition_result, confidence, 
                       search_keywords, result_count, search_time
                FROM image_search_history 
                WHERE user_id = ?
                ORDER BY search_time DESC
                OFFSET 0 ROWS FETCH NEXT ? ROWS ONLY
            ''', (user_id, limit))
        else:
            cursor.execute('''
                SELECT search_id, image_filename, recognition_result, confidence, 
                       search_keywords, result_count, search_time
                FROM image_search_history 
                ORDER BY search_time DESC
                OFFSET 0 ROWS FETCH NEXT ? ROWS ONLY
            ''', (limit,))
        
        history_records = cursor.fetchall()
        
        history_list = []
        for record in history_records:
            history_list.append({
                "search_id": record[0],
                "image_filename": record[1],
                "recognition_result": record[2],
                "confidence": float(record[3]),
                "search_keywords": record[4],
                "result_count": record[5],
                "search_time": record[6].isoformat() if record[6] else None
            })
        
        return jsonify({
            "success": True,
            "history": history_list,
            "count": len(history_list)
        })
        
    except Exception as e:
        return jsonify({
            "success": False,
            "message": f"获取搜索历史失败: {str(e)}"
        }), 500
    finally:
        cursor.close()
        conn.close()

@app.route('/api/search/suggestions', methods=['GET'])
def get_search_suggestions():
    """获取搜索建议"""
    keyword = request.args.get('keyword', '')
    
    if not keyword or len(keyword) < 2:
        return jsonify({
            "success": True,
            "suggestions": []
        })
    
    conn = get_db_connection()
    if not conn:
        return jsonify({
            "success": False,
            "message": "数据库连接失败"
        }), 500
    
    cursor = conn.cursor()
    
    try:
        # 从搜索历史中获取建议
        cursor.execute('''
            SELECT DISTINCT keyword 
            FROM search_keywords 
            WHERE keyword LIKE ? 
            ORDER BY search_count DESC, last_searched DESC
            OFFSET 0 ROWS FETCH NEXT 10 ROWS ONLY
        ''', [f'%{keyword}%'])
        
        suggestions = [row[0] for row in cursor.fetchall()]
        
        # 如果没有找到建议，生成一些默认建议
        if not suggestions:
            default_suggestions = [
                f"{keyword} 教材",
                f"{keyword} 二手",
                f"{keyword} 便宜",
                f"{keyword} 新品",
                f"{keyword} 校园版"
            ]
            suggestions = default_suggestions
        
        return jsonify({
            "success": True,
            "suggestions": suggestions
        })
        
    except Exception as e:
        return jsonify({
            "success": False,
            "message": f"获取搜索建议失败: {str(e)}"
        }), 500
    finally:
        cursor.close()
        conn.close()

@app.route('/api/search/recommend', methods=['GET'])
def get_recommendations():
    """获取热门搜索推荐"""
    limit = request.args.get('limit', 6, type=int)
    
    conn = get_db_connection()
    if not conn:
        return jsonify({
            "success": False,
            "message": "数据库连接失败"
        }), 500
    
    cursor = conn.cursor()
    
    try:
        cursor.execute('''
            SELECT keyword, search_count
            FROM search_keywords 
            ORDER BY search_count DESC, last_searched DESC
            OFFSET 0 ROWS FETCH NEXT ? ROWS ONLY
        ''', (limit,))
        
        keywords = [row[0] for row in cursor.fetchall()]
        
        # 如果搜索记录不足，使用默认推荐
        if len(keywords) < limit:
            default_keywords = ['教材', '手机', '电脑', '自行车', '耳机', '课本']
            keywords.extend(default_keywords[:limit - len(keywords)])
        
        return jsonify({
            "success": True,
            "keywords": keywords
        })
        
    except Exception as e:
        return jsonify({
            "success": False,
            "message": f"获取推荐失败: {str(e)}"
        }), 500
    finally:
        cursor.close()
        conn.close()

# ==================== AI商品数据库接口 ====================

@app.route('/api/ai-products/search', methods=['GET'])
def search_ai_products():
    """搜索AI商品数据库"""
    keyword = request.args.get('keyword', '')
    
    if not keyword:
        return jsonify({
            "success": False,
            "message": "搜索关键词不能为空"
        }), 400
    
    conn = get_db_connection()
    if not conn:
        return jsonify({
            "success": False,
            "message": "数据库连接失败"
        }), 500
    
    cursor = conn.cursor()
    
    try:
        # 使用LIKE搜索关键词
        search_query = '''
            SELECT product_id, product_name, keywords, confidence, category_id, category_name
            FROM ai_product_database 
            WHERE is_active = 1 AND keywords LIKE ?
            ORDER BY confidence DESC
        '''
        cursor.execute(search_query, [f'%{keyword}%'])
        
        products = cursor.fetchall()
        
        product_list = []
        for product in products:
            product_list.append({
                "product_id": product[0],
                "product_name": product[1],
                "keywords": product[2].split(',') if product[2] else [],
                "confidence": float(product[3]),
                "category_id": product[4],
                "category_name": product[5]
            })
        
        return jsonify({
            "success": True,
            "products": product_list,
            "count": len(product_list),
            "keyword": keyword
        })
        
    except Exception as e:
        return jsonify({
            "success": False,
            "message": f"搜索失败: {str(e)}"
        }), 500
    finally:
        cursor.close()
        conn.close()

@app.route('/api/ai-products/all', methods=['GET'])
def get_all_ai_products():
    """获取所有AI商品数据"""
    conn = get_db_connection()
    if not conn:
        return jsonify({
            "success": False,
            "message": "数据库连接失败"
        }), 500
    
    cursor = conn.cursor()
    
    try:
        cursor.execute('''
            SELECT product_id, product_name, keywords, confidence, category_id, category_name
            FROM ai_product_database 
            WHERE is_active = 1
            ORDER BY category_id, confidence DESC
        ''')
        
        products = cursor.fetchall()
        
        # 按分类分组
        products_by_category = {}
        for product in products:
            category_name = product[5]
            if category_name not in products_by_category:
                products_by_category[category_name] = []
            
            products_by_category[category_name].append({
                "product_id": product[0],
                "product_name": product[1],
                "keywords": product[2].split(',') if product[2] else [],
                "confidence": float(product[3]),
                "category_id": product[4]
            })
        
        return jsonify({
            "success": True,
            "products_by_category": products_by_category,
            "total_count": len(products)
        })
        
    except Exception as e:
        return jsonify({
            "success": False,
            "message": f"获取商品数据失败: {str(e)}"
        }), 500
    finally:
        cursor.close()
        conn.close()

@app.route('/api/ai-products/match', methods=['POST'])
def match_ai_product():
    """智能匹配商品"""
    data = request.json
    search_text = data.get('search_text', '')
    
    if not search_text:
        return jsonify({
            "success": False,
            "message": "搜索文本不能为空"
        }), 400
    
    conn = get_db_connection()
    if not conn:
        return jsonify({
            "success": False,
            "message": "数据库连接失败"
        }), 500
    
    cursor = conn.cursor()
    
    try:
        # 智能匹配：检查每个关键词
        search_text_lower = search_text.lower()
        best_match = None
        best_score = 0
        
        cursor.execute('''
            SELECT product_id, product_name, keywords, confidence, category_id, category_name
            FROM ai_product_database 
            WHERE is_active = 1
        ''')
        
        all_products = cursor.fetchall()
        
        for product in all_products:
            product_name = product[1]
            keywords = product[2]
            
            # 计算匹配分数
            score = 0
            
            # 检查产品名称匹配
            if product_name.lower() in search_text_lower:
                score += 0.5
            
            # 检查关键词匹配
            if keywords:
                keyword_list = [k.strip().lower() for k in keywords.split(',')]
                for keyword in keyword_list:
                    if keyword in search_text_lower:
                        score += 0.3
                        break
            
            # 如果匹配分数高于当前最佳，更新最佳匹配
            if score > best_score:
                best_score = score
                best_match = {
                    "product_id": product[0],
                    "product_name": product[1],
                    "keywords": keyword_list,
                    "confidence": float(product[3]) * (0.5 + best_score), # 调整置信度
                    "category_id": product[4],
                    "category_name": product[5],
                    "match_score": best_score
                }
        
        if best_match and best_score > 0.3:  # 设置匹配阈值
            return jsonify({
                "success": True,
                "matched_product": best_match,
                "match_type": "intelligent"
            })
        else:
            return jsonify({
                "success": False,
                "message": "未找到匹配的商品"
            })
        
    except Exception as e:
        return jsonify({
            "success": False,
            "message": f"匹配失败: {str(e)}"
        }), 500
    finally:
        cursor.close()
        conn.close()

@app.route('/api/ai-products/category/<int:category_id>', methods=['GET'])
def get_ai_products_by_category(category_id):
    """根据分类获取AI商品"""
    conn = get_db_connection()
    if not conn:
        return jsonify({
            "success": False,
            "message": "数据库连接失败"
        }), 500
    
    cursor = conn.cursor()
    
    try:
        cursor.execute('''
            SELECT product_id, product_name, keywords, confidence, category_id, category_name
            FROM ai_product_database 
            WHERE is_active = 1 AND category_id = ?
            ORDER BY confidence DESC
        ''', (category_id,))
        
        products = cursor.fetchall()
        
        product_list = []
        for product in products:
            product_list.append({
                "product_id": product[0],
                "product_name": product[1],
                "keywords": product[2].split(',') if product[2] else [],
                "confidence": float(product[3]),
                "category_id": product[4],
                "category_name": product[5]
            })
        
        return jsonify({
            "success": True,
            "products": product_list,
            "category_id": category_id,
            "count": len(product_list)
        })
        
    except Exception as e:
        return jsonify({
            "success": False,
            "message": f"获取分类商品失败: {str(e)}"
        }), 500
    finally:
        cursor.close()
        conn.close()

@app.route('/api/ai-products/random', methods=['GET'])
def get_random_ai_products():
    """获取随机AI商品（用于测试）"""
    count = request.args.get('count', 5, type=int)
    
    conn = get_db_connection()
    if not conn:
        return jsonify({
            "success": False,
            "message": "数据库连接失败"
        }), 500
    
    cursor = conn.cursor()
    
    try:
        cursor.execute(f'''
            SELECT TOP {count} product_id, product_name, keywords, confidence, category_id, category_name
            FROM ai_product_database 
            WHERE is_active = 1
            ORDER BY NEWID()
        ''')
        
        products = cursor.fetchall()
        
        product_list = []
        for product in products:
            product_list.append({
                "product_id": product[0],
                "product_name": product[1],
                "keywords": product[2].split(',') if product[2] else [],
                "confidence": float(product[3]),
                "category_id": product[4],
                "category_name": product[5]
            })
        
        return jsonify({
            "success": True,
            "products": product_list,
            "count": len(product_list)
        })
        
    except Exception as e:
        return jsonify({
            "success": False,
            "message": f"获取随机商品失败: {str(e)}"
        }), 500
    finally:
        cursor.close()
        conn.close()

# ==================== 调试端点 ====================

@app.route('/api/debug/users', methods=['GET'])
def debug_users():
    """调试用：查看所有用户"""
    conn = get_db_connection()
    if not conn:
        return jsonify({"success": False, "message": "数据库连接失败"}), 500
    
    cursor = conn.cursor()
    
    try:
        cursor.execute('''
            SELECT user_id, student_id, name, college, major, email, phone, created_time
            FROM users ORDER BY created_time DESC
        ''')
        users = cursor.fetchall()
        
        user_list = []
        for user in users:
            user_list.append({
                "user_id": user[0],
                "student_id": user[1],
                "name": user[2],
                "college": user[3],
                "major": user[4],
                "email": user[5],
                "phone": user[6],
                "created_time": user[7].isoformat() if user[7] else None
            })
        
        return jsonify({
            "success": True,
            "users": user_list,
            "count": len(user_list)
        })
        
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500
    finally:
        cursor.close()
        conn.close()

@app.route('/api/debug/check-auth', methods=['GET'])
def check_auth():
    """检查认证状态"""
    # 从请求头获取token
    auth_header = request.headers.get('Authorization')
    token = request.args.get('token')
    
    return jsonify({
        "success": True,
        "auth_header": auth_header,
        "token_param": token,
        "message": "认证检查端点"
    })

@app.route('/api/debug/localstorage', methods=['GET'])
def debug_localstorage():
    """模拟前端localStorage状态"""
    return jsonify({
        "success": True,
        "localStorage_simulation": {
            "token": "需要在浏览器控制台查看实际值",
            "userInfo": "需要在浏览器控制台查看实际值"
        },
        "check_method": "在浏览器控制台运行: console.log('token:', localStorage.getItem('token')); console.log('userInfo:', localStorage.getItem('userInfo'))"
    })

# ==================== 数据库测试路由 ====================

@app.route('/api/db/test', methods=['GET'])
def test_db():
    """测试数据库连接"""
    conn = get_db_connection()
    if conn:
        try:
            cursor = conn.cursor()
            cursor.execute("SELECT @@VERSION as version")
            version = cursor.fetchone()[0]
            
            cursor.close()
            conn.close()
            
            return jsonify({
                "success": True,
                "message": "SQL Server 数据库连接正常",
                "version": version
            })
        except Exception as e:
            return jsonify({
                "success": False,
                "message": f"数据库查询失败: {str(e)}"
            }), 500
    else:
        return jsonify({
            "success": False,
            "message": "SQL Server 数据库连接失败"
        }), 500

# ==================== 百度AI代理路由 ====================

@app.route('/api/baidu-ai/token', methods=['POST'])
def get_baidu_ai_token():
    """百度AI获取访问令牌代理接口"""
    try:
        print("正在获取百度AI访问令牌...")
        
        # 调用百度AI获取token的接口
        url = "https://aip.baidubce.com/oauth/2.0/token"
        params = {
            'grant_type': 'client_credentials',
            'client_id': BAIDU_AI_CONFIG['API_KEY'],
            'client_secret': BAIDU_AI_CONFIG['SECRET_KEY']
        }
        
        response = requests.post(url, params=params, timeout=10)
        data = response.json()
        
        print("百度AI Token 响应:", data)
        
        if 'error' in data:
            return jsonify({
                'success': False,
                'error': data['error_description']
            }), 400
        
        return jsonify({
            'success': True,
            'data': data
        })
        
    except requests.exceptions.Timeout:
        print("百度AI Token 请求超时")
        return jsonify({
            'success': False,
            'error': '请求超时，请稍后重试'
        }), 500
    except Exception as e:
        print("百度AI Token 获取失败:", str(e))
        return jsonify({
            'success': False,
            'error': f'获取token失败: {str(e)}'
        }), 500

@app.route('/api/baidu-ai/recognize', methods=['POST'])
def recognize_product():
    """百度AI图像识别代理接口 - 修复图片格式问题"""
    try:
        data = request.json
        access_token = data.get('access_token')
        image_base64 = data.get('image_base64')
        
        print("=== 开始图像识别 ===")
        print("接收到的access_token长度:", len(access_token) if access_token else 0)
        print("接收到的image_base64长度:", len(image_base64) if image_base64 else 0)
        
        if not access_token or not image_base64:
            return jsonify({
                'success': False,
                'error': '缺少必要参数: access_token 或 image_base64'
            }), 400
        
        # 检查并修复base64格式
        print("检查Base64格式...")
        
        # 移除可能的数据URL前缀
        if image_base64.startswith('data:image'):
            print("检测到DataURL格式，提取base64部分...")
            image_base64 = image_base64.split(',')[1]
            print("提取后base64长度:", len(image_base64))
        
        # 检查base64填充
        missing_padding = len(image_base64) % 4
        if missing_padding:
            print(f"修复base64填充，缺少 {missing_padding} 个字符")
            image_base64 += '=' * (4 - missing_padding)
        
        # 验证base64格式
        try:
            # 尝试解码验证
            base64.b64decode(image_base64)
            print("✅ Base64格式验证通过")
        except Exception as e:
            print(f"❌ Base64格式验证失败: {e}")
            return jsonify({
                'success': False,
                'error': f'图片格式错误: {str(e)}'
            }), 400
        
        headers = {
            'Content-Type': 'application/x-www-form-urlencoded'
        }
        
        # 使用已开通的通用物体识别服务
        url = "https://aip.baidubce.com/rest/2.0/image-classify/v2/advanced_general"
        api_name = "通用物体识别"
        
        print(f"正在调用百度AI {api_name} 接口...")
        
        # 使用URL编码确保数据正确传输
        payload = f"image={urllib.parse.quote(image_base64)}"
        
        print(f"请求数据长度: {len(payload)}")
        
        response = requests.post(
            url, 
            params={'access_token': access_token}, 
            data=payload, 
            headers=headers, 
            timeout=30
        )
        
        result = response.json()
        
        print("百度AI识别响应状态:", response.status_code)
        print(f"{api_name} 结果:", result)
        
        # 检查识别结果
        if 'error_code' in result:
            error_msg = result.get('error_msg', '识别失败')
            error_code = result.get('error_code', '未知')
            print(f"❌ {api_name} 失败: {error_msg} (代码: {error_code})")
            
            return jsonify({
                'success': False,
                'error': f'{error_msg} (错误码: {error_code})',
                'error_code': error_code
            }), 400
        
        # 识别成功
        print(f"✅ {api_name} 成功，识别到 {len(result.get('result', []))} 个物体")
        return jsonify({
            'success': True,
            'data': result,
            'api_used': 'advanced_general'
        })
        
    except requests.exceptions.Timeout:
        print("❌ 百度AI识别请求超时")
        return jsonify({
            'success': False,
            'error': '识别请求超时，请稍后重试'
        }), 500
    except Exception as e:
        print(f"❌ 百度AI识别失败: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({
            'success': False,
            'error': f'识别失败: {str(e)}'
        }), 500

@app.route('/api/baidu-ai/test', methods=['GET'])
def test_ai_service():
    """测试AI服务状态"""
    try:
        print("测试AI服务连接...")
        
        # 先获取token测试连接
        url = "https://aip.baidubce.com/oauth/2.0/token"
        params = {
            'grant_type': 'client_credentials',
            'client_id': BAIDU_AI_CONFIG['API_KEY'],
            'client_secret': BAIDU_AI_CONFIG['SECRET_KEY']
        }
        
        response = requests.post(url, params=params, timeout=10)
        data = response.json()
        
        if 'access_token' in data:
            return jsonify({
                'success': True,
                'connected': True,
                'message': 'AI服务连接正常',
                'token': '已获取'
            })
        else:
            return jsonify({
                'success': False,
                'connected': False,
                'message': data.get('error_description', '认证失败')
            }), 400
            
    except requests.exceptions.Timeout:
        return jsonify({
            'success': False,
            'connected': False,
            'message': '连接超时'
        }), 500
    except Exception as e:
        return jsonify({
            'success': False,
            'connected': False,
            'message': str(e)
        }), 500

# ==================== 基础路由 ====================

@app.route('/')
def hello():
    return jsonify({
        "message": "校园二手平台后端启动成功！",
        "database": "SQL Server",
        "ai_service": "百度AI代理服务已启用",
        "ai_database": "AI商品数据库已集成",
        "image_search": "图片搜索功能已启用",
        "comment_system": "评论系统已启用（显示真实用户信息）",
        "debug_endpoints": {
            "db_test": "/api/db/test",
            "debug_users": "/api/debug/users",
            "debug_auth": "/api/debug/check-auth",
            "debug_storage": "/api/debug/localstorage"
        },
        "ai_endpoints": {
            "ai_token": "/api/baidu-ai/token",
            "ai_recognize": "/api/baidu-ai/recognize", 
            "ai_test": "/api/baidu-ai/test",
            "ai_products_all": "/api/ai-products/all",
            "ai_products_search": "/api/ai-products/search",
            "ai_products_match": "/api/ai-products/match",
            "ai_products_random": "/api/ai-products/random"
        },
        "search_endpoints": {
            "text_search": "/api/search",
            "image_search": "/api/search/image",
            "search_suggestions": "/api/search/suggestions",
            "search_recommend": "/api/search/recommend",
            "image_search_history": "/api/search/image/history"
        },
        "comment_endpoints": {
            "publish_comment": "/api/comment/publish",
            "product_comments": "/api/product/1/comments",
            "delete_comment": "/api/comment/1",
            "user_comments": "/api/user/1/comments"
        }
    })

@app.route('/api/test')
def test():
    return jsonify({
        "status": "success", 
        "data": "后端API测试成功！",
        "environment": "Python + Flask + SQL Server",
        "timestamp": datetime.now().isoformat()
    })

# ==================== 用户模块 ====================

@app.route('/api/user/register', methods=['POST'])
def register():
    """用户注册接口 - SQL Server 版本"""
    data = request.json
    
    print(f"🔐 注册请求数据: {data}")
    
    # 学号格式验证（10位数字）
    student_id = data.get('student_id', '')
    if not re.match(r'^\d{10}$', student_id):
        return jsonify({
            "success": False,
            "message": "学号必须为10位数字"
        }), 400
    
    # 密码强度验证
    password = data.get('password', '')
    if len(password) < 6:
        return jsonify({
            "success": False,
            "message": "密码需至少6位"
        }), 400
    
    conn = get_db_connection()
    if not conn:
        return jsonify({
            "success": False,
            "message": "数据库连接失败"
        }), 500
    
    cursor = conn.cursor()
    
    try:
        # 检查学号是否已存在
        cursor.execute("SELECT student_id FROM users WHERE student_id = ?", student_id)
        if cursor.fetchone():
            return jsonify({
                "success": False,
                "message": "该学号已注册"
            }), 400
        
        # 密码加密
        encrypted_pwd = hashlib.sha256(password.encode()).hexdigest()
        print(f"🔐 密码加密: {password} -> {encrypted_pwd}")
        
        # 插入用户数据
        cursor.execute('''
            INSERT INTO users (student_id, password, name, college, major, email, phone)
            OUTPUT INSERTED.user_id
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ''', (
            student_id,
            encrypted_pwd,
            data.get('name'),
            data.get('college'),
            data.get('major'),
            data.get('email'),
            data.get('phone')
        ))
        
        user_id = cursor.fetchone()[0]
        conn.commit()
        
        print(f"✅ 用户注册成功: {data.get('name')} (ID: {user_id})")
        
        return jsonify({
            "success": True,
            "user_id": user_id,
            "message": "注册成功！"
        })
        
    except Exception as e:
        conn.rollback()
        print(f"❌ 注册失败: {str(e)}")
        return jsonify({
            "success": False,
            "message": f"注册失败: {str(e)}"
        }), 500
    finally:
        cursor.close()
        conn.close()

@app.route('/api/user/login', methods=['POST'])
def login():
    """用户登录接口 - SQL Server 版本（修复user_id问题）"""
    data = request.json
    student_id = data.get('student_id')
    password = data.get('password')
    
    print(f"🔐 登录请求: 学号={student_id}, 密码长度={len(password) if password else 0}")
    
    # 参数验证
    if not student_id or not password:
        return jsonify({
            "success": False,
            "message": "学号和密码不能为空"
        }), 400
    
    # 密码加密
    encrypted_pwd = hashlib.sha256(password.encode()).hexdigest()
    print(f"🔐 加密后密码: {encrypted_pwd}")
    
    conn = get_db_connection()
    if not conn:
        return jsonify({
            "success": False,
            "message": "数据库连接失败"
        }), 500
    
    cursor = conn.cursor()
    
    try:
        # 查询用户 - 确保返回所有字段包括user_id
        cursor.execute('''
            SELECT user_id, student_id, name, college, major, email, phone, password
            FROM users WHERE student_id = ?
        ''', (student_id,))
        
        user = cursor.fetchone()
        
        if user:
            print(f"🔍 找到用户: {user[2]} (ID: {user[0]})")
            print(f"🔍 数据库密码: {user[7]}")
            print(f"🔍 输入密码加密: {encrypted_pwd}")
            print(f"🔍 密码匹配: {user[7] == encrypted_pwd}")
            
            if user[7] == encrypted_pwd:
                # 确保user_info包含user_id字段
                user_info = {
                    "user_id": user[0],  # 确保有这个字段
                    "student_id": user[1],
                    "name": user[2],
                    "college": user[3],
                    "major": user[4],
                    "email": user[5],
                    "phone": user[6]
                }
                
                # 生成token
                token = f"user_{user[0]}_{int(time.time())}"
                
                print(f"✅ 登录成功: {user_info}")
                
                return jsonify({
                    "success": True,
                    "token": token,
                    "user_info": user_info,  # 返回完整的用户信息
                    "message": "登录成功"
                })
            else:
                print("❌ 密码不匹配")
                return jsonify({
                    "success": False,
                    "message": "学号或密码错误"
                }), 401
        else:
            print("❌ 用户不存在")
            return jsonify({
                "success": False,
                "message": "学号或密码错误"
            }), 401
            
    except Exception as e:
        print(f"❌ 登录异常: {str(e)}")
        return jsonify({
            "success": False,
            "message": f"登录失败: {str(e)}"
        }), 500
    finally:
        cursor.close()
        conn.close()

@app.route('/api/user/<int:user_id>', methods=['GET'])
def get_user_info(user_id):
    """获取用户信息接口 - SQL Server 版本"""
    conn = get_db_connection()
    if not conn:
        return jsonify({
            "success": False,
            "message": "数据库连接失败"
        }), 500
    
    cursor = conn.cursor()
    
    try:
        cursor.execute('''
            SELECT user_id, student_id, name, college, major, email, phone, created_time
            FROM users WHERE user_id = ?
        ''', (user_id,))
        
        user = cursor.fetchone()
        
        if not user:
            return jsonify({
                "success": False,
                "message": "用户不存在"
            }), 404
        
        user_info = {
            "user_id": user[0],
            "student_id": user[1],
            "name": user[2],
            "college": user[3],
            "major": user[4],
            "email": user[5],
            "phone": user[6],
            "created_time": user[7].isoformat() if user[7] else None
        }
        
        return jsonify({
            "success": True,
            "user_info": user_info
        })
        
    except Exception as e:
        return jsonify({
            "success": False,
            "message": f"获取用户信息失败: {str(e)}"
        }), 500
    finally:
        cursor.close()
        conn.close()

@app.route('/api/user/profile', methods=['PUT'])
def update_profile():
    """更新用户资料接口 - SQL Server 版本"""
    data = request.json
    user_id = data.get('user_id')
    
    if not user_id:
        return jsonify({
            "success": False,
            "message": "用户ID不能为空"
        }), 400
    
    conn = get_db_connection()
    if not conn:
        return jsonify({
            "success": False,
            "message": "数据库连接失败"
        }), 500
    
    cursor = conn.cursor()
    
    try:
        # 构建更新字段
        update_fields = []
        update_values = []
        
        allowed_fields = ['name', 'college', 'major', 'email', 'phone']
        for field in allowed_fields:
            if field in data:
                update_fields.append(f"{field} = ?")
                update_values.append(data[field])
        
        if not update_fields:
            return jsonify({
                "success": False,
                "message": "没有可更新的字段"
            }), 400
        
        update_values.append(user_id)
        update_query = f"UPDATE users SET {', '.join(update_fields)} WHERE user_id = ?"
        
        cursor.execute(update_query, update_values)
        conn.commit()
        
        return jsonify({
            "success": True,
            "message": "资料更新成功"
        })
        
    except Exception as e:
        conn.rollback()
        return jsonify({
            "success": False,
            "message": f"资料更新失败: {str(e)}"
        }), 500
    finally:
        cursor.close()
        conn.close()

# ==================== 商品模块 ====================

@app.route('/api/product/publish', methods=['POST'])
def publish_product():
    """发布商品接口 - SQL Server 版本"""
    data = request.json
    
    print(f"📦 发布商品请求: {data}")
    
    # 参数验证
    required_fields = ['seller_id', 'title', 'price']
    for field in required_fields:
        if not data.get(field):
            return jsonify({
                "success": False,
                "message": f"缺少必要字段: {field}"
            }), 400
    
    # 价格验证
    try:
        price = float(data.get('price'))
        if price <= 0 or price > 99999:
            return jsonify({
                "success": False,
                "message": "价格必须在0.01元至99999元之间"
            }), 400
    except ValueError:
        return jsonify({
            "success": False,
            "message": "价格格式错误"
        }), 400
    
    conn = get_db_connection()
    if not conn:
        return jsonify({
            "success": False,
            "message": "数据库连接失败"
        }), 500
    
    cursor = conn.cursor()
    
    try:
        # 插入商品数据
        cursor.execute('''
            INSERT INTO products (seller_id, title, description, price, category_id, condition, images)
            OUTPUT INSERTED.product_id
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ''', (
            data.get('seller_id'),
            data.get('title'),
            data.get('description', ''),
            price,
            data.get('category_id'),
            data.get('condition', '九成新'),
            json.dumps(data.get('images', []), ensure_ascii=False)
        ))
        
        product_id = cursor.fetchone()[0]
        conn.commit()
        
        print(f"✅ 商品发布成功! 商品ID: {product_id}")
        
        return jsonify({
            "success": True,
            "product_id": product_id,
            "message": "商品发布成功！"
        })
        
    except Exception as e:
        conn.rollback()
        print(f"❌ 商品发布失败: {str(e)}")
        return jsonify({
            "success": False,
            "message": f"商品发布失败: {str(e)}"
        }), 500
    finally:
        cursor.close()
        conn.close()

@app.route('/api/products', methods=['GET'])
def get_products():
    """获取商品列表接口 - SQL Server 版本"""
    page = request.args.get('page', 1, type=int)
    page_size = request.args.get('page_size', 10, type=int)
    category_id = request.args.get('category_id')
    
    conn = get_db_connection()
    if not conn:
        return jsonify({
            "success": False,
            "message": "数据库连接失败"
        }), 500
    
    cursor = conn.cursor()
    
    try:
        # 构建查询条件
        where_conditions = ["p.status = N'已发布'"]
        params = []
        
        if category_id:
            where_conditions.append("p.category_id = ?")
            params.append(category_id)
        
        where_clause = " AND ".join(where_conditions)
        
        # 查询商品总数
        cursor.execute(f"SELECT COUNT(*) FROM products p WHERE {where_clause}", params)
        total_count = cursor.fetchone()[0]
        
        # 查询商品列表
        offset = (page - 1) * page_size
        cursor.execute(f'''
            SELECT p.product_id, p.seller_id, p.title, p.description, p.price, 
                   p.category_id, p.condition, p.status, p.images, p.created_time,
                   u.name as seller_name, u.student_id as seller_student_id,
                   c.category_name
            FROM products p
            LEFT JOIN users u ON p.seller_id = u.user_id
            LEFT JOIN categories c ON p.category_id = c.category_id
            WHERE {where_clause}
            ORDER BY p.created_time DESC
            OFFSET ? ROWS FETCH NEXT ? ROWS ONLY
        ''', params + [offset, page_size])
        
        products = cursor.fetchall()
        
        # 格式化返回数据
        product_list = []
        for product in products:
            product_list.append({
                "product_id": product[0],
                "seller_id": product[1],
                "title": product[2],
                "description": product[3],
                "price": float(product[4]),
                "category_id": product[5],
                "condition": product[6],
                "status": product[7],
                "images": json.loads(product[8]) if product[8] else [],
                "created_time": product[9].isoformat() if product[9] else None,
                "seller_name": product[10],
                "seller_student_id": product[11],
                "category_name": product[12]
            })
        
        return jsonify({
            "success": True,
            "products": product_list,
            "total_count": total_count,
            "total_pages": (total_count + page_size - 1) // page_size,
            "current_page": page
        })
        
    except Exception as e:
        return jsonify({
            "success": False,
            "message": f"获取商品列表失败: {str(e)}"
        }), 500
    finally:
        cursor.close()
        conn.close()

@app.route('/api/categories', methods=['GET'])
def get_categories():
    """获取分类列表接口 - SQL Server 版本"""
    conn = get_db_connection()
    if not conn:
        return jsonify({
            "success": False,
            "message": "数据库连接失败"
        }), 500
    
    cursor = conn.cursor()
    
    try:
        cursor.execute('SELECT category_id, category_name FROM categories ORDER BY category_id')
        categories = cursor.fetchall()
        
        category_list = [{"category_id": cat[0], "category_name": cat[1]} for cat in categories]
        
        return jsonify({
            "success": True,
            "categories": category_list
        })
        
    except Exception as e:
        return jsonify({
            "success": False,
            "message": f"获取分类失败: {str(e)}"
        }), 500
    finally:
        cursor.close()
        conn.close()

@app.route('/api/product/<int:product_id>', methods=['GET'])
def get_product_detail(product_id):
    """获取商品详情接口 - SQL Server 版本"""
    conn = get_db_connection()
    if not conn:
        return jsonify({
            "success": False,
            "message": "数据库连接失败"
        }), 500
    
    cursor = conn.cursor()
    
    try:
        cursor.execute('''
            SELECT p.*, u.name as seller_name, u.student_id as seller_student_id,
                   u.college as seller_college, u.phone as seller_phone,
                   c.category_name
            FROM products p
            LEFT JOIN users u ON p.seller_id = u.user_id
            LEFT JOIN categories c ON p.category_id = c.category_id
            WHERE p.product_id = ?
        ''', (product_id,))
        
        product = cursor.fetchone()
        
        if not product:
            return jsonify({
                "success": False,
                "message": "商品不存在"
            }), 404
        
        product_detail = {
            "product_id": product[0],
            "seller_id": product[1],
            "title": product[2],
            "description": product[3],
            "price": float(product[4]),
            "category_id": product[5],
            "condition": product[6],
            "status": product[7],
            "images": json.loads(product[8]) if product[8] else [],
            "created_time": product[9].isoformat() if product[9] else None,
            "seller_name": product[10],
            "seller_student_id": product[11],
            "seller_college": product[12],
            "seller_phone": product[13],
            "category_name": product[14]
        }
        
        return jsonify({
            "success": True,
            "product": product_detail
        })
        
    except Exception as e:
        return jsonify({
            "success": False,
            "message": f"获取商品详情失败: {str(e)}"
        }), 500
    finally:
        cursor.close()
        conn.close()

@app.route('/api/user/<int:user_id>/products', methods=['GET'])
def get_user_products(user_id):
    """获取用户发布的商品列表 - SQL Server 版本"""
    page = request.args.get('page', 1, type=int)
    page_size = request.args.get('page_size', 10, type=int)
    status = request.args.get('status', '已发布')
    
    conn = get_db_connection()
    if not conn:
        return jsonify({
            "success": False,
            "message": "数据库连接失败"
        }), 500
    
    cursor = conn.cursor()
    
    try:
        # 查询商品总数
        cursor.execute('SELECT COUNT(*) FROM products WHERE seller_id = ? AND status = ?', 
                      (user_id, status))
        total_count = cursor.fetchone()[0]
        
        # 查询商品列表
        offset = (page - 1) * page_size
        cursor.execute('''
            SELECT p.*, c.category_name
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.category_id
            WHERE p.seller_id = ? AND p.status = ?
            ORDER BY p.created_time DESC
            OFFSET ? ROWS FETCH NEXT ? ROWS ONLY
        ''', (user_id, status, offset, page_size))
        
        products = cursor.fetchall()
        
        # 格式化返回数据
        product_list = []
        for product in products:
            product_list.append({
                "product_id": product[0],
                "seller_id": product[1],
                "title": product[2],
                "description": product[3],
                "price": float(product[4]),
                "category_id": product[5],
                "condition": product[6],
                "status": product[7],
                "images": json.loads(product[8]) if product[8] else [],
                "created_time": product[9].isoformat() if product[9] else None,
                "category_name": product[10]
            })
        
        return jsonify({
            "success": True,
            "products": product_list,
            "total_count": total_count,
            "total_pages": (total_count + page_size - 1) // page_size,
            "current_page": page
        })
        
    except Exception as e:
        return jsonify({
            "success": False,
            "message": f"获取用户商品失败: {str(e)}"
        }), 500
    finally:
        cursor.close()
        conn.close()

# ==================== 交易模块 ====================

@app.route('/api/trade/favorite', methods=['POST'])
def add_favorite():
    """收藏商品 - SQL Server 版本"""
    data = request.json
    
    # 参数验证
    required_fields = ['user_id', 'product_id']
    for field in required_fields:
        if not data.get(field):
            return jsonify({
                "success": False,
                "message": f"缺少必要字段: {field}"
            }), 400
    
    user_id = data.get('user_id')
    product_id = data.get('product_id')
    
    conn = get_db_connection()
    if not conn:
        return jsonify({
            "success": False,
            "message": "数据库连接失败"
        }), 500
    
    cursor = conn.cursor()
    
    try:
        # 检查是否已收藏
        cursor.execute('SELECT * FROM favorites WHERE user_id = ? AND product_id = ?', 
                      (user_id, product_id))
        if cursor.fetchone():
            return jsonify({
                "success": False,
                "message": "已收藏该商品"
            }), 400
        
        # 添加收藏
        cursor.execute('''
            INSERT INTO favorites (user_id, product_id) 
            VALUES (?, ?)
        ''', (user_id, product_id))
        
        conn.commit()
        
        return jsonify({
            "success": True,
            "message": "收藏成功"
        })
        
    except Exception as e:
        conn.rollback()
        return jsonify({
            "success": False,
            "message": f"收藏失败: {str(e)}"
        }), 500
    finally:
        cursor.close()
        conn.close()

@app.route('/api/trade/favorite', methods=['DELETE'])
def remove_favorite():
    """取消收藏 - SQL Server 版本"""
    data = request.json
    
    user_id = data.get('user_id')
    product_id = data.get('product_id')
    
    if not user_id or not product_id:
        return jsonify({
            "success": False,
            "message": "缺少用户ID或商品ID"
        }), 400
    
    conn = get_db_connection()
    if not conn:
        return jsonify({
            "success": False,
            "message": "数据库连接失败"
        }), 500
    
    cursor = conn.cursor()
    
    try:
        cursor.execute('DELETE FROM favorites WHERE user_id = ? AND product_id = ?', 
                      (user_id, product_id))
        
        if cursor.rowcount == 0:
            return jsonify({
                "success": False,
                "message": "未找到收藏记录"
            }), 404
        
        conn.commit()
        
        return jsonify({
            "success": True,
            "message": "取消收藏成功"
        })
        
    except Exception as e:
        conn.rollback()
        return jsonify({
            "success": False,
            "message": f"取消收藏失败: {str(e)}"
        }), 500
    finally:
        cursor.close()
        conn.close()

# ==================== 搜索模块 ====================

@app.route('/api/search', methods=['GET'])
def search_products():
    """关键词搜索商品 - SQL Server 版本"""
    keyword = request.args.get('keyword', '')
    category_id = request.args.get('category_id')
    sort_by = request.args.get('sort_by', 'time')
    page = request.args.get('page', 1, type=int)
    page_size = request.args.get('page_size', 10, type=int)
    
    if not keyword:
        return jsonify({
            "success": False,
            "message": "搜索关键词不能为空"
        }), 400
    
    conn = get_db_connection()
    if not conn:
        return jsonify({
            "success": False,
            "message": "数据库连接失败"
        }), 500
    
    cursor = conn.cursor()
    
    try:
        # 记录搜索关键词
        cursor.execute('''
            MERGE search_keywords AS target
            USING (SELECT ? AS keyword) AS source
            ON target.keyword = source.keyword
            WHEN MATCHED THEN
                UPDATE SET search_count = search_count + 1, last_searched = GETDATE()
            WHEN NOT MATCHED THEN
                INSERT (keyword, search_count, last_searched) VALUES (source.keyword, 1, GETDATE());
        ''', (keyword,))
        conn.commit()
        
        # 构建查询条件
        where_conditions = ["p.status = N'已发布'"]
        params = []
        
        # 关键词搜索条件
        if keyword:
            where_conditions.append("(p.title LIKE ? OR p.description LIKE ?)")
            params.extend([f'%{keyword}%', f'%{keyword}%'])
        
        # 分类筛选条件
        if category_id:
            where_conditions.append("p.category_id = ?")
            params.append(category_id)
        
        where_clause = " AND ".join(where_conditions)
        
        # 排序方式
        order_by = "p.created_time DESC"
        if sort_by == 'price_asc':
            order_by = "p.price ASC"
        elif sort_by == 'price_desc':
            order_by = "p.price DESC"
        
        # 查询商品总数
        cursor.execute(f'SELECT COUNT(*) FROM products p WHERE {where_clause}', params)
        total_count = cursor.fetchone()[0]
        
        # 查询商品列表
        offset = (page - 1) * page_size
        cursor.execute(f'''
            SELECT p.product_id, p.seller_id, p.title, p.description, p.price, 
                   p.category_id, p.condition, p.status, p.images, p.created_time,
                   u.name as seller_name, u.student_id as seller_student_id,
                   c.category_name
            FROM products p
            LEFT JOIN users u ON p.seller_id = u.user_id
            LEFT JOIN categories c ON p.category_id = c.category_id
            WHERE {where_clause}
            ORDER BY {order_by}
            OFFSET ? ROWS FETCH NEXT ? ROWS ONLY
        ''', params + [offset, page_size])
        
        products = cursor.fetchall()
        
        # 格式化返回数据
        product_list = []
        for product in products:
            product_list.append({
                "product_id": product[0],
                "seller_id": product[1],
                "title": product[2],
                "description": product[3],
                "price": float(product[4]),
                "category_id": product[5],
                "condition": product[6],
                "status": product[7],
                "images": json.loads(product[8]) if product[8] else [],
                "created_time": product[9].isoformat() if product[9] else None,
                "seller_name": product[10],
                "seller_student_id": product[11],
                "category_name": product[12]
            })
        
        return jsonify({
            "success": True,
            "products": product_list,
            "total_count": total_count,
            "total_pages": (total_count + page_size - 1) // page_size,
            "current_page": page,
            "keyword": keyword
        })
        
    except Exception as e:
        return jsonify({
            "success": False,
            "message": f"搜索失败: {str(e)}"
        }), 500
    finally:
        cursor.close()
        conn.close()

# ==================== 文件服务 ====================

@app.route('/uploads/<filename>')
def uploaded_file(filename):
    """访问上传的文件"""
    return send_from_directory(UPLOAD_FOLDER, filename)

# ==================== 错误处理 ====================

@app.errorhandler(404)
def not_found(error):
    return jsonify({
        "success": False,
        "message": "请求的资源不存在"
    }), 404

@app.errorhandler(500)
def internal_error(error):
    return jsonify({
        "success": False,
        "message": "服务器内部错误"
    }), 500

@app.errorhandler(413)
def too_large(error):
    return jsonify({
        "success": False,
        "message": "文件太大，请上传小于16MB的文件"
    }), 413

# ==================== 初始化与启动 ====================

# 初始化数据库
init_db()

if __name__ == '__main__':
    print("🚀 启动校园二手平台后端服务...")
    print("📍 访问 http://localhost:5000 测试首页")
    print("\n=== 调试端点 ===")
    print("🔧 GET  http://localhost:5000/api/db/test - 测试数据库连接")
    print("🔧 GET  http://localhost:5000/api/debug/users - 查看所有用户")
    print("🔧 GET  http://localhost:5000/api/debug/check-auth - 检查认证状态")
    print("🔧 GET  http://localhost:5000/api/debug/localstorage - 检查localStorage状态")
    
    print("\n=== 业务端点 ===")
    print("📚 GET  http://localhost:5000/api/categories - 测试分类接口")
    print("📦 GET  http://localhost:5000/api/products - 测试商品接口")
    print("🔍 GET  http://localhost:5000/api/search?keyword=电脑 - 测试搜索接口")
    
    print("\n=== 百度AI代理服务 ===")
    print("🤖 POST http://localhost:5000/api/baidu-ai/token - 获取AI令牌")
    print("🤖 POST http://localhost:5000/api/baidu-ai/recognize - 商品识别")
    print("🤖 GET  http://localhost:5000/api/baidu-ai/test - 测试AI服务")
    
    print("\n=== AI商品数据库服务 ===")
    print("📊 GET  http://localhost:5000/api/ai-products/all - 获取所有AI商品")
    print("📊 GET  http://localhost:5000/api/ai-products/search?keyword=英语 - 搜索AI商品")
    print("📊 POST http://localhost:5000/api/ai-products/match - 智能匹配商品")
    print("📊 GET  http://localhost:5000/api/ai-products/random - 获取随机AI商品")
    
    print("\n=== 图片搜索服务 ===")
    print("🖼️ POST http://localhost:5000/api/search/image - 图片搜索")
    print("🖼️ GET  http://localhost:5000/api/search/suggestions?keyword=手机 - 搜索建议")
    print("🖼️ GET  http://localhost:5000/api/search/recommend - 热门搜索推荐")
    print("🖼️ GET  http://localhost:5000/api/search/image/history - 图片搜索历史")
    
    print("\n=== 评论功能 ===")
    print("💬 POST http://localhost:5000/api/comment/publish - 发布评论")
    print("💬 GET  http://localhost:5000/api/product/1/comments - 获取商品评论")
    print("💬 DEL  http://localhost:5000/api/comment/1 - 删除评论")
    print("💬 GET  http://localhost:5000/api/user/1/comments - 获取用户评论")
    
    print("\n" + "="*50)
    print("✅ 所有服务已就绪，等待请求...")
    print("="*50)
    
    app.run(debug=True, port=5000, host='0.0.0.0')