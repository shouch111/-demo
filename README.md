# 咫尺天涯 - 基于地理共识的去中心化邻里信息平台

## 项目简介

**咫尺天涯**是一个基于微信小程序的去中心化邻里信息平台，采用"IP地理围栏 + 动态共识投票 + 信用抵押博弈"的创新机制，打造本地现场信息验证系统。

### 核心定位

- **形态**: 微信小程序
- **定位**: 本地现场信息验证系统（非传统资讯平台）
- **核心机制**: IP地理围栏 + 动态共识投票 + 信用抵押博弈
- **创新点**: 地理共识代审核、抵押式陪审团追惩、冷启动托管转区域自治

## 核心特性

### 1. 新闻发布与共识上链

- **定位校验**: 微信GPS定位 + GeoHash地理围栏
- **影响力分级**: 小/中/大事件，不同投票时间和认同比例要求
- **共识投票**: 推送事发地500-1000米用户进行验证
- **抵押机制**: 发布者抵押信用分，投票失败将扣除

### 2. 追惩法庭（咸鱼模式）

- **发起追惩**: 当地用户 + 信用分达标，需抵押对应分值
- **举证流程**: 最多3轮举证，24h倒计时，72h死线
- **陪审团裁决**: 11人陪审团投票，过半裁决
- **结算机制**: 追惩成功/失败，信用分转移

### 3. 信用分体系

- **初始分数**: 100分
- **加分机制**: 见证真实新闻、连续发布真实内容
- **扣分机制**: 虚假发布、追惩失败
- **权限限制**: 信用分不足将限制发布次数

### 4. 冷启动→区域自治

- **冷启动阶段**: 管理员审核要素齐全性，标记"系统托管"
- **自治触发**: 网格连续7天日活投票≥50人
- **熔断机制**: 连续3起大事件假新闻，恢复监管30天

## 技术架构

### 前端架构

```
miniprogram/
├── app.js              # 小程序入口
├── app.json            # 小程序配置
├── app.wxss            # 全局样式
├── pages/              # 页面目录
│   ├── index/          # 首页
│   ├── login/          # 登录页
│   ├── publish/        # 发布页
│   ├── detail/         # 详情页
│   ├── vote/           # 投票页
│   ├── court/          # 法庭页
│   ├── profile/        # 个人中心
│   └── admin/          # 管理员后台
├── components/         # 组件目录
├── utils/              # 工具类
│   ├── api.js          # API配置
│   └── util.js         # 工具函数
└── images/             # 图片资源
```

### 后端架构

```
server/
├── app.js              # 服务器入口
├── config/             # 配置文件
│   ├── database.js     # 数据库配置
│   ├── redis.js        # Redis配置
│   └── wechat.js       # 微信配置
├── routes/             # 路由目录
│   ├── auth.js         # 认证路由
│   ├── user.js         # 用户路由
│   ├── news.js         # 新闻路由
│   ├── vote.js         # 投票路由
│   ├── court.js        # 法庭路由
│   ├── admin.js        # 管理员路由
│   ├── upload.js       # 上传路由
│   └── message.js      # 消息路由
├── models/             # 数据模型
│   ├── User.js         # 用户模型
│   ├── News.js         # 新闻模型
│   ├── Vote.js         # 投票模型
│   ├── Court.js        # 法庭模型
│   └── Credit.js       # 信用分模型
├── services/           # 业务逻辑
│   ├── voteService.js  # 投票服务
│   ├── courtService.js # 法庭服务
│   ├── creditService.js # 信用分服务
│   ├── pushService.js  # 推送服务
│   └── locationService.js # 位置服务
├── utils/              # 工具类
│   ├── geohash.js      # GeoHash工具
│   ├── distance.js     # 距离计算
│   ├── validator.js    # 数据验证
│   └── logger.js       # 日志工具
├── middleware/         # 中间件
│   ├── auth.js         # 认证中间件
│   ├── admin.js        # 管理员中间件
│   ├── localUser.js    # 当地用户验证
│   └── errorHandler.js # 错误处理
└── uploads/            # 上传文件目录
```

### 数据库设计

```
database/
├── schema.sql          # 数据库结构
├── init.sql            # 初始化数据
└── migrations/         # 迁移脚本
```

## 功能模块说明

### 1. 首页模块

- **功能**: 新闻列表展示、筛选排序、定位验证
- **文件**: `pages/index/index.*`
- **关键功能**:
  - 定位授权与刷新
  - 新闻列表加载与分页
  - 影响力等级筛选
  - 投票状态筛选
  - 距离/时间排序

### 2. 登录模块

- **功能**: 微信登录、授权定位、用户信息完善
- **文件**: `pages/login/login.*`
- **关键功能**:
  - 微信一键登录
  - 定位授权引导
  - 用户信息获取（getUserProfile）
  - 分步登录流程

### 3. 发布模块

- **功能**: 新闻发布、影响力等级选择、图片上传
- **文件**: `pages/publish/publish.*`
- **关键功能**:
  - 影响力等级选择（小/中/大）
  - 内容表单填写
  - 图片证据上传
  - 系统建议生成
  - 冷启动状态检查

### 4. 详情模块

- **功能**: 新闻详情查看、投票参与、追惩发起
- **文件**: `pages/detail/detail.*`
- **关键功能**:
  - 新闻详情展示
  - 投票状态实时更新
  - 投票参与（认同/存疑）
  - 追惩发起入口
  - 评论互动

### 5. 投票模块

- **功能**: 投票详情、投票提交、投票统计
- **文件**: `pages/vote/vote.*`
- **关键功能**:
  - 投票资格检查
  - 投票提交（认同/存疑）
  - 投票统计实时刷新
  - 投票结果预估
  - 投票历史查看

### 6. 法庭模块

- **功能**: 追惩发起、举证提交、陪审团投票
- **文件**: `pages/court/court.*`
- **关键功能**:
  - 发起追惩表单
  - 举证轮次管理
  - 陪审员投票
  - 法庭结算查看
  - 证据展示

### 7. 个人中心模块

- **功能**: 用户信息、信用分、发布记录
- **文件**: `pages/profile/profile.*`
- **关键功能**:
  - 用户信息展示与编辑
  - 信用分等级显示
  - 发布记录查看
  - 投票记录查看
  - 法庭参与记录

### 8. 管理员后台模块

- **功能**: 待审核、区域自治、数据统计
- **文件**: `pages/admin/admin.*`
- **关键功能**:
  - 待审核内容列表
  - 审核操作（通过/驳回/作废）
  - 区域自治开关
  - 数据统计查看
  - 反作弊监控

## 安装和部署指南

### 前端部署

#### 1. 环境准备

```bash
# 安装微信开发者工具
# 下载地址: https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html

# 注册微信小程序
# 访问: https://mp.weixin.qq.com/
```

#### 2. 配置微信小程序

1. 在微信公众平台获取AppID和AppSecret
2. 在`project.config.json`中配置AppID
3. 配置服务器域名（request合法域名、uploadFile合法域名）

#### 3. 导入项目

1. 打开微信开发者工具
2. 选择"导入项目"
3. 选择`miniprogram`目录
4. 填写AppID
5. 点击"导入"

#### 4. 配置API地址

在`miniprogram/utils/api.js`中修改API_BASE_URL:

```javascript
const API_BASE_URL = 'https://your-api-domain.com' // 生产环境
// const API_BASE_URL = 'https://test-api-domain.com' // 测试环境
// const API_BASE_URL = 'http://localhost:3000' // 开发环境
```

#### 5. 配置腾讯地图Key

在以下文件中替换腾讯地图Key:
- `miniprogram/app.js` (YOUR_TENCENT_MAP_KEY)
- `miniprogram/pages/login/login.js` (YOUR_TENCENT_MAP_KEY)
- `miniprogram/pages/publish/publish.js` (YOUR_TENCENT_MAP_KEY)

### 后端部署

#### 1. 环境准备

```bash
# 安装Node.js (推荐v16+)
# 下载地址: https://nodejs.org/

# 安装MySQL (推荐v8.0+)
# 下载地址: https://dev.mysql.com/downloads/

# 安装Redis (推荐v6+)
# 下载地址: https://redis.io/download
```

#### 2. 安装依赖

```bash
cd server

# 创建package.json
npm init -y

# 安装必要依赖
npm install express mysql2 redis ws helmet cors morgan compression express-rate-limit body-parser

# 安装开发依赖
npm install --save-dev nodemon eslint
```

#### 3. 配置环境变量

创建`.env`文件:

```bash
# 环境
NODE_ENV=production

# 端口
PORT=3000

# 数据库配置
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=zhichi_tianya

# Redis配置
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0

# 微信小程序配置
WX_APPID=your_appid
WX_SECRET=your_secret

# 腾讯地图配置
TENCENT_MAP_KEY=your_map_key

# CORS配置
CORS_ORIGIN=https://your-domain.com
```

#### 4. 初始化数据库

```bash
# 创建数据库
mysql -u root -p -e "CREATE DATABASE zhichi_tianya CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# 导入数据库结构
mysql -u root -p zhichi_tianya < database/schema.sql

# 导入初始化数据（可选）
mysql -u root -p zhichi_tianya < database/init.sql
```

#### 5. 启动服务器

```bash
# 开发环境（使用nodemon自动重启）
npm run dev

# 生产环境
npm start

# 或使用PM2
pm2 start server/app.js --name zhichi-tianya
```

### 生产环境部署建议

#### 1. 使用Nginx反向代理

```nginx
server {
    listen 80;
    server_name your-api-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    location /uploads/ {
        alias /path/to/server/uploads/;
        expires 30d;
    }
}
```

#### 2. 使用SSL证书

```bash
# 使用Let's Encrypt获取免费SSL证书
sudo certbot --nginx -d your-api-domain.com
```

#### 3. 使用PM2管理进程

```bash
# 安装PM2
npm install -g pm2

# 启动应用
pm2 start server/app.js --name zhichi-tianya

# 查看状态
pm2 status

# 查看日志
pm2 logs zhichi-tianya

# 设置开机自启
pm2 startup
pm2 save
```

## 开发指南

### 代码规范

#### JavaScript规范

- 使用ES6+语法
- 使用async/await处理异步
- 使用const/let，避免var
- 函数命名使用驼峰式
- 常量使用全大写

#### 组件规范

- 组件命名使用PascalCase
- 单文件组件结构: .js, .json, .wxml, .wxss
- 使用setData更新数据
- 避免在onLoad中执行耗时操作

#### API规范

- RESTful风格
- 统一响应格式:
  ```javascript
  {
    code: 0,        // 0表示成功，其他表示错误
    message: '',    // 提示信息
    data: {}        // 数据对象
  }
  ```

### Git提交规范

```bash
# 提交格式
<type>(<scope>): <subject>

# 类型
feat:     新功能
fix:      修复bug
docs:     文档更新
style:    代码格式
refactor: 重构
test:     测试
chore:    构建/工具

# 示例
feat(vote): 添加投票统计实时刷新功能
fix(login): 修复定位授权失败问题
docs(readme): 更新部署指南
```

### 开发流程

1. **需求分析**: 理解功能需求，确认技术方案
2. **设计评审**: 设计数据结构和API接口
3. **编码实现**: 按照规范编写代码
4. **单元测试**: 编写测试用例，确保功能正确
5. **代码审查**: 提交Pull Request，进行代码审查
6. **集成测试**: 在测试环境验证功能
7. **部署上线**: 部署到生产环境

## API文档概览

### 认证接口

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/v1/auth/login | 微信登录 |
| POST | /api/v1/auth/logout | 退出登录 |

### 用户接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/v1/user/info | 获取用户信息 |
| GET | /api/v1/user/credit | 获取信用分 |
| POST | /api/v1/user/update | 更新用户信息 |
| GET | /api/v1/user/news | 获取发布记录 |
| GET | /api/v1/user/votes | 获取投票记录 |
| GET | /api/v1/user/courts | 获取法庭记录 |

### 新闻接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/v1/news/list | 获取新闻列表 |
| GET | /api/v1/news/detail | 获取新闻详情 |
| POST | /api/v1/news/publish | 发布新闻 |
| POST | /api/v1/news/comment | 发表评论 |
| GET | /api/v1/news/comments | 获取评论列表 |

### 投票接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/v1/vote/info | 获取投票信息 |
| GET | /api/v1/vote/check | 检查投票资格 |
| POST | /api/v1/vote/submit | 提交投票 |
| GET | /api/v1/vote/stats | 获取投票统计 |

### 法庭接口

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/v1/court/initiate | 发起追惩 |
| GET | /api/v1/court/detail | 获取法庭详情 |
| POST | /api/v1/court/evidence | 提交举证 |
| POST | /api/v1/court/jury-vote | 陪审员投票 |
| GET | /api/v1/court/check | 检查追惩资格 |

### 管理员接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/v1/admin/check | 检查管理员权限 |
| GET | /api/v1/admin/pending | 获取待审核列表 |
| POST | /api/v1/admin/audit | 审核内容 |
| POST | /api/v1/admin/invalidate | 作废内容 |
| POST | /api/v1/admin/auto-governance | 区域自治开关 |
| GET | /api/v1/admin/stats | 获取统计数据 |
| GET | /api/v1/admin/anti-cheat | 获取反作弊数据 |

## 数据库设计

### 核心表结构

#### users - 用户表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT | 主键 |
| openid | VARCHAR(64) | 微信openid |
| session_key | VARCHAR(64) | 微信session_key |
| nickname | VARCHAR(100) | 昵称 |
| avatar | VARCHAR(255) | 头像URL |
| credit_score | INT | 信用分 |
| status | VARCHAR(20) | 状态 |
| create_time | DATETIME | 创建时间 |
| update_time | DATETIME | 更新时间 |

#### news - 新闻表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT | 主键 |
| title | VARCHAR(100) | 标题 |
| content | TEXT | 内容 |
| level | VARCHAR(20) | 影响力等级 |
| images | JSON | 图片列表 |
| evidence | JSON | 证据列表 |
| contact_info | VARCHAR(100) | 联系方式 |
| location_name | VARCHAR(255) | 位置名称 |
| latitude | DECIMAL(10,6) | 纬度 |
| longitude | DECIMAL(10,6) | 经度 |
| geo_hash | VARCHAR(12) | GeoHash |
| publisher_openid | VARCHAR(64) | 发布者openid |
| status | VARCHAR(20) | 状态 |
| vote_start_time | DATETIME | 投票开始时间 |
| vote_end_time | DATETIME | 投票结束时间 |
| approve_votes | INT | 认同票数 |
| doubt_votes | INT | 存疑票数 |
| total_votes | INT | 总票数 |
| required_approve_rate | INT | 要求认同比例 |
| mortgage_multiplier | INT | 抵押倍数 |
| is_managed | BOOLEAN | 是否托管 |
| create_time | DATETIME | 创建时间 |

#### votes - 投票表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT | 主键 |
| news_id | INT | 新闻ID |
| voter_openid | VARCHAR(64) | 投票者openid |
| vote_type | VARCHAR(20) | 投票类型 |
| reason | TEXT | 投票理由 |
| latitude | DECIMAL(10,6) | 纬度 |
| longitude | DECIMAL(10,6) | 经度 |
| wifi_hash | VARCHAR(64) | WiFi哈希 |
| create_time | DATETIME | 创建时间 |

#### courts - 法庭表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT | 主键 |
| news_id | INT | 新闻ID |
| initiator_openid | VARCHAR(64) | 发起者openid |
| reason | TEXT | 追惩理由 |
| mortgage_score | INT | 抵押分数 |
| status | VARCHAR(20) | 状态 |
| current_round | INT | 当前举证轮次 |
| initiator_deadline | DATETIME | 发起者举证截止 |
| publisher_deadline | DATETIME | 发布者举证截止 |
| voting_deadline | DATETIME | 投票截止 |
| result | VARCHAR(20) | 结果 |
| create_time | DATETIME | 创建时间 |

#### jury_members - 陪审员表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT | 主键 |
| court_id | INT | 法庭ID |
| openid | VARCHAR(64) | 陪审员openid |
| status | VARCHAR(20) | 状态 |
| vote | VARCHAR(20) | 投票结果 |
| reward | INT | 奖励分数 |
| create_time | DATETIME | 创建时间 |

#### credit_history - 信用分历史表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT | 主键 |
| openid | VARCHAR(64) | 用户openid |
| change | INT | 变化分数 |
| reason | VARCHAR(255) | 变化原因 |
| related_id | INT | 关联ID |
| related_type | VARCHAR(20) | 关联类型 |
| create_time | DATETIME | 创建时间 |

#### admins - 管理员表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT | 主键 |
| openid | VARCHAR(64) | 微信openid |
| level | INT | 管理员等级 |
| status | VARCHAR(20) | 状态 |
| create_time | DATETIME | 创建时间 |

#### regions - 区域表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT | 主键 |
| grid_id | VARCHAR(12) | 网格ID(GeoHash) |
| name | VARCHAR(255) | 区域名称 |
| is_auto_governance | BOOLEAN | 是否自治 |
| daily_vote_count | INT | 日投票数 |
| last_active_time | DATETIME | 最后活跃时间 |
| create_time | DATETIME | 创建时间 |

## 配置说明

### 影响力等级配置

| 等级 | 投票时间 | 认同比例 | 抵押倍数 | 推送范围 | 适用场景 |
|------|----------|----------|----------|----------|----------|
| 小 | 15分钟 | ≥50% | 1倍 | 500米 | 邻里小事、社区通知 |
| 中 | 45分钟 | ≥60% | 3倍 | 800米 | 社区重要事件 |
| 大 | 2小时 | ≥75% | 5倍 | 1000米 | 重大事件、紧急情况 |

### 信用分权限配置

| 权限 | 最低分数 | 说明 |
|------|----------|------|
| 发布内容 | 0分 | 基础权限 |
| 参与投票 | 0分 | 基础权限 |
| 发起追惩 | 60分 | 需要一定信用 |
| 成为陪审员 | 80分 | 需要较高信用 |

### 区域自治配置

| 参数 | 默认值 | 说明 |
|------|--------|------|
| 日活阈值 | 50人 | 连续7天日活投票≥50人触发自治 |
| 熔断阈值 | 3起 | 连续3起大事件假新闻触发熔断 |
| 熔断时长 | 30天 | 熔断后恢复监管30天 |

### 系统配置参数

在`server/app.js`中可配置的系统参数:

```javascript
const SYSTEM_CONFIG = {
  // 投票配置
  smallEventVoteTime: 15,        // 小事件投票时间（分钟）
  mediumEventVoteTime: 45,       // 中事件投票时间（分钟）
  largeEventVoteTime: 120,       // 大事件投票时间（分钟）
  
  smallEventApproveRate: 50,     // 小事件认同比例（%）
  mediumEventApproveRate: 60,    // 中事件认同比例（%）
  largeEventApproveRate: 75,     // 大事件认同比例（%）
  
  // 法庭配置
  jurySize: 11,                  // 陪审团人数
  maxEvidenceRounds: 3,          // 最大举证轮次
  evidenceRoundTime: 24,         // 举证轮次时间（小时）
  evidenceDeadline: 72,          // 举证死线（小时）
  
  // 区域自治配置
  autoGovernanceThreshold: 50,   // 日活阈值
  autoGovernanceDays: 7,         // 连续天数
  coldStartLimit: 100,           // 冷启动上限
  
  // 反作弊配置
  sameWifiWeight: 0.5,           // 同WiFi权重
  maxVotesPerUser: 100,          // 单用户最大投票数
};
```

## 测试指南

### 单元测试

```bash
# 安装测试框架
npm install --save-dev jest supertest

# 运行测试
npm test

# 测试覆盖率
npm run test:coverage
```

### 测试用例示例

```javascript
// tests/vote.test.js
const request = require('supertest');
const app = require('../server/app');

describe('投票功能测试', () => {
  test('检查投票资格', async () => {
    const res = await request(app)
      .get('/api/v1/vote/check')
      .query({ newsId: 1 })
      .set('Authorization', 'Bearer test_token');
    
    expect(res.statusCode).toBe(200);
    expect(res.body.code).toBe(0);
    expect(res.body.data).toHaveProperty('canVote');
  });
  
  test('提交投票', async () => {
    const res = await request(app)
      .post('/api/v1/vote/submit')
      .send({
        newsId: 1,
        voteType: 'approve',
        latitude: 39.9042,
        longitude: 116.4074
      })
      .set('Authorization', 'Bearer test_token');
    
    expect(res.statusCode).toBe(200);
    expect(res.body.code).toBe(0);
    expect(res.body.data).toHaveProperty('voteId');
  });
});
```

### 性能测试

```bash
# 使用Apache Bench进行压力测试
ab -n 1000 -c 100 http://localhost:3000/api/v1/news/list?latitude=39.9042&longitude=116.4074

# 使用wrk进行性能测试
wrk -t12 -c400 -d30s http://localhost:3000/api/v1/news/list
```

## 常见问题

### 1. 定位授权失败

**问题**: 用户拒绝定位授权，无法使用核心功能

**解决方案**:
- 在登录页面引导用户授权
- 提供详细的使用说明
- 允许用户稍后授权，但限制部分功能

### 2. 投票范围内判断不准确

**问题**: 用户在投票范围内但系统判断不在范围内

**解决方案**:
- 使用更精确的GeoHash计算
- 提供手动刷新定位功能
- 显示实际距离供用户参考

### 3. 信用分计算错误

**问题**: 信用分变化不及时或计算错误

**解决方案**:
- 使用Redis缓存信用分
- 定时任务批量更新信用分
- 提供信用分历史查询

### 4. 投票统计不实时

**问题**: 投票统计数据更新不及时

**解决方案**:
- 使用WebSocket实时推送
- 前端定时刷新（5秒间隔）
- 优化数据库查询性能

### 5. 图片上传失败

**问题**: 图片上传超时或失败

**解决方案**:
- 增加上传超时时间
- 提供图片压缩功能
- 使用CDN加速上传

## 性能优化建议

### 1. 数据库优化

- 为常用查询字段添加索引（geo_hash, status, create_time）
- 使用读写分离
- 使用连接池管理连接
- 定期清理历史数据

### 2. 缓存优化

- 使用Redis缓存热点数据
- 缓存用户信用分
- 缓存新闻详情
- 缓存投票统计

### 3. 接口优化

- 使用分页查询
- 限制返回字段
- 使用Gzip压缩
- 使用CDN加速静态资源

### 4. 前端优化

- 使用图片懒加载
- 使用列表虚拟滚动
- 减少setData调用频率
- 使用组件化开发

## 安全注意事项

### 1. 数据安全

- 对敏感数据加密存储
- 使用HTTPS传输
- 验证用户身份
- 防止SQL注入

### 2. 业务安全

- 验证定位真实性
- 检测异常投票行为
- 防止刷信用分
- 监控恶意追惩

### 3. 系统安全

- 限制请求频率
- 验证请求参数
- 使用Helmet中间件
- 定期更新依赖

## MVP开发排期

### P0（1周） - 基础框架

- **目标**: 建立项目框架，实现基础功能
- **内容**:
  - 小程序基础框架搭建
  - 登录/定位/发布/详情页面开发
  - 后端API基础框架搭建
  - 数据库基础表结构创建

### P1（2周） - 共识投票

- **目标**: 实现核心投票功能
- **内容**:
  - 投票资格验证
  - 投票提交与统计
  - 投票结果计算
  - 投票推送通知
  - 信用分基础加减

### P2（2周） - 信用+法庭

- **目标**: 完善信用分体系和追惩法庭
- **内容**:
  - 信用分完整逻辑
  - 追惩发起流程
  - 举证轮次管理
  - 陪审团抽选与投票
  - 法庭结算逻辑

### P3（1周） - 管理员后台

- **目标**: 完成管理员功能和系统配置
- **内容**:
  - 待审核列表管理
  - 区域自治开关
  - 数据统计展示
  - 反作弊监控
  - 系统配置管理

## 贡献指南

### 如何贡献

1. Fork项目仓库
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'feat: 添加某某功能'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 提交Pull Request

### 代码审查标准

- 代码符合项目规范
- 功能经过测试验证
- 添加必要的文档说明
- 不破坏现有功能
- 性能影响可接受

### 问题反馈

- 使用GitHub Issues反馈问题
- 提供详细的问题描述
- 附上相关日志或截图
- 说明复现步骤

## 许可证

本项目采用 MIT 许可证。详见 LICENSE 文件。

## 联系方式

- **项目负责人**: [项目团队]
- **技术支持**: [技术支持邮箱]
- **文档地址**: [文档网址]
- **演示地址**: [演示网址]

---

**咫尺天涯** - 让本地真实信息触手可及

基于地理共识 · 邻里真实信息 · 去中心化验证