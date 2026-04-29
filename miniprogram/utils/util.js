/**
 * 工具函数库
 * 包含时间格式化、距离计算、地理位置等通用函数
 */

/**
 * 时间格式化
 */

/**
 * 格式化时间戳为友好时间
 * @param {number} timestamp - 时间戳（毫秒）
 * @returns {string} 格式化后的时间字符串
 */
const formatTime = (timestamp) => {
  const date = new Date(timestamp)
  const now = new Date()
  const diff = now - date

  // 小于1分钟
  if (diff < 60000) {
    return '刚刚'
  }

  // 小于1小时
  if (diff < 3600000) {
    return Math.floor(diff / 60000) + '分钟前'
  }

  // 小于24小时
  if (diff < 86400000) {
    return Math.floor(diff / 3600000) + '小时前'
  }

  // 小于7天
  if (diff < 604800000) {
    return Math.floor(diff / 86400000) + '天前'
  }

  // 小于30天
  if (diff < 2592000000) {
    return Math.floor(diff / 604800000) + '周前'
  }

  // 其他显示具体日期
  const year = date.getFullYear()
  const month = (date.getMonth() + 1).toString().padStart(2, '0')
  const day = date.getDate().toString().padStart(2, '0')

  return `${year}-${month}-${day}`
}

/**
 * 格式化时间戳为详细时间
 * @param {number} timestamp - 时间戳（毫秒）
 * @param {string} format - 格式化模板
 * @returns {string} 格式化后的时间字符串
 */
const formatDateTime = (timestamp, format = 'YYYY-MM-DD HH:mm:ss') => {
  const date = new Date(timestamp)

  const year = date.getFullYear()
  const month = (date.getMonth() + 1).toString().padStart(2, '0')
  const day = date.getDate().toString().padStart(2, '0')
  const hour = date.getHours().toString().padStart(2, '0')
  const minute = date.getMinutes().toString().padStart(2, '0')
  const second = date.getSeconds().toString().padStart(2, '0')

  return format
    .replace('YYYY', year)
    .replace('MM', month)
    .replace('DD', day)
    .replace('HH', hour)
    .replace('mm', minute)
    .replace('ss', second)
}

/**
 * 格式化倒计时
 * @param {number} milliseconds - 毫秒数
 * @returns {string} 格式化后的倒计时字符串
 */
const formatCountdown = (milliseconds) => {
  if (milliseconds <= 0) {
    return '已结束'
  }

  const seconds = Math.floor(milliseconds / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)

  if (days > 0) {
    return `${days}天${hours % 24}小时`
  }

  if (hours > 0) {
    return `${hours}小时${minutes % 60}分`
  }

  if (minutes > 0) {
    return `${minutes}分${seconds % 60}秒`
  }

  return `${seconds}秒`
}

/**
 * 格式化持续时间
 * @param {number} minutes - 分钟数
 * @returns {string} 格式化后的持续时间字符串
 */
const formatDuration = (minutes) => {
  if (minutes < 60) {
    return `${minutes}分钟`
  }

  const hours = Math.floor(minutes / 60)
  const remainMinutes = minutes % 60

  if (remainMinutes === 0) {
    return `${hours}小时`
  }

  return `${hours}小时${remainMinutes}分钟`
}

/**
 * 距离计算
 */

/**
 * 计算两个坐标点之间的距离（单位：米）
 * 使用 Haversine 公式
 * @param {number} lat1 - 第一个点的纬度
 * @param {number} lng1 - 第一个点的经度
 * @param {number} lat2 - 第二个点的纬度
 * @param {number} lng2 - 第二个点的经度
 * @returns {number} 距离（米）
 */
const calculateDistance = (lat1, lng1, lat2, lng2) => {
  const earthRadius = 6371000 // 地球半径（米）

  const radLat1 = (lat1 * Math.PI) / 180
  const radLat2 = (lat2 * Math.PI) / 180
  const deltaLat = radLat1 - radLat2
  const deltaLng = (lng1 * Math.PI) / 180 - (lng2 * Math.PI) / 180

  const a =
    Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
    Math.cos(radLat1) *
      Math.cos(radLat2) *
      Math.sin(deltaLng / 2) *
      Math.sin(deltaLng / 2)

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))

  return earthRadius * c
}

/**
 * 格式化距离显示
 * @param {number} distance - 距离（米）
 * @returns {string} 格式化后的距离字符串
 */
const formatDistance = (distance) => {
  if (distance < 1000) {
    return Math.round(distance) + 'm'
  } else if (distance < 10000) {
    return (distance / 1000).toFixed(1) + 'km'
  } else {
    return Math.round(distance / 1000) + 'km'
  }
}

/**
 * 判断是否在指定范围内
 * @param {number} lat1 - 第一个点的纬度
 * @param {number} lng1 - 第一个点的经度
 * @param {number} lat2 - 第二个点的纬度
 * @param {number} lng2 - 第二个点的经度
 * @param {number} radius - 半径范围（米）
 * @returns {boolean} 是否在范围内
 */
const isInRange = (lat1, lng1, lat2, lng2, radius) => {
  const distance = calculateDistance(lat1, lng1, lat2, lng2)
  return distance <= radius
}

/**
 * 判断是否在投票范围内（500-1000米）
 * @param {number} lat1 - 第一个点的纬度
 * @param {number} lng1 - 第一个点的经度
 * @param {number} lat2 - 第二个点的纬度
 * @param {number} lng2 - 第二个点的经度
 * @returns {boolean} 是否在投票范围内
 */
const isInVoteRange = (lat1, lng1, lat2, lng2) => {
  return isInRange(lat1, lng1, lat2, lng2, 1000)
}

/**
 * 地理位置相关
 */

/**
 * GeoHash 编码
 * 将经纬度转换为 GeoHash 字符串
 * @param {number} latitude - 纬度
 * @param {number} longitude - 经度
 * @param {number} precision - 精度（字符长度，默认6）
 * @returns {string} GeoHash 字符串
 */
const encodeGeoHash = (latitude, longitude, precision = 6) => {
  const BASE32 = '0123456789bcdefghjkmnpqrstuvwxyz'

  let lat = latitude
  let lng = longitude

  let minLat = -90
  let maxLat = 90
  let minLng = -180
  let maxLng = 180

  let hash = ''
  let bit = 0
  let ch = 0

  while (hash.length < precision) {
    if (bit % 2 === 0) {
      const mid = (minLng + maxLng) / 2
      if (lng > mid) {
        ch |= 16 >> (bit % 5)
        minLng = mid
      } else {
        maxLng = mid
      }
    } else {
      const mid = (minLat + maxLat) / 2
      if (lat > mid) {
        ch |= 16 >> (bit % 5)
        minLat = mid
      } else {
        maxLat = mid
      }
    }

    bit++

    if (bit % 5 === 0) {
      hash += BASE32[ch]
      ch = 0
    }
  }

  return hash
}

/**
 * 获取 GeoHash 的邻近区域
 * @param {string} geoHash - GeoHash 字符串
 * @returns {Array} 邻近区域的 GeoHash 数组
 */
const getGeoHashNeighbors = (geoHash) => {
  const BASE32 = '0123456789bcdefghjkmnpqrstuvwxyz'

  const neighbors = []

  const lastCh = geoHash[geoHash.length - 1]
  const parent = geoHash.substring(0, geoHash.length - 1)

  const index = BASE32.indexOf(lastCh)

  // 获取8个邻近方向
  const directions = [
    [-1, -1], [-1, 0], [-1, 1],
    [0, -1],           [0, 1],
    [1, -1],  [1, 0],  [1, 1]
  ]

  // 简化版本，实际需要更复杂的计算
  for (let i = 0; i < 8; i++) {
    const neighborIndex = (index + i + 1) % 32
    neighbors.push(parent + BASE32[neighborIndex])
  }

  return neighbors
}

/**
 * 数据验证
 */

/**
 * 验证手机号
 * @param {string} phone - 手机号
 * @returns {boolean} 是否有效
 */
const validatePhone = (phone) => {
  return /^1[3-9]\d{9}$/.test(phone)
}

/**
 * 验证身份证号
 * @param {string} idCard - 身份证号
 * @returns {boolean} 是否有效
 */
const validateIdCard = (idCard) => {
  return /^[1-9]\d{5}(18|19|20)\d{2}((0[1-9])|(1[0-2]))(([0-2][1-9])|10|20|30|31)\d{3}[0-9Xx]$/.test(
    idCard
  )
}

/**
 * 验证邮箱
 * @param {string} email - 邮箱
 * @returns {boolean} 是否有效
 */
const validateEmail = (email) => {
  return /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email)
}

/**
 * 验证中文姓名
 * @param {string} name - 姓名
 * @returns {boolean} 是否有效
 */
const validateChineseName = (name) => {
  return /^[\u4e00-\u9fa5]{2,10}$/.test(name)
}

/**
 * 字符串处理
 */

/**
 * 截断字符串
 * @param {string} str - 原字符串
 * @param {number} length - 截断长度
 * @param {string} suffix - 后缀
 * @returns {string} 截断后的字符串
 */
const truncateString = (str, length = 100, suffix = '...') => {
  if (!str || str.length <= length) {
    return str
  }
  return str.substring(0, length) + suffix
}

/**
 * 手机号脱敏
 * @param {string} phone - 手机号
 * @returns {string} 脱敏后的手机号
 */
const maskPhone = (phone) => {
  if (!phone || phone.length !== 11) {
    return phone
  }
  return phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2')
}

/**
 * 身份证号脱敏
 * @param {string} idCard - 身份证号
 * @returns {string} 脱敏后的身份证号
 */
const maskIdCard = (idCard) => {
  if (!idCard || idCard.length < 15) {
    return idCard
  }
  return idCard.replace(/(\d{6})\d+(\d{4})/, '$1********$2')
}

/**
 * 生成随机字符串
 * @param {number} length - 字符串长度
 * @returns {string} 随机字符串
 */
const generateRandomString = (length = 16) => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let result = ''
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

/**
 * 数值处理
 */

/**
 * 格式化数字（添加千分位）
 * @param {number} num - 数字
 * @returns {string} 格式化后的数字字符串
 */
const formatNumber = (num) => {
  if (num === null || num === undefined) {
    return '0'
  }
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

/**
 * 格式化百分比
 * @param {number} value - 数值
 * @param {number} total - 总数
 * @param {number} decimals - 小数位数
 * @returns {string} 百分比字符串
 */
const formatPercentage = (value, total, decimals = 0) => {
  if (!total || total === 0) {
    return '0%'
  }
  const percentage = (value / total) * 100
  return percentage.toFixed(decimals) + '%'
}

/**
 * 限制数值在范围内
 * @param {number} value - 数值
 * @param {number} min - 最小值
 * @param {number} max - 最大值
 * @returns {number} 限制后的数值
 */
const clamp = (value, min, max) => {
  return Math.min(Math.max(value, min), max)
}

/**
 * 数组处理
 */

/**
 * 数组去重
 * @param {Array} arr - 数组
 * @param {string} key - 对象数组的唯一键
 * @returns {Array} 去重后的数组
 */
const uniqueArray = (arr, key = null) => {
  if (!Array.isArray(arr)) {
    return []
  }

  if (key) {
    const map = new Map()
    return arr.filter((item) => !map.has(item[key]) && map.set(item[key], 1))
  }

  return [...new Set(arr)]
}

/**
 * 数组分组
 * @param {Array} arr - 数组
 * @param {string|Function} key - 分组键或函数
 * @returns {Object} 分组后的对象
 */
const groupBy = (arr, key) => {
  if (!Array.isArray(arr)) {
    return {}
  }

  return arr.reduce((result, item) => {
    const groupKey = typeof key === 'function' ? key(item) : item[key]
    if (!result[groupKey]) {
      result[groupKey] = []
    }
    result[groupKey].push(item)
    return result
  }, {})
}

/**
 * 对象处理
 */

/**
 * 深拷贝对象
 * @param {Object} obj - 原对象
 * @returns {Object} 拷贝后的对象
 */
const deepClone = (obj) => {
  if (obj === null || typeof obj !== 'object') {
    return obj
  }

  if (obj instanceof Date) {
    return new Date(obj.getTime())
  }

  if (obj instanceof Array) {
    return obj.map((item) => deepClone(item))
  }

  if (obj instanceof Object) {
    const copy = {}
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        copy[key] = deepClone(obj[key])
      }
    }
    return copy
  }

  return obj
}

/**
 * 对象合并
 * @param {Object} target - 目标对象
 * @param {...Object} sources - 源对象
 * @returns {Object} 合并后的对象
 */
const merge = (target, ...sources) => {
  if (!sources.length) return target

  const source = sources.shift()

  if (isObject(target) && isObject(source)) {
    for (const key in source) {
      if (isObject(source[key])) {
        if (!target[key]) Object.assign(target, { [key]: {} })
        merge(target[key], source[key])
      } else {
        Object.assign(target, { [key]: source[key] })
      }
    }
  }

  return merge(target, ...sources)
}

/**
 * 判断是否为对象
 * @param {any} item - 待检查项
 * @returns {boolean} 是否为对象
 */
const isObject = (item) => {
  return item && typeof item === 'object' && !Array.isArray(item)
}

/**
 * 微信小程序相关
 */

/**
 * 显示加载提示
 * @param {string} title - 提示文字
 */
const showLoading = (title = '加载中...') => {
  wx.showLoading({
    title: title,
    mask: true
  })
}

/**
 * 隐藏加载提示
 */
const hideLoading = () => {
  wx.hideLoading()
}

/**
 * 显示成功提示
 * @param {string} title - 提示文字
 */
const showSuccess = (title) => {
  wx.showToast({
    title: title,
    icon: 'success',
    duration: 2000
  })
}

/**
 * 显示错误提示
 * @param {string} title - 提示文字
 */
const showError = (title) => {
  wx.showToast({
    title: title,
    icon: 'error',
    duration: 2000
  })
}

/**
 * 显示普通提示
 * @param {string} title - 提示文字
 * @param {number} duration - 持续时间（毫秒）
 */
const showToast = (title, duration = 2000) => {
  wx.showToast({
    title: title,
    icon: 'none',
    duration: duration
  })
}

/**
 * 显示确认对话框
 * @param {string} title - 标题
 * @param {string} content - 内容
 * @param {string} confirmText - 确认按钮文字
 * @param {string} cancelText - 取消按钮文字
 * @returns {Promise} Promise 对象
 */
const showConfirm = (
  title,
  content,
  confirmText = '确定',
  cancelText = '取消'
) => {
  return new Promise((resolve, reject) => {
    wx.showModal({
      title: title,
      content: content,
      confirmText: confirmText,
      cancelText: cancelText,
      success: (res) => {
        if (res.confirm) {
          resolve(true)
        } else if (res.cancel) {
          resolve(false)
        }
      },
      fail: reject
    })
  })
}

/**
 * 页面跳转
 * @param {string} url - 页面路径
 * @param {Object} params - 页面参数
 */
const navigateTo = (url, params = {}) => {
  const queryString = Object.keys(params)
    .map((key) => `${key}=${encodeURIComponent(params[key])}`)
    .join('&')

  const fullUrl = queryString ? `${url}?${queryString}` : url

  wx.navigateTo({
    url: fullUrl,
    fail: () => {
      wx.switchTab({
        url: fullUrl
      })
    }
  })
}

/**
 * 返回上一页
 * @param {number} delta - 返回的页面数
 */
const navigateBack = (delta = 1) => {
  const pages = getCurrentPages()
  if (pages.length > 1) {
    wx.navigateBack({
      delta: delta
    })
  } else {
    wx.switchTab({
      url: '/pages/index/index'
    })
  }
}

/**
 * 防抖函数
 * @param {Function} func - 需要防抖的函数
 * @param {number} wait - 等待时间（毫秒）
 * @returns {Function} 防抖后的函数
 */
const debounce = (func, wait = 300) => {
  let timeout
  return function (...args) {
    const context = this
    clearTimeout(timeout)
    timeout = setTimeout(() => func.apply(context, args), wait)
  }
}

/**
 * 节流函数
 * @param {Function} func - 需要节流的函数
 * @param {number} wait - 等待时间（毫秒）
 * @returns {Function} 节流后的函数
 */
const throttle = (func, wait = 300) => {
  let lastTime = 0
  return function (...args) {
    const now = Date.now()
    if (now - lastTime >= wait) {
      func.apply(this, args)
      lastTime = now
    }
  }
}

/**
 * 休眠函数
 * @param {number} ms - 毫秒数
 * @returns {Promise} Promise 对象
 */
const sleep = (ms) => {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * 导出所有函数
 */
module.exports = {
  // 时间格式化
  formatTime,
  formatDateTime,
  formatCountdown,
  formatDuration,

  // 距离计算
  calculateDistance,
  formatDistance,
  isInRange,
  isInVoteRange,

  // 地理位置
  encodeGeoHash,
  getGeoHashNeighbors,

  // 数据验证
  validatePhone,
  validateIdCard,
  validateEmail,
  validateChineseName,

  // 字符串处理
  truncateString,
  maskPhone,
  maskIdCard,
  generateRandomString,

  // 数值处理
  formatNumber,
  formatPercentage,
  clamp,

  // 数组处理
  uniqueArray,
  groupBy,

  // 对象处理
  deepClone,
  merge,
  isObject,

  // 微信小程序相关
  showLoading,
  hideLoading,
  showSuccess,
  showError,
  showToast,
  showConfirm,
  navigateTo,
  navigateBack,

  // 工具函数
  debounce,
  throttle,
  sleep
}
