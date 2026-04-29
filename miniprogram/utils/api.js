// utils/api.js - API配置文件

/**
 * API基础配置
 */
const API_BASE_URL = 'https://api.zhichi-tianya.com' // 生产环境
// const API_BASE_URL = 'https://test-api.zhichi-tianya.com' // 测试环境
// const API_BASE_URL = 'http://localhost:3000' // 开发环境

/**
 * API接口地址配置
 */
const API = {
  // ==================== 用户相关 ====================

  /**
   * 用户登录
   * @param {string} code - 微信登录code
   */
  LOGIN: '/auth/login',

  /**
   * 更新用户信息
   */
  UPDATE_USER_INFO: '/user/update',

  /**
   * 获取用户信息
   */
  GET_USER_INFO: '/user/info',

  /**
   * 获取用户信用分
   */
  GET_CREDIT_SCORE: '/user/credit',

  /**
   * 获取用户发布记录
   */
  GET_USER_NEWS: '/user/news',

  /**
   * 获取用户投票记录
   */
  GET_USER_VOTES: '/user/votes',

  /**
   * 获取用户法庭记录
   */
  GET_USER_COURTS: '/user/courts',

  // ==================== 新闻相关 ====================

  /**
   * 获取新闻列表
   * @param {number} latitude - 纬度
   * @param {number} longitude - 经度
   * @param {number} page - 页码
   * @param {number} pageSize - 每页数量
   * @param {string} level - 影响力等级 (all/small/medium/large)
   * @param {string} status - 状态 (all/voting/passed/rejected)
   * @param {string} sortBy - 排序方式
   */
  GET_NEWS_LIST: '/news/list',

  /**
   * 获取新闻详情
   * @param {string} id - 新闻ID
   */
  GET_NEWS_DETAIL: '/news/detail',

  /**
   * 发布新闻
   */
  PUBLISH_NEWS: '/news/publish',

  /**
   * 上传新闻图片
   */
  UPLOAD_NEWS_IMAGE: '/news/upload/image',

  /**
   * 获取附近新闻
   * @param {number} latitude - 纬度
   * @param {number} longitude - 经度
   * @param {number} radius - 半径(米)
   */
  GET_NEARBY_NEWS: '/news/nearby',

  /**
   * 搜索新闻
   */
  SEARCH_NEWS: '/news/search',

  // ==================== 投票相关 ====================

  /**
   * 获取投票信息
   * @param {string} newsId - 新闻ID
   */
  GET_VOTE_INFO: '/vote/info',

  /**
   * 提交投票
   * @param {string} newsId - 新闻ID
   * @param {string} voteType - 投票类型
   * @param {number} latitude - 纬度
   * @param {number} longitude - 经度
   */
  SUBMIT_VOTE: '/vote/submit',

  /**
   * 获取投票统计
   * @param {string} newsId - 新闻ID
   */
  GET_VOTE_STATS: '/vote/stats',

  /**
   * 检查投票资格
   * @param {string} newsId - 新闻ID
   */
  CHECK_VOTE_ELIGIBILITY: '/vote/check',

  // ==================== 法庭相关 ====================

  /**
   * 发起追惩
   * @param {string} newsId - 新闻ID
   * @param {string} reason - 追惩理由
   * @param {array} evidence - 证据列表
   */
  INITIATE_COURT: '/court/initiate',

  /**
   * 获取法庭详情
   * @param {string} courtId - 法庭ID
   */
  GET_COURT_DETAIL: '/court/detail',

  /**
   * 提交举证
   * @param {string} courtId - 法庭ID
   * @param {string} party - 当事方
   * @param {array} evidence - 证据列表
   * @param {string} description - 描述
   */
  SUBMIT_EVIDENCE: '/court/evidence',

  /**
   * 获取陪审团列表
   * @param {string} courtId - 法庭ID
   */
  GET_JURY_LIST: '/court/jury',

  /**
   * 陪审员投票
   * @param {string} courtId - 法庭ID
   * @param {string} vote - 投票
   */
  JURY_VOTE: '/court/jury-vote',

  /**
   * 获取法庭列表
   */
  GET_COURT_LIST: '/court/list',

  /**
   * 检查发起追惩资格
   * @param {string} newsId - 新闻ID
   */
  CHECK_COURT_ELIGIBILITY: '/court/check',

  // ==================== 管理员相关 ====================

  /**
   * 检查管理员权限
   */
  CHECK_ADMIN: '/admin/check',

  /**
   * 获取待审核列表
   */
  GET_PENDING_NEWS: '/admin/pending',

  /**
   * 审核新闻
   * @param {string} newsId - 新闻ID
   * @param {string} action - 操作
   * @param {string} reason - 理由
   */
  AUDIT_NEWS: '/admin/audit',

  /**
   * 作废内容
   * @param {string} newsId - 新闻ID
   * @param {string} reason - 理由
   */
  INVALIDATE_NEWS: '/admin/invalidate',

  /**
   * 获取区域统计
   */
  GET_AREA_STATS: '/admin/stats',

  /**
   * 开启/关闭区域自治
   * @param {string} gridId - 网格ID
   * @param {boolean} enabled - 是否开启
   */
  TOGGLE_AUTO_GOVERNANCE: '/admin/auto-governance',

  /**
   * 获取法庭反作弊数据
   */
  GET_COURT_ANTI_CHEAT: '/admin/anti-cheat',

  /**
   * 获取系统配置
   */
  GET_SYSTEM_CONFIG: '/admin/config',

  /**
   * 更新系统配置
   */
  UPDATE_SYSTEM_CONFIG: '/admin/config/update',

  // ==================== 位置相关 ====================

  /**
   * 逆地理编码
   * @param {number} latitude - 纬度
   * @param {number} longitude - 经度
   */
  GEOCODING: '/location/geocoding',

  /**
   * 地理围栏检查
   * @param {number} latitude - 纬度
   * @param {number} longitude - 经度
   * @param {number} radius - 半径
   */
  CHECK_GEOFENCE: '/location/geofence',

  // ==================== 上传相关 ====================

  /**
   * 上传图片
   */
  UPLOAD_IMAGE: '/upload/image',

  /**
   * 上传视频
   */
  UPLOAD_VIDEO: '/upload/video',

  /**
   * 上传文件
   */
  UPLOAD_FILE: '/upload/file',

  // ==================== 消息通知相关 ====================

  /**
   * 获取消息列表
   */
  GET_MESSAGES: '/message/list',

  /**
   * 标记消息已读
   * @param {string} messageId - 消息ID
   */
  MARK_MESSAGE_READ: '/message/read',

  /**
   * 获取未读消息数量
   */
  GET_UNREAD_COUNT: '/message/unread',

  /**
   * 订阅消息
   */
  SUBSCRIBE_MESSAGE: '/message/subscribe',

  // ==================== 统计相关 ====================

  /**
   * 获取首页统计
   */
  GET_HOME_STATS: '/stats/home',

  /**
   * 获取区域统计
   */
  GET_REGION_STATS: '/stats/region',

  /**
   * 获取用户统计
   */
  GET_USER_STATS: '/stats/user',

  // ==================== WebSocket相关 ====================

  /**
   * WebSocket连接地址
   */
  WEBSOCKET_URL: 'wss://api.zhichi-tianya.com/ws'
}

/**
 * HTTP请求方法
 */
const request = (url, method = 'GET', data = {}, options = {}) => {
  return new Promise((resolve, reject) => {
    // 获取全局数据
    const app = getApp()
    const openid = app.globalData.openid

    // 显示加载提示
    if (options.showLoading !== false) {
      wx.showLoading({
        title: options.loadingText || '加载中...',
        mask: true
      })
    }

    // 构建请求参数
    const requestData = {
      url: API_BASE_URL + url,
      method: method,
      data: {
        ...data,
        openid: openid || undefined
      },
      header: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${wx.getStorageSync('token')}`,
        ...options.header
      },
      timeout: options.timeout || 30000,
      success: (res) => {
        // 隐藏加载提示
        if (options.showLoading !== false) {
          wx.hideLoading()
        }

        // 请求成功
        if (res.statusCode === 200) {
          // 业务成功
          if (res.data.code === 0 || res.data.success) {
            resolve(res.data)
          } else {
            // 业务失败
            const errorMsg = res.data.message || res.data.msg || '请求失败'

            // 显示错误提示
            if (options.showError !== false) {
              wx.showToast({
                title: errorMsg,
                icon: 'none',
                duration: 2000
              })
            }

            reject(new Error(errorMsg))
          }
        } else if (res.statusCode === 401) {
          // 未授权，跳转登录
          wx.removeStorageSync('token')
          wx.removeStorageSync('openid')
          wx.removeStorageSync('userInfo')

          app.globalData.isLoggedIn = false
          app.globalData.openid = null
          app.globalData.userInfo = null

          wx.showModal({
            title: '提示',
            content: '登录已过期，请重新登录',
            confirmText: '去登录',
            success: (modalRes) => {
              if (modalRes.confirm) {
                wx.navigateTo({
                  url: '/pages/login/login'
                })
              }
            }
          })

          reject(new Error('未授权'))
        } else if (res.statusCode === 403) {
          // 无权限
          wx.showToast({
            title: '无权限访问',
            icon: 'none',
            duration: 2000
          })

          reject(new Error('无权限'))
        } else if (res.statusCode === 404) {
          // 资源不存在
          wx.showToast({
            title: '资源不存在',
            icon: 'none',
            duration: 2000
          })

          reject(new Error('资源不存在'))
        } else if (res.statusCode === 500) {
          // 服务器错误
          wx.showToast({
            title: '服务器错误，请稍后重试',
            icon: 'none',
            duration: 2000
          })

          reject(new Error('服务器错误'))
        } else {
          // 其他错误
          wx.showToast({
            title: '请求失败',
            icon: 'none',
            duration: 2000
          })

          reject(new Error('请求失败'))
        }
      },
      fail: (error) => {
        // 隐藏加载提示
        if (options.showLoading !== false) {
          wx.hideLoading()
        }

        console.error('请求失败:', error)

        // 网络错误
        wx.showToast({
          title: '网络连接失败，请检查网络',
          icon: 'none',
          duration: 2000
        })

        reject(error)
      }
    }

    // 发送请求
    wx.request(requestData)
  })
}

/**
 * GET请求
 */
const get = (url, data = {}, options = {}) => {
  return request(url, 'GET', data, options)
}

/**
 * POST请求
 */
const post = (url, data = {}, options = {}) => {
  return request(url, 'POST', data, options)
}

/**
 * PUT请求
 */
const put = (url, data = {}, options = {}) => {
  return request(url, 'PUT', data, options)
}

/**
 * DELETE请求
 */
const del = (url, data = {}, options = {}) => {
  return request(url, 'DELETE', data, options)
}

/**
 * 上传文件
 */
const upload = (url, filePath, name = 'file', formData = {}, options = {}) => {
  return new Promise((resolve, reject) => {
    const app = getApp()
    const openid = app.globalData.openid

    // 显示加载提示
    if (options.showLoading !== false) {
      wx.showLoading({
        title: options.loadingText || '上传中...',
        mask: true
      })
    }

    wx.uploadFile({
      url: API_BASE_URL + url,
      filePath: filePath,
      name: name,
      formData: {
        ...formData,
        openid: openid
      },
      header: {
        'Authorization': `Bearer ${wx.getStorageSync('token')}`
      },
      success: (res) => {
        // 隐藏加载提示
        if (options.showLoading !== false) {
          wx.hideLoading()
        }

        if (res.statusCode === 200) {
          try {
            const data = JSON.parse(res.data)
            if (data.code === 0 || data.success) {
              resolve(data)
            } else {
              const errorMsg = data.message || data.msg || '上传失败'

              if (options.showError !== false) {
                wx.showToast({
                  title: errorMsg,
                  icon: 'none',
                  duration: 2000
                })
              }

              reject(new Error(errorMsg))
            }
          } catch (error) {
            reject(new Error('解析响应数据失败'))
          }
        } else {
          reject(new Error('上传失败'))
        }
      },
      fail: (error) => {
        // 隐藏加载提示
        if (options.showLoading !== false) {
          wx.hideLoading()
        }

        wx.showToast({
          title: '上传失败',
          icon: 'none',
          duration: 2000
        })

        reject(error)
      }
    })
  })
}

/**
 * 导出配置和方法
 */
module.exports = {
  API_BASE_URL,
  API,
  request,
  get,
  post,
  put,
  del,
  upload
}
