-- 咫尺天涯数据库设计
-- 基于地理共识的去中心化邻里信息平台
-- 创建时间: 2024

-- ==================== 数据库创建 ====================
CREATE DATABASE IF NOT EXISTS zhichi_tianya DEFAULT CHARSET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE zhichi_tianya;

-- ==================== 用户相关表 ====================

-- 1. 用户表
CREATE TABLE IF NOT EXISTS users (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '用户ID',
  openid VARCHAR(64) UNIQUE NOT NULL COMMENT '微信openid',
  session_key VARCHAR(128) COMMENT '微信session_key',
  unionid VARCHAR(64) COMMENT '微信unionid',
  nickname VARCHAR(50) COMMENT '昵称',
  avatar VARCHAR(255) COMMENT '头像URL',
  phone VARCHAR(11) COMMENT '手机号',
  credit_score INT DEFAULT 100 COMMENT '信用分（初始100分）',
  credit_level ENUM('excellent', 'good', 'normal', 'poor') DEFAULT 'normal' COMMENT '信用等级',

  -- 权限状态
  can_publish BOOLEAN DEFAULT TRUE COMMENT '是否可发布',
  can_vote BOOLEAN DEFAULT TRUE COMMENT '是否可投票',
  can_initiate_court BOOLEAN DEFAULT TRUE COMMENT '是否可发起追惩',
  can_be_jury BOOLEAN DEFAULT TRUE COMMENT '是否可成为陪审员',
  publish_limit_count INT DEFAULT 0 COMMENT '发布次数限制（违规后）',

  -- 统计数据
  publish_count INT DEFAULT 0 COMMENT '发布次数',
  vote_count INT DEFAULT 0 COMMENT '投票次数',
  witness_count INT DEFAULT 0 COMMENT '见证次数',
  court_initiate_count INT DEFAULT 0 COMMENT '发起追惩次数',
  jury_count INT DEFAULT 0 COMMENT '陪审次数',
  total_reward INT DEFAULT 0 COMMENT '总奖励信用分',

  -- 其他信息
  register_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '注册时间',
  last_login_time DATETIME COMMENT '最后登录时间',
  last_active_time DATETIME COMMENT '最后活跃时间',
  last_location_lat DECIMAL(10, 7) COMMENT '最后位置纬度',
  last_location_lng DECIMAL(10, 7) COMMENT '最后位置经度',
  last_geohash VARCHAR(12) COMMENT '最后位置GeoHash',
  status ENUM('active', 'banned', 'deleted') DEFAULT 'active' COMMENT '状态',
  ban_reason VARCHAR(255) COMMENT '封禁理由',
  ban_time DATETIME COMMENT '封禁时间',

  INDEX idx_openid (openid),
  INDEX idx_credit_score (credit_score),
  INDEX idx_geohash (last_geohash),
  INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户表';

-- 2. 信用分历史表
CREATE TABLE IF NOT EXISTS credit_history (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '记录ID',
  user_openid VARCHAR(64) NOT NULL COMMENT '用户openid',
  change_type ENUM(
    'init', 'vote_reward', 'witness_reward', 'court_initiate', 'court_success',
    'court_fail', 'jury_reward', 'publish_fail', 'fake_content', 'admin_penalty',
    'admin_bonus'
  ) NOT NULL COMMENT '变动类型',
  change_amount INT NOT NULL COMMENT '变动数量（正数为增加，负数为减少）',
  before_score INT NOT NULL COMMENT '变动前分数',
  after_score INT NOT NULL COMMENT '变动后分数',
  related_type VARCHAR(20) COMMENT '关联类型',
  related_id BIGINT COMMENT '关联ID',
  reason VARCHAR(255) COMMENT '变动理由',
  create_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',

  INDEX idx_user_openid (user_openid),
  INDEX idx_create_time (create_time),
  INDEX idx_related (related_type, related_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='信用分历史表';

-- ==================== 新闻内容相关表 ====================

-- 3. 新闻表
CREATE TABLE IF NOT EXISTS news (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '新闻ID',

  -- 基本信息
  title VARCHAR(100) NOT NULL COMMENT '标题',
  content TEXT NOT NULL COMMENT '内容描述',
  images JSON COMMENT '图片列表',
  evidence JSON COMMENT '证据链接列表',
  contact_info VARCHAR(50) COMMENT '联系方式',

  -- 影响力等级
  level ENUM('small', 'medium', 'large') NOT NULL COMMENT '影响力等级',
  required_approve_rate INT NOT NULL COMMENT '需要认同比例（%）',
  mortgage_multiplier INT NOT NULL COMMENT '信用抵押倍数',

  -- 位置信息
  location_name VARCHAR(100) COMMENT '位置名称',
  poi_name VARCHAR(50) COMMENT 'POI名称',
  latitude DECIMAL(10, 7) NOT NULL COMMENT '纬度',
  longitude DECIMAL(10, 7) NOT NULL COMMENT '经度',
  geohash VARCHAR(12) NOT NULL COMMENT 'GeoHash编码',
  grid_id VARCHAR(20) COMMENT '网格ID',

  -- 发布者信息
  publisher_openid VARCHAR(64) NOT NULL COMMENT '发布者openid',

  -- 状态信息
  status ENUM(
    'pending', 'voting', 'passed', 'rejected', 'invalidated',
    'special_approved', 'deleted'
  ) DEFAULT 'voting' COMMENT '状态',

  -- 投票信息
  vote_start_time DATETIME COMMENT '投票开始时间',
  vote_end_time DATETIME COMMENT '投票结束时间',
  vote_duration INT COMMENT '投票时长（分钟）',
  total_votes INT DEFAULT 0 COMMENT '总投票数',
  approve_votes INT DEFAULT 0 COMMENT '认同票数',
  doubt_votes INT DEFAULT 0 COMMENT '存疑票数',
  current_approve_rate DECIMAL(5, 2) DEFAULT 0 COMMENT '当前认同率',

  -- 通过/驳回信息
  passed_time DATETIME COMMENT '通过时间',
  rejected_time DATETIME COMMENT '驳回时间',
  witness_count INT DEFAULT 0 COMMENT '见证人数',
  credit_deducted INT COMMENT '扣除信用分',

  -- 作废信息
  invalidate_reason VARCHAR(255) COMMENT '作废理由',
  invalidate_time DATETIME COMMENT '作废时间',
  invalidate_admin_openid VARCHAR(64) COMMENT '作废管理员openid',

  -- 冷启动标记
  is_managed BOOLEAN DEFAULT FALSE COMMENT '是否系统托管（冷启动）',
  managed_reason VARCHAR(100) COMMENT '托管理由',

  -- 追惩统计
  court_count INT DEFAULT 0 COMMENT '追惩次数',
  court_success_count INT DEFAULT 0 COMMENT '追惩成功次数',

  -- 其他统计
  comment_count INT DEFAULT 0 COMMENT '评论数',
  share_count INT DEFAULT 0 COMMENT '分享数',
  view_count INT DEFAULT 0 COMMENT '浏览数',

  -- 时间信息
  create_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  update_time DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',

  INDEX idx_publisher (publisher_openid),
  INDEX idx_status (status),
  INDEX idx_level (level),
  INDEX idx_geohash (geohash),
  INDEX idx_grid (grid_id),
  INDEX idx_create_time (create_time),
  INDEX idx_vote_end_time (vote_end_time),
  INDEX idx_location (latitude, longitude),
  INDEX idx_managed (is_managed)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='新闻表';

-- 4. 新闻评论表
CREATE TABLE IF NOT EXISTS news_comments (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '评论ID',
  news_id BIGINT NOT NULL COMMENT '新闻ID',
  author_openid VARCHAR(64) NOT NULL COMMENT '评论者openid',
  content VARCHAR(500) NOT NULL COMMENT '评论内容',
  reply_to_id BIGINT COMMENT '回复的评论ID',
  reply_to_openid VARCHAR(64) COMMENT '回复的用户openid',
  reply_to_name VARCHAR(50) COMMENT '回复的用户昵称',

  like_count INT DEFAULT 0 COMMENT '点赞数',
  status ENUM('active', 'deleted') DEFAULT 'active' COMMENT '状态',
  create_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',

  INDEX idx_news (news_id),
  INDEX idx_author (author_openid),
  INDEX idx_create_time (create_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='新闻评论表';

-- ==================== 投票相关表 ====================

-- 5. 投票记录表
CREATE TABLE IF NOT EXISTS votes (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '投票ID',
  news_id BIGINT NOT NULL COMMENT '新闻ID',
  voter_openid VARCHAR(64) NOT NULL COMMENT '投票者openid',
  vote_type ENUM('approve', 'doubt') NOT NULL COMMENT '投票类型',
  reason VARCHAR(255) COMMENT '投票理由（存疑时必填）',

  -- 位置验证
  latitude DECIMAL(10, 7) NOT NULL COMMENT '投票时纬度',
  longitude DECIMAL(10, 7) NOT NULL COMMENT '投票时经度',
  geohash VARCHAR(12) NOT NULL COMMENT '投票时GeoHash',
  distance_to_news INT COMMENT '与新闻位置距离（米）',
  in_vote_range BOOLEAN DEFAULT TRUE COMMENT '是否在投票范围内',

  -- WiFi信息（反作弊）
  wifi_bssid VARCHAR(64) COMMENT 'WiFi BSSID',
  wifi_name VARCHAR(50) COMMENT 'WiFi名称',

  -- 奖励信息
  reward_amount INT DEFAULT 0 COMMENT '奖励信用分',
  rewarded BOOLEAN DEFAULT FALSE COMMENT '是否已奖励',

  -- 时间信息
  create_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '投票时间',

  -- 异常标记
  is_abnormal BOOLEAN DEFAULT FALSE COMMENT '是否异常',
  abnormal_reason VARCHAR(100) COMMENT '异常理由',

  UNIQUE KEY uk_news_voter (news_id, voter_openid),
  INDEX idx_news (news_id),
  INDEX idx_voter (voter_openid),
  INDEX idx_vote_type (vote_type),
  INDEX idx_geohash (geohash),
  INDEX idx_wifi (wifi_bssid),
  INDEX idx_create_time (create_time),
  INDEX idx_abnormal (is_abnormal)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='投票记录表';

-- 6. 投票推送记录表
CREATE TABLE IF NOT EXISTS vote_notifications (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '推送ID',
  news_id BIGINT NOT NULL COMMENT '新闻ID',
  user_openid VARCHAR(64) NOT NULL COMMENT '推送用户openid',
  push_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '推送时间',
  read_time DATETIME COMMENT '阅读时间',
  voted BOOLEAN DEFAULT FALSE COMMENT '是否已投票',

  INDEX idx_news (news_id),
  INDEX idx_user (user_openid),
  INDEX idx_push_time (push_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='投票推送记录表';

-- ==================== 追惩法庭相关表 ====================

-- 7. 法庭表
CREATE TABLE IF NOT EXISTS courts (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '法庭ID',
  news_id BIGINT NOT NULL COMMENT '新闻ID',

  -- 发起者信息
  initiator_openid VARCHAR(64) NOT NULL COMMENT '发起者openid',
  initiate_reason TEXT NOT NULL COMMENT '发起理由',
  initiate_evidence_images JSON COMMENT '发起证据图片',
  initiate_evidence_links JSON COMMENT '发起证据链接',
  mortgage_score INT NOT NULL COMMENT '抵押信用分',

  -- 当前轮次
  current_round INT DEFAULT 1 COMMENT '当前举证轮次',
  max_rounds INT DEFAULT 3 COMMENT '最大举证轮次',

  -- 举证阶段
  initiator_round_deadline DATETIME COMMENT '发起者本轮举证截止时间',
  publisher_round_deadline DATETIME COMMENT '发布者本轮举证截止时间',
  initiator_submitted BOOLEAN DEFAULT FALSE COMMENT '发起者本轮是否已提交',
  publisher_submitted BOOLEAN DEFAULT FALSE COMMENT '发布者本轮是否已提交',

  -- 陪审团信息
  jury_voting_start_time DATETIME COMMENT '陪审团投票开始时间',
  jury_voting_end_time DATETIME COMMENT '陪审团投票结束时间',
  jury_total INT DEFAULT 11 COMMENT '陪审团总人数',
  jury_voted_count INT DEFAULT 0 COMMENT '已投票人数',
  approve_votes INT DEFAULT 0 COMMENT '认同追惩票数',
  reject_votes INT DEFAULT 0 COMMENT '反对追惩票数',

  -- 法庭状态
  status ENUM(
    'pending', 'evidence_phase', 'jury_voting',
    'settled', 'dismissed'
  ) DEFAULT 'pending' COMMENT '状态',
  result ENUM('success', 'fail', 'timeout') COMMENT '结果',

  -- 结算信息
  settlement_time DATETIME COMMENT '结算时间',
  publisher_penalty INT COMMENT '发布者扣除分数',
  initiator_reward INT COMMENT '发起者奖励分数',
  jury_rewards JSON COMMENT '陪审员奖励列表',

  -- 时间信息
  create_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  update_time DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  final_deadline DATETIME COMMENT '最终死线（72小时）',

  INDEX idx_news (news_id),
  INDEX idx_initiator (initiator_openid),
  INDEX idx_status (status),
  INDEX idx_create_time (create_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='法庭表';

-- 8. 举证记录表
CREATE TABLE IF NOT EXISTS court_evidence (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '举证ID',
  court_id BIGINT NOT NULL COMMENT '法庭ID',
  round INT NOT NULL COMMENT '举证轮次',
  party ENUM('initiator', 'publisher') NOT NULL COMMENT '当事方',
  submitter_openid VARCHAR(64) NOT NULL COMMENT '提交者openid',
  description TEXT NOT NULL COMMENT '举证描述',
  images JSON COMMENT '举证图片',
  links JSON COMMENT '举证链接',
  submit_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '提交时间',

  INDEX idx_court (court_id),
  INDEX idx_round (round),
  INDEX idx_party (party),
  INDEX idx_submit_time (submit_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='举证记录表';

-- 9. 陪审团成员表
CREATE TABLE IF NOT EXISTS jury_members (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '陪审员ID',
  court_id BIGINT NOT NULL COMMENT '法庭ID',
  juror_openid VARCHAR(64) NOT NULL COMMENT '陪审员openid',

  -- 陪审员状态
  status ENUM('selected', 'pending', 'voted', 'excused') DEFAULT 'selected' COMMENT '状态',
  vote ENUM('approve', 'reject') COMMENT '投票结果',
  vote_time DATETIME COMMENT '投票时间',

  -- 奖励信息
  is_correct BOOLEAN COMMENT '是否正确投票',
  reward_amount INT DEFAULT 0 COMMENT '奖励分数',
  rewarded BOOLEAN DEFAULT FALSE COMMENT '是否已奖励',

  -- 抽选信息
  select_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '抽选时间',
  select_reason VARCHAR(100) COMMENT '抽选理由',

  UNIQUE KEY uk_court_juror (court_id, juror_openid),
  INDEX idx_court (court_id),
  INDEX idx_juror (juror_openid),
  INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='陪审团成员表';

-- ==================== 区域管理相关表 ====================

-- 10. 区域网格表
CREATE TABLE IF NOT EXISTS region_grids (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '网格ID',
  grid_id VARCHAR(20) UNIQUE NOT NULL COMMENT '网格标识',
  geohash_prefix VARCHAR(6) NOT NULL COMMENT 'GeoHash前缀',

  -- 区域信息
  center_lat DECIMAL(10, 7) COMMENT '中心纬度',
  center_lng DECIMAL(10, 7) COMMENT '中心经度',
  area_name VARCHAR(50) COMMENT '区域名称',

  -- 自治状态
  is_auto_governance BOOLEAN DEFAULT FALSE COMMENT '是否区域自治',
  auto_governance_start_time DATETIME COMMENT '自治开始时间',
  auto_governance_trigger_date DATE COMMENT '触发自治日期',
  daily_active_voters INT DEFAULT 0 COMMENT '日活投票人数',

  -- 熔断信息
  is_fused BOOLEAN DEFAULT FALSE COMMENT '是否熔断',
  fuse_time DATETIME COMMENT '熔断时间',
  fuse_reason VARCHAR(100) COMMENT '熔断理由',
  fuse_end_time DATETIME COMMENT '熔断结束时间',

  -- 统计信息
  total_news INT DEFAULT 0 COMMENT '总新闻数',
  passed_news INT DEFAULT 0 COMMENT '通过新闻数',
  fake_news_count INT DEFAULT 0 COMMENT '假新闻次数（大事件）',
  last_active_time DATETIME COMMENT '最后活跃时间',

  -- 冷启动信息
  is_cold_start BOOLEAN DEFAULT TRUE COMMENT '是否冷启动阶段',
  cold_start_news_count INT DEFAULT 0 COMMENT '冷启动发布数',
  cold_start_limit INT DEFAULT 100 COMMENT '冷启动上限',

  INDEX idx_grid (grid_id),
  INDEX idx_geohash (geohash_prefix),
  INDEX idx_auto_governance (is_auto_governance),
  INDEX idx_fused (is_fused)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='区域网格表';

-- 11. 区域日活统计表
CREATE TABLE IF NOT EXISTS region_daily_stats (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '统计ID',
  grid_id VARCHAR(20) NOT NULL COMMENT '网格ID',
  stat_date DATE NOT NULL COMMENT '统计日期',

  -- 日活统计
  daily_active_users INT DEFAULT 0 COMMENT '日活用户数',
  daily_active_voters INT DEFAULT 0 COMMENT '日活投票人数',
  daily_news_count INT DEFAULT 0 COMMENT '当日新闻数',
  daily_votes_count INT DEFAULT 0 COMMENT '当日投票数',
  daily_passed_count INT DEFAULT 0 COMMENT '当日通过数',
  daily_rejected_count INT DEFAULT 0 COMMENT '当日驳回数',
  daily_courts_count INT DEFAULT 0 COMMENT '当日法庭数',

  -- 计算指标
  avg_approve_rate DECIMAL(5, 2) COMMENT '平均认同率',
  avg_vote_time DECIMAL(5, 2) COMMENT '平均投票时长（分钟）',

  create_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',

  UNIQUE KEY uk_grid_date (grid_id, stat_date),
  INDEX idx_grid (grid_id),
  INDEX idx_date (stat_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='区域日活统计表';

-- ==================== 系统管理相关表 ====================

-- 12. 管理员表
CREATE TABLE IF NOT EXISTS admins (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '管理员ID',
  openid VARCHAR(64) UNIQUE NOT NULL COMMENT '微信openid',
  nickname VARCHAR(50) COMMENT '昵称',
  avatar VARCHAR(255) COMMENT '头像',

  -- 管理员等级
  level ENUM('super', 'senior', 'junior') NOT NULL COMMENT '管理员等级',

  -- 权限范围
  manage_regions JSON COMMENT '管理区域列表',
  can_audit BOOLEAN DEFAULT TRUE COMMENT '是否可审核',
  can_invalidate BOOLEAN DEFAULT TRUE COMMENT '是否可作废',
  can_manage_auto_governance BOOLEAN DEFAULT TRUE COMMENT '是否可管理自治',
  can_ban_user BOOLEAN DEFAULT FALSE COMMENT '是否可封禁用户（仅高级）',
  can_manage_config BOOLEAN DEFAULT FALSE COMMENT '是否可管理配置（仅超级）',

  -- 统计信息
  audit_count INT DEFAULT 0 COMMENT '审核次数',
  audit_approve_count INT DEFAULT 0 COMMENT '审核通过次数',
  audit_reject_count INT DEFAULT 0 COMMENT '审核驳回次数',
  invalidate_count INT DEFAULT 0 COMMENT '作废次数',

  -- 状态
  status ENUM('active', 'inactive', 'deleted') DEFAULT 'active' COMMENT '状态',

  create_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  last_active_time DATETIME COMMENT '最后活跃时间',

  INDEX idx_openid (openid),
  INDEX idx_level (level),
  INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='管理员表';

-- 13. 系统配置表
CREATE TABLE IF NOT EXISTS system_config (
  id INT PRIMARY KEY AUTO_INCREMENT COMMENT '配置ID',
  config_key VARCHAR(50) UNIQUE NOT NULL COMMENT '配置键',
  config_value VARCHAR(255) NOT NULL COMMENT '配置值',
  config_type ENUM('number', 'string', 'boolean', 'json') DEFAULT 'string' COMMENT '配置类型',
  description VARCHAR(100) COMMENT '配置描述',
  category VARCHAR(20) COMMENT '配置分类',

  update_time DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',

  INDEX idx_key (config_key),
  INDEX idx_category (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='系统配置表';

-- ==================== 消息通知相关表 ====================

-- 14. 消息通知表
CREATE TABLE IF NOT EXISTS messages (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '消息ID',
  user_openid VARCHAR(64) NOT NULL COMMENT '接收用户openid',

  -- 消息类型
  type ENUM(
    'vote_invite', 'vote_result', 'court_invite', 'court_result',
    'credit_change', 'court_evidence', 'jury_vote', 'system',
    'admin_notice'
  ) NOT NULL COMMENT '消息类型',

  -- 消息内容
  title VARCHAR(50) NOT NULL COMMENT '标题',
  content TEXT COMMENT '内容',
  related_type VARCHAR(20) COMMENT '关联类型',
  related_id BIGINT COMMENT '关联ID',

  -- 状态
  is_read BOOLEAN DEFAULT FALSE COMMENT '是否已读',
  read_time DATETIME COMMENT '阅读时间',

  -- 推送信息
  is_pushed BOOLEAN DEFAULT FALSE COMMENT '是否已推送',
  push_time DATETIME COMMENT '推送时间',

  create_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',

  INDEX idx_user (user_openid),
  INDEX idx_type (type),
  INDEX idx_is_read (is_read),
  INDEX idx_create_time (create_time),
  INDEX idx_related (related_type, related_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='消息通知表';

-- 15. 订阅消息模板表
CREATE TABLE IF NOT EXISTS subscribe_templates (
  id INT PRIMARY KEY AUTO_INCREMENT COMMENT '模板ID',
  template_id VARCHAR(50) UNIQUE NOT NULL COMMENT '微信模板ID',
  template_name VARCHAR(50) NOT NULL COMMENT '模板名称',
  template_type VARCHAR(20) COMMENT '模板类型',

  -- 模板参数
  params JSON COMMENT '模板参数配置',

  -- 使用场景
  use_scene VARCHAR(50) COMMENT '使用场景',

  status ENUM('active', 'inactive') DEFAULT 'active' COMMENT '状态',
  create_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',

  INDEX idx_template_id (template_id),
  INDEX idx_type (template_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='订阅消息模板表';

-- ==================== 反作弊相关表 ====================

-- 16. 异常投票标记表
CREATE TABLE IF NOT EXISTS vote_flags (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '标记ID',
  vote_id BIGINT NOT NULL COMMENT '投票ID',
  flag_type ENUM(
    'same_wifi', 'location_abnormal', 'time_abnormal',
    'pattern_abnormal', 'multiple_account'
  ) NOT NULL COMMENT '标记类型',
  flag_reason VARCHAR(255) COMMENT '标记理由',
  flag_score INT DEFAULT 0 COMMENT '可疑分数',

  -- 处理状态
  status ENUM('pending', 'confirmed', 'dismissed') DEFAULT 'pending' COMMENT '状态',
  handler_openid VARCHAR(64) COMMENT '处理管理员openid',
  handle_time DATETIME COMMENT '处理时间',
  handle_result VARCHAR(100) COMMENT '处理结果',

  create_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',

  INDEX idx_vote (vote_id),
  INDEX idx_type (flag_type),
  INDEX idx_status (status),
  INDEX idx_create_time (create_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='异常投票标记表';

-- 17. WiFi权重调整表
CREATE TABLE IF NOT EXISTS wifi_weight_adjustments (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '调整ID',
  wifi_bssid VARCHAR(64) NOT NULL COMMENT 'WiFi BSSID',
  wifi_name VARCHAR(50) COMMENT 'WiFi名称',

  -- 权重信息
  weight DECIMAL(3, 2) DEFAULT 1.0 COMMENT '投票权重（同WiFi多票时调整为0.5）',
  vote_count INT DEFAULT 0 COMMENT '同一WiFi投票数',

  -- 异常标记
  is_abnormal BOOLEAN DEFAULT FALSE COMMENT '是否异常',
  abnormal_reason VARCHAR(100) COMMENT '异常理由',

  -- 处理信息
  handled BOOLEAN DEFAULT FALSE COMMENT '是否已处理',
  handle_time DATETIME COMMENT '处理时间',

  create_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  update_time DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',

  INDEX idx_wifi (wifi_bssid),
  INDEX idx_weight (weight),
  INDEX idx_abnormal (is_abnormal)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='WiFi权重调整表';

-- ==================== 文件上传相关表 ====================

-- 18. 上传文件表
CREATE TABLE IF NOT EXISTS upload_files (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '文件ID',
  file_url VARCHAR(255) NOT NULL COMMENT '文件URL',
  file_name VARCHAR(100) COMMENT '文件名',
  file_type ENUM('image', 'video', 'file') NOT NULL COMMENT '文件类型',
  file_size INT COMMENT '文件大小（字节）',

  -- 上传者信息
  uploader_openid VARCHAR(64) NOT NULL COMMENT '上传者openid',
  upload_type ENUM('news', 'court_evidence', 'avatar', 'other') COMMENT '上传类型',
  related_id BIGINT COMMENT '关联ID',

  -- 存储信息
  storage_path VARCHAR(255) COMMENT '存储路径',

  -- 验证信息
  is_verified BOOLEAN DEFAULT FALSE COMMENT '是否已验证',
  verify_time DATETIME COMMENT '验证时间',

  create_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',

  INDEX idx_url (file_url),
  INDEX idx_uploader (uploader_openid),
  INDEX idx_type (upload_type),
  INDEX idx_related (related_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='上传文件表';

-- ==================== 操作日志表 ====================

-- 19. 操作日志表
CREATE TABLE IF NOT EXISTS operation_logs (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '日志ID',

  -- 操作者信息
  operator_openid VARCHAR(64) COMMENT '操作者openid',
  operator_type ENUM('user', 'admin', 'system') DEFAULT 'user' COMMENT '操作者类型',

  -- 操作信息
  operation_type VARCHAR(50) NOT NULL COMMENT '操作类型',
  operation_target VARCHAR(20) COMMENT '操作目标',
  target_id BIGINT COMMENT '目标ID',

  -- 操作详情
  operation_detail JSON COMMENT '操作详情',

  -- 结果信息
  result ENUM('success', 'fail') DEFAULT 'success' COMMENT '结果',
  error_message VARCHAR(255) COMMENT '错误信息',

  -- 时间信息
  create_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '操作时间',

  INDEX idx_operator (operator_openid),
  INDEX idx_operation (operation_type),
  INDEX idx_target (operation_target, target_id),
  INDEX idx_create_time (create_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='操作日志表';

-- ==================== 初始化系统配置数据 ====================

INSERT INTO system_config (config_key, config_value, config_type, description, category) VALUES
-- 影响力等级配置
('small_event_vote_time', '15', 'number', '小事件投票时长（分钟）', 'vote'),
('medium_event_vote_time', '45', 'number', '中事件投票时长（分钟）', 'vote'),
('large_event_vote_time', '120', 'number', '大事件投票时长（分钟）', 'vote'),
('small_event_approve_rate', '50', 'number', '小事件需要认同比例（%）', 'vote'),
('medium_event_approve_rate', '60', 'number', '中事件需要认同比例（%）', 'vote'),
('large_event_approve_rate', '75', 'number', '大事件需要认同比例（%）', 'vote'),
('small_event_mortgage', '1', 'number', '小事件信用抵押倍数', 'vote'),
('medium_event_mortgage', '3', 'number', '中事件信用抵押倍数', 'vote'),
('large_event_mortgage', '5', 'number', '大事件信用抵押倍数', 'vote'),

-- 投票范围配置
('vote_radius_min', '500', 'number', '投票推送最小半径（米）', 'vote'),
('vote_radius_max', '1000', 'number', '投票推送最大半径（米）', 'vote'),

-- 法庭配置
('jury_size', '11', 'number', '陪审团人数', 'court'),
('evidence_rounds', '3', 'number', '最大举证轮次', 'court'),
('evidence_round_time', '24', 'number', '每轮举证时长（小时）', 'court'),
('court_deadline', '72', 'number', '法庭最终死线（小时）', 'court'),
('court_initiate_credit_min', '60', 'number', '发起追惩最低信用分', 'court'),
('jury_credit_min', '80', 'number', '成为陪审员最低信用分', 'court'),

-- 自治配置
('auto_governance_threshold', '50', 'number', '自治日活阈值', 'governance'),
('auto_governance_days', '7', 'number', '触发自治连续天数', 'governance'),
('cold_start_limit', '100', 'number', '冷启动发布上限', 'governance'),
('fuse_duration', '30', 'number', '熔断持续时间（天）', 'governance'),
('fake_news_threshold', '3', 'number', '假新闻熔断阈值（大事件）', 'governance'),

-- 基础信用分配置
('init_credit_score', '100', 'number', '初始信用分', 'credit'),
('vote_reward', '1', 'number', '投票奖励分数', 'credit'),
('witness_reward', '2', 'number', '见证奖励分数', 'credit'),
('jury_reward_base', '5', 'number', '陪审员基础奖励', 'credit'),

-- 反作弊配置
('same_wifi_weight', '0.5', 'number', '同WiFi多票权重', 'anti_cheat'),
('abnormal_vote_penalty', '10', 'number', '异常投票扣分', 'anti_cheat');

-- ==================== 创建触发器 ====================

-- 触发器：新闻插入时设置投票结束时间
DELIMITER //
CREATE TRIGGER trg_news_insert_vote_time
BEFORE INSERT ON news
FOR EACH ROW
BEGIN
  DECLARE vote_duration INT;

  -- 根据影响力等级设置投票时长
  IF NEW.level = 'small' THEN
    SET vote_duration = 15;
  ELSEIF NEW.level = 'medium' THEN
    SET vote_duration = 45;
  ELSEIF NEW.level = 'large' THEN
    SET vote_duration = 120;
  END IF;

  SET NEW.vote_duration = vote_duration;
  SET NEW.vote_start_time = NOW();
  SET NEW.vote_end_time = NOW() + INTERVAL vote_duration MINUTE;
END//

DELIMITER ;

-- 触发器：投票后更新新闻统计
DELIMITER //
CREATE TRIGGER trg_votes_after_insert
AFTER INSERT ON votes
FOR EACH ROW
BEGIN
  -- 更新投票统计
  UPDATE news SET
    total_votes = total_votes + 1,
    approve_votes = approve_votes + IF(NEW.vote_type = 'approve', 1, 0),
    doubt_votes = doubt_votes + IF(NEW.vote_type = 'doubt', 1, 0),
    current_approve_rate = (approve_votes / total_votes) * 100
  WHERE id = NEW.news_id;
END//

DELIMITER ;

-- 触发器：信用分变动记录
DELIMITER //
CREATE TRIGGER trg_users_credit_change
AFTER UPDATE ON users
FOR EACH ROW
BEGIN
  IF OLD.credit_score != NEW.credit_score THEN
    INSERT INTO credit_history (
      user_openid,
      change_type,
      change_amount,
      before_score,
      after_score,
      reason
    ) VALUES (
      NEW.openid,
      'admin_bonus',
      NEW.credit_score - OLD.credit_score,
      OLD.credit_score,
      NEW.credit_score,
      '系统自动记录'
    );
  END IF;
END//

DELIMITER ;

-- ==================== 创建视图 ====================

-- 视图：新闻详情视图（包含发布者信息）
CREATE OR REPLACE VIEW v_news_detail AS
SELECT
  n.*,
  u.nickname AS publisher_nickname,
  u.avatar AS publisher_avatar,
  u.credit_score AS publisher_credit_score
FROM news n
LEFT JOIN users u ON n.publisher_openid = u.openid;

-- 视图：投票统计视图
CREATE OR REPLACE VIEW v_vote_stats AS
SELECT
  n.id AS news_id,
  n.title,
  n.level,
  n.status,
  n.total_votes,
  n.approve_votes,
  n.doubt_votes,
  n.current_approve_rate,
  n.required_approve_rate,
  n.vote_end_time,
  CASE
    WHEN n.status = 'voting' THEN TIMESTAMPDIFF(SECOND, NOW(), n.vote_end_time)
    ELSE 0
  END AS remaining_seconds,
  CASE
    WHEN n.current_approve_rate >= n.required_approve_rate THEN '有望通过'
    WHEN n.current_approve_rate >= n.required_approve_rate * 0.8 THEN '接近通过'
    ELSE '需要更多认同票'
  END AS estimated_result
FROM news n
WHERE n.status = 'voting';

-- 视图：法庭详情视图
CREATE OR REPLACE VIEW v_court_detail AS
SELECT
  c.*,
  n.title AS news_title,
  n.publisher_openid,
  u.nickname AS initiator_nickname,
  pu.nickname AS publisher_nickname
FROM courts c
LEFT JOIN news n ON c.news_id = n.id
LEFT JOIN users u ON c.initiator_openid = u.openid
LEFT JOIN users pu ON n.publisher_openid = pu.openid;

-- 视图：区域自治状态视图
CREATE OR REPLACE VIEW v_region_governance AS
SELECT
  rg.*,
  rds.daily_active_voters AS today_voters,
  rds.stat_date AS last_stat_date
FROM region_grids rg
LEFT JOIN region_daily_stats rds ON rg.grid_id = rds.grid_id AND rds.stat_date = CURDATE();

-- 视图：用户信用分排名视图
CREATE OR REPLACE VIEW v_user_credit_ranking AS
SELECT
  u.id,
  u.openid,
  u.nickname,
  u.avatar,
  u.credit_score,
  u.credit_level,
  u.publish_count,
  u.vote_count,
  u.witness_count,
  RANK() OVER (ORDER BY u.credit_score DESC) AS credit_rank
FROM users u
WHERE u.status = 'active'
ORDER BY u.credit_score DESC
LIMIT 100;

-- ==================== 创建存储过程 ====================

-- 存储过程：检查投票结果
DELIMITER //
CREATE PROCEDURE sp_check_vote_result(IN news_id BIGINT)
BEGIN
  DECLARE current_status VARCHAR(20);
  DECLARE approve_rate DECIMAL(5, 2);
  DECLARE required_rate INT;
  DECLARE mortgage_mult INT;
  DECLARE publisher_openid VARCHAR(64);
  DECLARE penalty_score INT;

  -- 获取新闻信息
  SELECT
    status,
    current_approve_rate,
    required_approve_rate,
    mortgage_multiplier,
    publisher_openid
  INTO current_status, approve_rate, required_rate, mortgage_mult, publisher_openid
  FROM news
  WHERE id = news_id;

  -- 检查是否需要处理
  IF current_status = 'voting' THEN
    -- 判断投票结果
    IF approve_rate >= required_rate THEN
      -- 投票通过
      UPDATE news SET
        status = 'passed',
        passed_time = NOW()
      WHERE id = news_id;

      -- 给见证者加分
      -- （实际项目中需要更复杂的逻辑）

    ELSE
      -- 投票失败，扣除信用分
      SET penalty_score = mortgage_mult * 100;

      UPDATE news SET
        status = 'rejected',
        rejected_time = NOW(),
        credit_deducted = penalty_score
      WHERE id = news_id;

      -- 扣除发布者信用分
      UPDATE users SET
        credit_score = credit_score - penalty_score,
        publish_count = publish_count + 1
      WHERE openid = publisher_openid;

      -- 记录信用分变动
      INSERT INTO credit_history (
        user_openid,
        change_type,
        change_amount,
        before_score,
        after_score,
        related_type,
        related_id,
        reason
      ) VALUES (
        publisher_openid,
        'publish_fail',
        -penalty_score,
        credit_score + penalty_score,
        credit_score,
        'news',
        news_id,
        '投票未通过，扣除抵押信用分'
      );
    END IF;
  END IF;
END//

DELIMITER ;

-- 存储过程：选择陪审员
DELIMITER //
CREATE PROCEDURE sp_select_jury_members(IN court_id BIGINT, IN count INT)
BEGIN
  DECLARE done INT DEFAULT FALSE;
  DECLARE juror_openid VARCHAR(64);
  DECLARE cur CURSOR FOR
    SELECT openid
    FROM users
    WHERE status = 'active'
      AND credit_score >= 80
      AND openid NOT IN (
        SELECT initiator_openid FROM courts WHERE id = court_id
      )
      AND openid NOT IN (
        SELECT publisher_openid FROM news WHERE id = (SELECT news_id FROM courts WHERE id = court_id)
      )
    ORDER BY RAND()
    LIMIT count;

  DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = TRUE;

  OPEN cur;

  read_loop: LOOP
    FETCH cur INTO juror_openid;
    IF done THEN
      LEAVE read_loop;
    END IF;

    -- 插入陪审员
    INSERT INTO jury_members (court_id, juror_openid, status)
    VALUES (court_id, juror_openid, 'selected');

  END LOOP;

  CLOSE cur;

  -- 更新法庭状态
  UPDATE courts SET
    status = 'jury_voting',
    jury_voting_start_time = NOW(),
    jury_voting_end_time = NOW() + INTERVAL 24 HOUR
  WHERE id = court_id;
END//

DELIMITER ;

-- 存储过程：检查区域自治触发条件
DELIMITER //
CREATE PROCEDURE sp_check_auto_governance(IN grid_id VARCHAR(20))
BEGIN
  DECLARE daily_voters INT;
  DECLARE consecutive_days INT;

  -- 统计最近7天的日活投票人数
  SELECT COUNT(*) INTO consecutive_days
  FROM region_daily_stats
  WHERE grid_id = grid_id
    AND stat_date >= CURDATE() - INTERVAL 7 DAY
    AND daily_active_voters >= 50;

  -- 如果连续7天达标，触发自治
  IF consecutive_days >= 7 THEN
    UPDATE region_grids SET
      is_auto_governance = TRUE,
      auto_governance_start_time = NOW(),
      auto_governance_trigger_date = CURDATE(),
      is_cold_start = FALSE
    WHERE grid_id = grid_id;

    -- 记录操作日志
    INSERT INTO operation_logs (
      operator_type,
      operation_type,
      operation_target,
      target_id,
      operation_detail,
      result
    ) VALUES (
      'system',
      'enable_auto_governance',
      'grid',
      NULL,
      JSON_OBJECT('grid_id', grid_id, 'trigger_date', CURDATE()),
      'success'
    );
  END IF;
END//

DELIMITER ;

-- ==================== 定时任务设置 ====================

-- 注意：MySQL的事件调度器需要在配置文件中开启
-- event_scheduler = ON

-- 定时任务：每分钟检查投票结束的新闻
DELIMITER //
CREATE EVENT IF NOT EXISTS evt_check_expired_votes
ON SCHEDULE EVERY 1 MINUTE
DO
BEGIN
  DECLARE done INT DEFAULT FALSE;
  DECLARE news_id BIGINT;
  DECLARE cur CURSOR FOR
    SELECT id
    FROM news
    WHERE status = 'voting'
      AND vote_end_time <= NOW();

  DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = TRUE;

  OPEN cur;

  process_loop: LOOP
    FETCH cur INTO news_id;
    IF done THEN
      LEAVE process_loop;
    END IF;

    -- 调用存储过程检查投票结果
    CALL sp_check_vote_result(news_id);

  END LOOP;

  CLOSE cur;
END//

DELIMITER ;

-- 定时任务：每天统计区域日活
DELIMITER //
CREATE EVENT IF NOT EXISTS evt_daily_region_stats
ON SCHEDULE EVERY 1 DAY
STARTS CURDATE() + INTERVAL 1 DAY
DO
BEGIN
  -- 插入每日统计
  INSERT INTO region_daily_stats (
    grid_id,
    stat_date,
    daily_active_users,
    daily_active_voters,
    daily_news_count,
    daily_votes_count
  )
  SELECT
    grid_id,
    CURDATE(),
    COUNT(DISTINCT publisher_openid),
    COUNT(DISTINCT voter_openid),
    COUNT(*),
    0
  FROM news
  WHERE DATE(create_time) = CURDATE()
  GROUP BY grid_id;

  -- 检查自治触发条件
  -- （实际项目中需要更详细的逻辑）
END//

DELIMITER ;

-- ==================== 数据库说明 ====================

-- 核心设计要点：
-- 1. GeoHash索引：支持地理位置快速查询
-- 2. 影响力等级：小/中/大三级，不同投票时长和认同比例
-- 3. 信用分体系：初始100分，根据行为增减
-- 4. 投票机制：地理围栏验证、反作弊检测
-- 5. 追惩法庭：3轮举证、11人陪审团、72小时死线
-- 6. 区域自治：日活阈值触发、熔断机制保护
-- 7. 冷启动：管理员审核要素齐全性，不判定真假
-- 8. 反作弊：WiFi权重调整、异常投票标记

-- 性能优化建议：
-- 1. 根据实际业务调整索引
-- 2. 大表考虑分表分库
-- 3. 使用Redis缓存热点数据
-- 4. 定期清理历史数据
-- 5. 监控慢查询日志

-- 安全建议：
-- 1. 定期备份数据
-- 2. 设置合理的用户权限
-- 3. 使用SSL连接数据库
-- 4. 定期更新数据库版本
