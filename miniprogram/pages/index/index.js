// pages/index/index.js
const app = getApp()

Page({
  /**
   * 页面的初始数据
   */
  data: {
    // 用户信息
    userInfo: null,
    isLoggedIn: false,
    locationAuthorized: false,

    // 新闻列表
    newsList: [],
    loading: false,
    hasMore: true,
    page: 1,
    pageSize: 10,

    // 筛选条件
    currentLevel: 'all', // all, small, medium, large
    currentStatus: 'all', // all, voting, passed, rejected
    sortBy: 'time', // time, distance, hot

    // 影响力等级配置
    levelConfig: {
      small: {
        name: '小',
        voteTime: 15, // 分钟
        approveRate: 0.5, // 50%
        mortgage: 1 // 倍数
      },
      medium: {
        name: '中',
        voteTime: 45,
        approveRate: 0.6,
        mortgage: 3
      },
      large: {
        name: '大',
        voteTime: 120,
        approveRate: 0.75,
        mortgage: 5
      }
    },

    // 位置信息
    userLocation: null,
    locationName: '定位中...',

    // 管理员状态
    isAdmin: false
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    console.log('首页加载', options)

    // 检查登录状态
    this.checkLoginStatus()

    // 获取用户位置
    this.getUserLocation()

    // 检查管理员权限
    this.checkAdminStatus()
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {
    // 刷新用户信息
    this.refreshUserInfo()

    // 刷新新闻列表
    this.refreshNewsList()
  },

  /**
   * 页面下拉刷新
   */
  onPullDownRefresh() {
    console.log('下拉刷新')
    this.refreshNewsList().then(() => {
      wx.stopPullDownRefresh()
    })
  },

  /**
   * 页面上拉触底
   */
  onReachBottom() {
    console.log('上拉触底')
    if (this.data.hasMore && !this.data.loading) {
      this.loadMoreNews()
    }
  },

  /**
   * 检查登录状态
   */
  checkLoginStatus() {
    const isLoggedIn = app.globalData.isLoggedIn
    const userInfo = app.globalData.userInfo

    this.setData({
      isLoggedIn: isLoggedIn,
      userInfo: userInfo
    })

    if (!isLoggedIn) {
      // 未登录，显示登录引导
      console.log('用户未登录')
    }
  },

  /**
   * 刷新用户信息
   */
  refreshUserInfo() {
    this.setData({
      isLoggedIn: app.globalData.isLoggedIn,
      userInfo: app.globalData.userInfo,
      locationAuthorized: app.globalData.locationAuthorized
    })
  },

  /**
   * 获取用户位置
   */
  getUserLocation() {
    app.getUserLocation().then(location => {
      console.log('获取位置成功:', location)

      this.setData({
        userLocation: location
      })

      // 获取位置名称
      this.getLocationName(location)

      // 根据位置加载新闻
      this.loadNewsList()
    }).catch(error => {
      console.error('获取位置失败:', error)

      wx.showModal({
        title: '需要定位权限',
        content: '为了查看附近的新闻，请授权您的位置信息',
        confirmText: '去授权',
        success: (res) => {
          if (res.confirm) {
            this.authorizeLocation()
          }
        }
      })
    })
  },

  /**
   * 授权定位
   */
  authorizeLocation() {
    app.authorizeLocation().then(location => {
      this.setData({
        userLocation: location,
        locationAuthorized: true
      })

      this.getLocationName(location)
      this.loadNewsList()
    }).catch(error => {
      console.error('授权失败:', error)
      wx.showToast({
        title: '需要定位权限才能查看附近新闻',
        icon: 'none',
        duration: 2000
      })
    })
  },

  /**
   * 获取位置名称
   */
  getLocationName(location) {
    // 调用腾讯地图逆地理编码API
    wx.request({
      url: 'https://apis.map.qq.com/ws/geocoder/v1/',
      data: {
        location: `${location.latitude},${location.longitude}`,
        key: 'YOUR_TENCENT_MAP_KEY', // 需要替换为实际的腾讯地图key
        get_poi: 0
      },
      success: (res) => {
        if (res.data.status === 0) {
          const address = res.data.result
          const locationName = address.formatted_addresses?.recommend || address.address

          this.setData({
            locationName: locationName
          })
        }
      },
      fail: (error) => {
        console.error('获取位置名称失败:', error)
        this.setData({
          locationName: '定位失败'
        })
      }
    })
  },

  /**
   * 检查管理员状态
   */
  checkAdminStatus() {
    // 调用后台接口检查管理员权限
    const openid = app.globalData.openid
    if (!openid) {
      return
    }

    wx.request({
      url: app.globalData.apiBaseUrl + '/admin/check',
      data: { openid: openid },
      success: (res) => {
        if (res.statusCode === 200) {
          this.setData({
            isAdmin: res.data.isAdmin
          })
        }
      },
      fail: (error) => {
        console.error('检查管理员权限失败:', error)
      }
    })
  },

  /**
   * 加载新闻列表
   */
  loadNewsList() {
    if (!this.data.userLocation) {
      console.log('没有位置信息，无法加载新闻')
      return
    }

    this.setData({
      loading: true,
      page: 1,
      hasMore: true
    })

    const params = {
      latitude: this.data.userLocation.latitude,
      longitude: this.data.userLocation.longitude,
      page: this.data.page,
      pageSize: this.data.pageSize,
      level: this.data.currentLevel,
      status: this.data.currentStatus,
      sortBy: this.data.sortBy
    }

    wx.request({
      url: app.globalData.apiBaseUrl + '/news/list',
      data: params,
      success: (res) => {
        if (res.statusCode === 200) {
          const newsList = res.data.list || []

          this.setData({
            newsList: newsList,
            hasMore: newsList.length >= this.data.pageSize
          })
        }
      },
      fail: (error) => {
        console.error('加载新闻列表失败:', error)
        wx.showToast({
          title: '加载失败，请重试',
          icon: 'none'
        })
      },
      complete: () => {
        this.setData({
          loading: false
        })
      }
    })
  },

  /**
   * 刷新新闻列表
   */
  refreshNewsList() {
    return new Promise((resolve, reject) => {
      if (!this.data.userLocation) {
        resolve()
        return
      }

      this.setData({
        page: 1,
        hasMore: true
      })

      this.loadNewsList()
      resolve()
    })
  },

  /**
   * 加载更多新闻
   */
  loadMoreNews() {
    if (this.data.loading || !this.data.hasMore) {
      return
    }

    this.setData({
      loading: true,
      page: this.data.page + 1
    })

    const params = {
      latitude: this.data.userLocation.latitude,
      longitude: this.data.userLocation.longitude,
      page: this.data.page,
      pageSize: this.data.pageSize,
      level: this.data.currentLevel,
      status: this.data.currentStatus,
      sortBy: this.data.sortBy
    }

    wx.request({
      url: app.globalData.apiBaseUrl + '/news/list',
      data: params,
      success: (res) => {
        if (res.statusCode === 200) {
          const newNews = res.data.list || []

          this.setData({
            newsList: [...this.data.newsList, ...newNews],
            hasMore: newNews.length >= this.data.pageSize
          })
        }
      },
      fail: (error) => {
        console.error('加载更多失败:', error)
        this.setData({
          page: this.data.page - 1 // 回退页码
        })
        wx.showToast({
          title: '加载失败，请重试',
          icon: 'none'
        })
      },
      complete: () => {
        this.setData({
          loading: false
        })
      }
    })
  },

  /**
   * 筛选等级
   */
  onLevelChange(e) {
    const level = e.currentTarget.dataset.level
    this.setData({
      currentLevel: level
    })
    this.loadNewsList()
  },

  /**
   * 筛选状态
   */
  onStatusChange(e) {
    const status = e.currentTarget.dataset.status
    this.setData({
      currentStatus: status
    })
    this.loadNewsList()
  },

  /**
   * 排序方式
   */
  onSortChange(e) {
    const sortBy = e.currentTarget.dataset.sort
    this.setData({
      sortBy: sortBy
    })
    this.loadNewsList()
  },

  /**
   * 点击新闻项
   */
  onNewsTap(e) {
    const newsId = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/detail/detail?id=${newsId}`
    })
  },

  /**
   * 跳转到发布页面
   */
  goToPublish() {
    if (!this.data.isLoggedIn) {
      wx.showModal({
        title: '提示',
        content: '请先登录后再发布内容',
        confirmText: '去登录',
        success: (res) => {
          if (res.confirm) {
            wx.navigateTo({
              url: '/pages/login/login'
            })
          }
        }
      })
      return
    }

    if (!this.data.locationAuthorized) {
      wx.showModal({
        title: '需要定位权限',
        content: '发布内容需要授权您的位置信息',
        confirmText: '去授权',
        success: (res) => {
          if (res.confirm) {
            this.authorizeLocation()
          }
        }
      })
      return
    }

    wx.switchTab({
      url: '/pages/publish/publish'
    })
  },

  /**
   * 跳转到管理员页面
   */
  goToAdmin() {
    if (!this.data.isAdmin) {
      wx.showToast({
        title: '无权限访问',
        icon: 'none'
      })
      return
    }

    wx.navigateTo({
      url: '/pages/admin/admin'
    })
  },

  /**
   * 跳转到投票页面
   */
  goToVote(e) {
    const newsId = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/vote/vote?id=${newsId}`
    })
  },

  /**
   * 跳转到法庭页面
   */
  goToCourt(e) {
    const newsId = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/court/court?newsId=${newsId}`
    })
  },

  /**
   * 格式化时间
   */
  formatTime(time) {
    const date = new Date(time)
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

    // 其他
    const year = date.getFullYear()
    const month = (date.getMonth() + 1).toString().padStart(2, '0')
    const day = date.getDate().toString().padStart(2, '0')

    return `${year}-${month}-${day}`
  },

  /**
   * 格式化距离
   */
  formatDistance(distance) {
    if (distance < 1000) {
      return Math.round(distance) + 'm'
    } else {
      return (distance / 1000).toFixed(1) + 'km'
    }
  },

  /**
   * 计算投票剩余时间
   */
  getVoteRemainTime(news) {
    if (news.status !== 'voting') {
      return null
    }

    const voteStartTime = new Date(news.voteStartTime).getTime()
    const voteDuration = this.data.levelConfig[news.level].voteTime * 60 * 1000
    const endTime = voteStartTime + voteDuration
    const now = Date.now()
    const remain = endTime - now

    if (remain <= 0) {
      return '已结束'
    }

    const minutes = Math.floor(remain / 60000)
    const seconds = Math.floor((remain % 60000) / 1000)

    return `${minutes}分${seconds}秒`
  },

  /**
   * 获取投票进度百分比
   */
  getVoteProgress(news) {
    if (!news.totalVotes || news.totalVotes === 0) {
      return 0
    }
    return Math.round((news.approveVotes / news.totalVotes) * 100)
  },

  /**
   * 分享功能
   */
  onShareAppMessage() {
    return {
      title: '咫尺天涯 - 基于地理共识的邻里信息平台',
      path: '/pages/index/index',
      imageUrl: '/images/share.png'
    }
  },

  /**
   * 分享到朋友圈
   */
  onShareTimeline() {
    return {
      title: '咫尺天涯 - 基于地理共识的邻里信息平台',
      query: '',
      imageUrl: '/images/share.png'
    }
  },

  /**
   * 重新定位
   */
  refreshLocation() {
    wx.showLoading({
      title: '定位中...',
    })

    this.getUserLocation()

    setTimeout(() => {
      wx.hideLoading()
    }, 2000)
  }
})
