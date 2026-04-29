/**
 * 服务器端入口文件
 * 咫尺天涯 - 基于地理共识的去中心化邻里信息平台
 */

const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const mysql = require('mysql2/promise');
const Redis = require('redis');
const WebSocket = require('ws');
const http = require('http');
const path = require('path');
const fs = require('fs');

// 创建Express应用
const app = express();
const server = http.createServer(app);

// WebSocket服务器
const wss = new WebSocket.Server({ server });

// 环境配置
const ENV = process.env.NODE_ENV || 'development';
const PORT = process.env.PORT || 3000;
const API_VERSION = 'v1';

// 数据库配置
const DB_CONFIG = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'zhichi_tianya',
  connectionLimit: 10,
  waitForConnections: true,
  queueLimit: 0
};

// Redis配置
const REDIS_CONFIG = {
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379,
  password: process.env.REDIS_PASSWORD || '',
  db: process.env.REDIS_DB || 0
};

// 创建数据库连接池
const dbPool = mysql.createPool(DB_CONFIG);

// 创建Redis客户端
const redisClient = Redis.createClient(REDIS_CONFIG);

// 连接Redis
redisClient.connect().then(() => {
  console.log('Redis连接成功');
}).catch(err => {
  console.error('Redis连接失败:', err);
});

// 安全中间件
app.use(helmet());

// CORS配置
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  credentials: true
}));

// Gzip压缩
app.use(compression());

// 日志中间件
if (ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// 请求频率限制
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15分钟
  max: 100, // 限制100次请求
  message: {
    code: 429,
    message: '请求次数过多，请稍后再试'
  }
});

app.use('/api/', apiLimiter);

// Body解析中间件
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));
app.use(bodyParser.raw({ type: 'application/octet-stream', limit: '10mb' }));

// 静态文件服务
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/public', express.static(path.join(__dirname, 'public')));

// 全局中间件 - 添加数据库和Redis到请求对象
app.use((req, res, next) => {
  req.db = dbPool;
  req.redis = redisClient;
  req.io = wss; // WebSocket实例

  // 添加工具函数
  req.utils = {
    generateId: () => {
      return Date.now().toString(36) + Math.random().toString(36).substr(2);
    },
    hashPassword: (password) => {
      // 使用bcrypt或crypto进行密码哈希
      const crypto = require('crypto');
      return crypto.createHash('sha256').update(password).digest('hex');
    },
    validateToken: async (token) => {
      // 验证JWT token
      try {
        const decoded = await redisClient.get(`token:${token}`);
        return decoded ? JSON.parse(decoded) : null;
      } catch (err) {
        return null;
      }
    },
    calculateDistance: (lat1, lng1, lat2, lng2) => {
      // Haversine公式计算距离
      const earthRadius = 6371000;
      const radLat1 = (lat1 * Math.PI) / 180;
      const radLat2 = (lat2 * Math.PI) / 180;
      const deltaLat = radLat1 - radLat2;
      const deltaLng = (lng1 * Math.PI) / 180 - (lng2 * Math.PI) / 180;

      const a = Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
                Math.cos(radLat1) * Math.cos(radLat2) *
                Math.sin(deltaLng / 2) * Math.sin(deltaLng / 2);

      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

      return earthRadius * c;
    },
    encodeGeoHash: (latitude, longitude, precision = 6) => {
      // GeoHash编码
      const BASE32 = '0123456789bcdefghjkmnpqrstuvwxyz';
      let lat = latitude;
      let lng = longitude;
      let minLat = -90, maxLat = 90;
      let minLng = -180, maxLng = 180;
      let hash = '';
      let bit = 0;
      let ch = 0;

      while (hash.length < precision) {
        if (bit % 2 === 0) {
          const mid = (minLng + maxLng) / 2;
          if (lng > mid) {
            ch |= 16 >> (bit % 5);
            minLng = mid;
          } else {
            maxLng = mid;
          }
        } else {
          const mid = (minLat + maxLat) / 2;
          if (lat > mid) {
            ch |= 16 >> (bit % 5);
            minLat = mid;
          } else {
            maxLat = mid;
          }
        }

        bit++;

        if (bit % 5 === 0) {
          hash += BASE32[ch];
          ch = 0;
        }
      }

      return hash;
    }
  };

  next();
});

// 认证中间件
const authMiddleware = async (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '');

  if (!token) {
    return res.status(401).json({
      code: 401,
      message: '未授权，请先登录'
    });
  }

  try {
    const userInfo = await req.utils.validateToken(token);

    if (!userInfo) {
      return res.status(401).json({
        code: 401,
        message: '登录已过期，请重新登录'
      });
    }

    req.user = userInfo;
    next();
  } catch (err) {
    return res.status(401).json({
      code: 401,
      message: '认证失败'
    });
  }
};

// 管理员认证中间件
const adminMiddleware = async (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      code: 401,
      message: '未授权'
    });
  }

  try {
    const [admins] = await req.db.query(
      'SELECT * FROM admins WHERE openid = ? AND status = ?',
      [req.user.openid, 'active']
    );

    if (admins.length === 0) {
      return res.status(403).json({
        code: 403,
        message: '无管理员权限'
      });
    }

    req.admin = admins[0];
    next();
  } catch (err) {
    return res.status(500).json({
      code: 500,
      message: '验证管理员权限失败'
    });
  }
};

// 本地用户验证中间件（基于地理位置）
const localUserMiddleware = async (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      code: 401,
      message: '未授权'
    });
  }

  const { latitude, longitude } = req.body;

  if (!latitude || !longitude) {
    return res.status(400).json({
      code: 400,
      message: '缺少位置信息'
    });
  }

  // 这里可以根据具体业务逻辑判断是否为当地用户
  req.isLocalUser = true;
  next();
};

// 路由导入（模拟导入，实际项目中这些路由模块需要单独创建）
// 用户认证路由
app.use(`/api/${API_VERSION}/auth`, require('./routes/auth')(authMiddleware));

// 用户相关路由
app.use(`/api/${API_VERSION}/user`, require('./routes/user')(authMiddleware));

// 新闻相关路由
app.use(`/api/${API_VERSION}/news`, require('./routes/news')(authMiddleware, localUserMiddleware));

// 投票相关路由
app.use(`/api/${API_VERSION}/vote`, require('./routes/vote')(authMiddleware, localUserMiddleware));

// 追惩法庭路由
app.use(`/api/${API_VERSION}/court`, require('./routes/court')(authMiddleware, localUserMiddleware));

// 管理员路由
app.use(`/api/${API_VERSION}/admin`, require('./routes/admin')(authMiddleware, adminMiddleware));

// 位置相关路由
app.use(`/api/${API_VERSION}/location`, require('./routes/location')(authMiddleware));

// 上传相关路由
app.use(`/api/${API_VERSION}/upload`, require('./routes/upload')(authMiddleware));

// 消息通知路由
app.use(`/api/${API_VERSION}/message`, require('./routes/message')(authMiddleware));

// 统计相关路由
app.use(`/api/${API_VERSION}/stats`, require('./routes/stats')(authMiddleware));

// 如果路由模块不存在，创建基础路由作为占位符
// ==================== 基础路由（占位符）====================

// 用户认证路由 - 基础版本
const authRouter = express.Router();
authRouter.post('/login', async (req, res) => {
  try {
    const { code } = req.body;

    // 调用微信API获取openid和session_key
    // 实际项目中需要实现微信登录逻辑

    const wxResponse = await axios.get(`https://api.weixin.qq.com/sns/jscode2session`, {
      params: {
        appid: process.env.WX_APPID,
        secret: process.env.WX_SECRET,
        js_code: code,
        grant_type: 'authorization_code'
      }
    });

    const { openid, session_key } = wxResponse.data;

    // 检查用户是否已注册
    const [users] = await req.db.query(
      'SELECT * FROM users WHERE openid = ?',
      [openid]
    );

    let user;
    if (users.length > 0) {
      user = users[0];
    } else {
      // 创建新用户
      const [result] = await req.db.query(
        'INSERT INTO users (openid, session_key, credit_score, create_time) VALUES (?, ?, 100, NOW())',
        [openid, session_key]
      );

      user = {
        id: result.insertId,
        openid: openid,
        credit_score: 100
      };
    }

    // 生成token
    const token = req.utils.generateId();

    // 存储token到Redis
    await req.redis.setEx(`token:${token}`, 7 * 24 * 3600, JSON.stringify({
      openid: openid,
      userId: user.id
    }));

    res.json({
      code: 0,
      message: '登录成功',
      data: {
        openid: openid,
        token: token,
        userInfo: user
      }
    });
  } catch (err) {
    console.error('登录失败:', err);
    res.status(500).json({
      code: 500,
      message: '登录失败'
    });
  }
});

authRouter.post('/logout', authMiddleware, async (req, res) => {
  try {
    const token = req.headers.authorization.replace('Bearer ', '');

    // 删除token
    await req.redis.del(`token:${token}`);

    res.json({
      code: 0,
      message: '退出登录成功'
    });
  } catch (err) {
    res.status(500).json({
      code: 500,
      message: '退出登录失败'
    });
  }
});

app.use(`/api/${API_VERSION}/auth`, authRouter);

// 用户路由 - 基础版本
const userRouter = express.Router();
userRouter.get('/info', authMiddleware, async (req, res) => {
  try {
    const [users] = await req.db.query(
      'SELECT id, openid, nickname, avatar, credit_score, create_time FROM users WHERE openid = ?',
      [req.user.openid]
    );

    if (users.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '用户不存在'
      });
    }

    res.json({
      code: 0,
      data: users[0]
    });
  } catch (err) {
    res.status(500).json({
      code: 500,
      message: '获取用户信息失败'
    });
  }
});

userRouter.get('/credit', authMiddleware, async (req, res) => {
  try {
    const [users] = await req.db.query(
      'SELECT credit_score FROM users WHERE openid = ?',
      [req.user.openid]
    );

    res.json({
      code: 0,
      data: {
        score: users[0]?.credit_score || 100
      }
    });
  } catch (err) {
    res.status(500).json({
      code: 500,
      message: '获取信用分失败'
    });
  }
});

userRouter.post('/update', authMiddleware, async (req, res) => {
  try {
    const { userInfo } = req.body;

    await req.db.query(
      'UPDATE users SET nickname = ?, avatar = ?, update_time = NOW() WHERE openid = ?',
      [userInfo.nickName, userInfo.avatarUrl, req.user.openid]
    );

    res.json({
      code: 0,
      message: '更新用户信息成功'
    });
  } catch (err) {
    res.status(500).json({
      code: 500,
      message: '更新用户信息失败'
    });
  }
});

app.use(`/api/${API_VERSION}/user`, userRouter);

// 新闻路由 - 基础版本
const newsRouter = express.Router();
newsRouter.get('/list', async (req, res) => {
  try {
    const { latitude, longitude, page = 1, pageSize = 10, level, status, sortBy } = req.query;

    // 计算GeoHash
    const geoHash = req.utils.encodeGeoHash(parseFloat(latitude), parseFloat(longitude));

    // 构建查询条件
    let whereClause = 'WHERE status != ?';
    let params = ['deleted'];

    if (level && level !== 'all') {
      whereClause += ' AND level = ?';
      params.push(level);
    }

    if (status && status !== 'all') {
      whereClause += ' AND status = ?';
      params.push(status);
    }

    // 排序
    let orderClause = 'ORDER BY create_time DESC';
    if (sortBy === 'distance') {
      orderClause = 'ORDER BY distance ASC';
    } else if (sortBy === 'hot') {
      orderClause = 'ORDER BY total_votes DESC';
    }

    const offset = (parseInt(page) - 1) * parseInt(pageSize);

    const [newsList] = await req.db.query(
      `SELECT n.*, u.nickname as publisher_nickname, u.avatar as publisher_avatar, u.credit_score as publisher_credit_score
       FROM news n
       LEFT JOIN users u ON n.publisher_openid = u.openid
       ${whereClause}
       ${orderClause}
       LIMIT ? OFFSET ?`,
      [...params, parseInt(pageSize), offset]
    );

    res.json({
      code: 0,
      data: {
        list: newsList,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      }
    });
  } catch (err) {
    console.error('获取新闻列表失败:', err);
    res.status(500).json({
      code: 500,
      message: '获取新闻列表失败'
    });
  }
});

newsRouter.get('/detail', async (req, res) => {
  try {
    const { id } = req.query;

    const [news] = await req.db.query(
      `SELECT n.*, u.nickname as publisher_nickname, u.avatar as publisher_avatar, u.credit_score as publisher_credit_score
       FROM news n
       LEFT JOIN users u ON n.publisher_openid = u.openid
       WHERE n.id = ?`,
      [id]
    );

    if (news.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '新闻不存在'
      });
    }

    res.json({
      code: 0,
      data: news[0]
    });
  } catch (err) {
    res.status(500).json({
      code: 500,
      message: '获取新闻详情失败'
    });
  }
});

newsRouter.post('/publish', authMiddleware, async (req, res) => {
  try {
    const { title, content, level, images, evidence, contactInfo, location } = req.body;

    // 计算GeoHash
    const geoHash = req.utils.encodeGeoHash(location.latitude, location.longitude);

    // 影响力等级配置
    const levelConfig = {
      small: { voteTime: 15, approveRate: 50, mortgage: 1 },
      medium: { voteTime: 45, approveRate: 60, mortgage: 3 },
      large: { voteTime: 120, approveRate: 75, mortgage: 5 }
    };

    const config = levelConfig[level];
    const voteEndTime = new Date(Date.now() + config.voteTime * 60 * 1000);

    // 插入新闻
    const [result] = await req.db.query(
      `INSERT INTO news
       (title, content, level, images, evidence, contact_info, location_name, latitude, longitude, geo_hash,
        publisher_openid, status, vote_start_time, vote_end_time, required_approve_rate, mortgage_multiplier, create_time)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'voting', NOW(), ?, ?, ?, NOW())`,
      [title, content, level, JSON.stringify(images), JSON.stringify(evidence), contactInfo,
       location.name, location.latitude, location.longitude, geoHash,
       req.user.openid, voteEndTime, config.approveRate, config.mortgage]
    );

    const newsId = result.insertId;

    // 推送投票通知到附近用户（通过WebSocket或订阅消息）
    // 实际项目中需要实现推送逻辑

    res.json({
      code: 0,
      message: '发布成功',
      data: {
        newsId: newsId,
        voteEndTime: voteEndTime
      }
    });
  } catch (err) {
    console.error('发布新闻失败:', err);
    res.status(500).json({
      code: 500,
      message: '发布新闻失败'
    });
  }
});

app.use(`/api/${API_VERSION}/news`, newsRouter);

// 投票路由 - 基础版本
const voteRouter = express.Router();
voteRouter.get('/check', authMiddleware, async (req, res) => {
  try {
    const { newsId } = req.query;

    // 检查是否已投票
    const [votes] = await req.db.query(
      'SELECT * FROM votes WHERE news_id = ? AND voter_openid = ?',
      [newsId, req.user.openid]
    );

    const hasVoted = votes.length > 0;
    const myVote = hasVoted ? votes[0].vote_type : null;

    // 检查投票资格
    let canVote = true;
    let reason = '';

    // 检查新闻状态
    const [news] = await req.db.query(
      'SELECT * FROM news WHERE id = ?',
      [newsId]
    );

    if (news.length === 0 || news[0].status !== 'voting') {
      canVote = false;
      reason = '新闻不在投票阶段';
    }

    // 检查是否为发布者
    if (news[0]?.publisher_openid === req.user.openid) {
      canVote = false;
      reason = '发布者不能投票自己的内容';
    }

    // 检查信用分
    const [users] = await req.db.query(
      'SELECT credit_score FROM users WHERE openid = ?',
      [req.user.openid]
    );

    if (users[0]?.credit_score < 0) {
      canVote = false;
      reason = '信用分不足';
    }

    res.json({
      code: 0,
      data: {
        hasVoted: hasVoted,
        myVote: myVote,
        canVote: canVote && !hasVoted,
        reason: reason
      }
    });
  } catch (err) {
    res.status(500).json({
      code: 500,
      message: '检查投票状态失败'
    });
  }
});

voteRouter.post('/submit', authMiddleware, async (req, res) => {
  try {
    const { newsId, voteType, reason, latitude, longitude } = req.body;

    // 检查投票资格
    // ...（详细的验证逻辑）

    // 记录投票
    const [result] = await req.db.query(
      `INSERT INTO votes
       (news_id, voter_openid, vote_type, reason, latitude, longitude, create_time)
       VALUES (?, ?, ?, ?, ?, ?, NOW())`,
      [newsId, req.user.openid, voteType, reason, latitude, longitude]
    );

    // 更新投票统计
    if (voteType === 'approve') {
      await req.db.query(
        'UPDATE news SET approve_votes = approve_votes + 1, total_votes = total_votes + 1 WHERE id = ?',
        [newsId]
      );
    } else {
      await req.db.query(
        'UPDATE news SET doubt_votes = doubt_votes + 1, total_votes = total_votes + 1 WHERE id = ?',
        [newsId]
      );
    }

    // 检查是否达到通过标准
    const [news] = await req.db.query(
      'SELECT * FROM news WHERE id = ?',
      [newsId]
    );

    const currentNews = news[0];
    const approveRate = (currentNews.approve_votes / currentNews.total_votes) * 100;

    if (approveRate >= currentNews.required_approve_rate) {
      // 投票通过
      await req.db.query(
        'UPDATE news SET status = ?, passed_time = NOW() WHERE id = ?',
        ['passed', newsId]
      );

      // 给投票用户加分
      // ...（加分逻辑）
    }

    // 投票奖励
    const reward = 1; // 基础奖励

    res.json({
      code: 0,
      message: '投票成功',
      data: {
        voteId: result.insertId,
        reward: reward
      }
    });
  } catch (err) {
    console.error('投票失败:', err);
    res.status(500).json({
      code: 500,
      message: '投票失败'
    });
  }
});

voteRouter.get('/stats', async (req, res) => {
  try {
    const { newsId } = req.query;

    const [news] = await req.db.query(
      'SELECT approve_votes, doubt_votes, total_votes, vote_end_time, required_approve_rate, status FROM news WHERE id = ?',
      [newsId]
    );

    if (news.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '新闻不存在'
      });
    }

    const currentNews = news[0];
    const remainingTime = new Date(currentNews.vote_end_time).getTime() - Date.now();

    res.json({
      code: 0,
      data: {
        totalVotes: currentNews.total_votes,
        approveVotes: currentNews.approve_votes,
        doubtVotes: currentNews.doubt_votes,
        approveRate: currentNews.total_votes > 0 ?
          Math.round((currentNews.approve_votes / currentNews.total_votes) * 100) : 0,
        doubtRate: currentNews.total_votes > 0 ?
          Math.round((currentNews.doubt_votes / currentNews.total_votes) * 100) : 0,
        remainingTime: remainingTime,
        status: currentNews.status
      }
    });
  } catch (err) {
    res.status(500).json({
      code: 500,
      message: '获取投票统计失败'
    });
  }
});

app.use(`/api/${API_VERSION}/vote`, voteRouter);

// 管理员路由 - 基础版本
const adminRouter = express.Router();
adminRouter.get('/check', async (req, res) => {
  try {
    const { openid } = req.query;

    const [admins] = await req.db.query(
      'SELECT * FROM admins WHERE openid = ? AND status = ?',
      [openid, 'active']
    );

    res.json({
      code: 0,
      data: {
        isAdmin: admins.length > 0
      }
    });
  } catch (err) {
    res.status(500).json({
      code: 500,
      message: '检查管理员权限失败'
    });
  }
});

adminRouter.get('/pending', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const [pendingNews] = await req.db.query(
      'SELECT * FROM news WHERE is_managed = ? AND status = ? ORDER BY create_time DESC',
      [true, 'pending']
    );

    res.json({
      code: 0,
      data: {
        list: pendingNews
      }
    });
  } catch (err) {
    res.status(500).json({
      code: 500,
      message: '获取待审核列表失败'
    });
  }
});

adminRouter.post('/invalidate', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { newsId, reason } = req.body;

    await req.db.query(
      'UPDATE news SET status = ?, invalidate_reason = ?, invalidate_time = NOW() WHERE id = ?',
      ['invalidated', reason, newsId]
    );

    res.json({
      code: 0,
      message: '作废成功'
    });
  } catch (err) {
    res.status(500).json({
      code: 500,
      message: '作废操作失败'
    });
  }
});

app.use(`/api/${API_VERSION}/admin`, adminRouter);

// ==================== WebSocket处理 ====================

wss.on('connection', (ws) => {
  console.log('WebSocket客户端连接');

  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);

      // 处理不同类型的消息
      switch (data.type) {
        case 'subscribe':
          // 订阅某个新闻的投票更新
          ws.newsId = data.newsId;
          break;
        case 'ping':
          ws.send(JSON.stringify({ type: 'pong' }));
          break;
        default:
          console.log('未知消息类型:', data.type);
      }
    } catch (err) {
      console.error('处理WebSocket消息失败:', err);
    }
  });

  ws.on('close', () => {
    console.log('WebSocket客户端断开');
  });
});

// 定时任务 - 检查投票结束的新闻
setInterval(async () => {
  try {
    const [expiredVotes] = await dbPool.query(
      'SELECT * FROM news WHERE status = ? AND vote_end_time <= NOW()',
      ['voting']
    );

    for (const news of expiredVotes) {
      const approveRate = (news.approve_votes / news.total_votes) * 100;

      if (approveRate >= news.required_approve_rate) {
        // 投票通过
        await dbPool.query(
          'UPDATE news SET status = ?, passed_time = NOW() WHERE id = ?',
          ['passed', news.id]
        );
      } else {
        // 投票失败，扣除信用分
        const mortgageScore = news.mortgage_multiplier * 100; // 基础100分

        await dbPool.query(
          'UPDATE news SET status = ?, rejected_time = NOW() WHERE id = ?',
          ['rejected', news.id]
        );

        await dbPool.query(
          'UPDATE users SET credit_score = credit_score - ? WHERE openid = ?',
          [mortgageScore, news.publisher_openid]
        );
      }

      // 通知订阅的用户
      wss.clients.forEach(client => {
        if (client.newsId === news.id) {
          client.send(JSON.stringify({
            type: 'voteEnded',
            newsId: news.id,
            status: approveRate >= news.required_approve_rate ? 'passed' : 'rejected'
          }));
        }
      });
    }
  } catch (err) {
    console.error('定时任务执行失败:', err);
  }
}, 60000); // 每分钟检查一次

// ==================== 错误处理 ====================

// 404处理
app.use((req, res, next) => {
  res.status(404).json({
    code: 404,
    message: '接口不存在',
    path: req.path
  });
});

// 全局错误处理
app.use((err, req, res, next) => {
  console.error('全局错误:', err);

  const statusCode = err.statusCode || 500;
  const message = err.message || '服务器内部错误';

  res.status(statusCode).json({
    code: statusCode,
    message: message,
    stack: ENV === 'development' ? err.stack : undefined
  });
});

// ==================== 启动服务器 ====================

async function startServer() {
  try {
    // 测试数据库连接
    const connection = await dbPool.getConnection();
    console.log('数据库连接成功');
    connection.release();

    // 启动HTTP服务器
    server.listen(PORT, () => {
      console.log(`服务器启动成功`);
      console.log(`环境: ${ENV}`);
      console.log(`端口: ${PORT}`);
      console.log(`API版本: ${API_VERSION}`);
      console.log(`访问地址: http://localhost:${PORT}`);
      console.log(`API地址: http://localhost:${PORT}/api/${API_VERSION}`);
    });

  } catch (err) {
    console.error('服务器启动失败:', err);
    process.exit(1);
  }
}

// 启动服务器
startServer();

// 进程异常处理
process.on('uncaughtException', (err) => {
  console.error('未捕获的异常:', err);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('未处理的Promise拒绝:', reason);
});

// 优雅关闭
process.on('SIGTERM', async () => {
  console.log('收到SIGTERM信号，开始优雅关闭...');

  // 关闭HTTP服务器
  server.close(() => {
    console.log('HTTP服务器已关闭');
  });

  // 关闭WebSocket服务器
  wss.close(() => {
    console.log('WebSocket服务器已关闭');
  });

  // 关闭数据库连接池
  await dbPool.end();
  console.log('数据库连接池已关闭');

  // 关闭Redis连接
  await redisClient.quit();
  console.log('Redis连接已关闭');

  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('收到SIGINT信号，开始优雅关闭...');

  server.close();
  wss.close();
  await dbPool.end();
  await redisClient.quit();

  process.exit(0);
});

// 导出app和server供其他模块使用
module.exports = { app, server, dbPool, redisClient, wss };
