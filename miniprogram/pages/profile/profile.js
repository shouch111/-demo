// pages/profile/profile.js - 个人中心页面
const app = getApp()
const { get, post } = require('../../utils/api.js')
const { showToast, showLoading, hideLoading, showConfirm, formatTime, formatNumber } = require('../../utils/util.js')

Page({
  /**
   * 页面的初始数据
   */
  data: {
    // 页面类型：my(我的), other(他人)
    pageType: 'my',

    // 查看的用户openid
    viewOpenid: null,

    // 用户信息
    userInfo: null,
    isLoggedIn: false,
    openid: null,

    // 查看的用户详细信息
    viewUserInfo: null,
    loading: true,
    error: null,

    // 信用分信息
    creditInfo: {
      score: 100,
      level: 'normal',
      levelText: '普通',
      levelColor: '#FAAD14',
      history: [],
      trend: 'stable', // rising, stable, falling
      trendText: '稳定'
    },

    // 统计数据
    stats: {
      publishedCount: 0,
      passedCount: 0,
      rejectedCount: 0,
      voteCount: 0,
      witnessCount: 0,
      courtInitiatedCount: 0,
      juryCount: 0,
      juryReward: 0
    },

    // 发布记录
    publishedNews: [],
    publishedPage: 1,
    publishedPageSize: 10,
    hasMorePublished: true,
    loadingPublished: false,

    // 投票记录
    voteRecords: [],
    votePage: 1,
    votePageSize: 10,
    hasMoreVotes: true,
    loadingVotes: false,

    // 法庭记录
    courtRecords: [],
    courtPage: 1,
    courtPageSize: 10,
    hasMoreCourts: true,
    loadingCourts: false,

    // 当前查看的记录类型
    currentRecordType: 'published', // published, votes, courts

    // 菜单列表
    menuList: [
      {
        id: 'my_news',
        title: '我的发布',
        icon: '/images/publish-gray.png',
        count: 0
      },
      {
        id: 'my_votes',
        title: '我的投票',
        icon: '/images/vote-gray.png',
        count: 0
      },
      {
        id: 'my_courts',
        title: '法庭参与',
        icon: '/images/court-gray.png',
        count: 0
      },
      {
        id: 'credit_history',
        title: '信用记录',
        icon: '/images/credit-gray.png'
      },
      {
        id: 'settings',
        title: '设置',
        icon: '/images/settings-gray.png'
      }
    ],

    // 是否为管理员
    isAdmin: false,

    // 编辑状态
    isEditing: false,
    editForm: {
      nickname: '',
      avatar: ''
    },

    // 信用分等级配置
    creditLevelConfig: {
      excellent: {
        min: 120,
        text: '优秀',
        color: '#52C41A',
        icon: '/images/credit-excellent.png'
      },
      good: {
        min: 80,
        text: '良好',
        color: '#4A90E2',
        icon: '/images/credit-good.png'
      },
      normal: {
        min: 60,
        text: '普通',
        color: '#FAAD14',
        icon: '/images/credit-normal.png'
      },
      poor: {
        min: 0,
        text: '较差',
        color: '#F5222D',
        icon: '/images/credit-poor.png'
      }
    }
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    console.log('个人中心页面加载', options)

    const openid = options.openid

    if (openid) {
      // 查看他人页面
      this.setData({
        pageType: 'other',
        viewOpenid: openid
      })

      this.loadOtherUserInfo(openid)
    } else {
      // 查看自己的页面
      this.setData({
        pageType: 'my'
      })

      this.checkLoginStatus()
      this.loadMyInfo()
    }

    // 检查管理员权限
    this.checkAdminStatus()
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {
    if (this.data.pageType === 'my') {
      this.refreshUserInfo()
      this.refreshStats()
    }
  },

  /**
   * 页面下拉刷新
   */
  onPullDownRefresh() {
    console.log('下拉刷新')

    if (this.data.pageType === 'my') {
      this.loadMyInfo().then(() => {
        wx.stopPullDownRefresh()
      })
    } else {
      this.loadOtherUserInfo(this.data.viewOpenid).then(() => {
        wx.stopPullDownRefresh()
      })
    }
  },

  /**
   * 检查登录状态
   */
  checkLoginStatus() {
    const isLoggedIn = app.globalData.isLoggedIn
    const userInfo = app.globalData.userInfo
    const openid = app.globalData.openid
    const creditScore = app.globalData.creditScore

    this.setData({
      isLoggedIn: isLoggedIn,
      userInfo: userInfo,
      openid: openid
    })

    if (!isLoggedIn) {
      wx.showModal({
        title: '提示',
        content: '请先登录后查看个人中心',
        confirmText: '去登录',
        success: (res) => {
          if (res.confirm) {
            wx.navigateTo({
              url: '/pages/login/login'
            })
          } else {
            wx.switchTab({
              url: '/pages/index/index'
            })
          }
        }
      })
    }
  },

  /**
   * 刷新用户信息
   */
  refreshUserInfo() {
    this.setData({
      isLoggedIn: app.globalData.isLoggedIn,
      userInfo: app.globalData.userInfo,
      openid: app.globalData.openid
    })

    if (app.globalData.isLoggedIn) {
      this.loadMyInfo()
    }
  },

  /**
   * 刷新统计数据
   */
  refreshStats() {
    get('/stats/user', {}, { showLoading: false })
      .then(res => {
        this.setData({
          stats: res.data.stats
        })
      })
      .catch(error => {
        console.error('刷新统计数据失败:', error)
      })
  },

  /**
   * 加载我的信息
   */
  loadMyInfo() {
    return new Promise((resolve, reject) => {
      this.setData({
        loading: true,
        error: null
      })

      showLoading('加载中...')

      // 获取用户详细信息
      get('/user/info', {}, { showLoading: false })
        .then(res => {
          console.log('加载用户信息成功:', res)

          const userInfo = res.data.userInfo
          const creditInfo = res.data.creditInfo
          const stats = res.data.stats

          // 计算信用分等级
          const creditLevel = this.calculateCreditLevel(creditInfo.score)

          this.setData({
            userInfo: userInfo,
            creditInfo: {
              ...creditInfo,
              level: creditLevel.level,
              levelText: creditLevel.text,
              levelColor: creditLevel.color
            },
            stats: stats,
            menuList: this.data.menuList.map(item => {
              if (item.id === 'my_news') {
                item.count = stats.publishedCount
              } else if (item.id === 'my_votes') {
                item.count = stats.voteCount
              } else if (item.id === 'my_courts') {
                item.count = stats.courtInitiatedCount + stats.juryCount
              }
              return item
            }),
            loading: false
          })

          // 加载发布记录
          this.loadPublishedNews()

          hideLoading()
          resolve()
        })
        .catch(error => {
          console.error('加载用户信息失败:', error)
          hideLoading()

          this.setData({
            loading: false,
            error: error.message || '加载失败'
          })

          showToast('加载失败')
          reject(error)
        })
    })
  },

  /**
   * 加载他人信息
   */
  loadOtherUserInfo(openid) {
    return new Promise((resolve, reject) => {
      this.setData({
        loading: true,
        error: null
      })

      showLoading('加载中...')

      get('/user/info', { openid: openid }, { showLoading: false })
        .then(res => {
          console.log('加载他人信息成功:', res)

          const viewUserInfo = res.data.userInfo
          const creditInfo = res.data.creditInfo
          const stats = res.data.stats

          // 计算信用分等级
          const creditLevel = this.calculateCreditLevel(creditInfo.score)

          this.setData({
            viewUserInfo: viewUserInfo,
            creditInfo: {
              ...creditInfo,
              level: creditLevel.level,
              levelText: creditLevel.text,
              levelColor: creditLevel.color
            },
            stats: stats,
            loading: false
          })

          // 加载发布记录
          this.loadPublishedNews(openid)

          hideLoading()
          resolve()
        })
        .catch(error => {
          console.error('加载他人信息失败:', error)
          hideLoading()

          this.setData({
            loading: false,
            error: error.message || '加载失败'
          })

          showToast('加载失败')
          reject(error)
        })
    })
  },

  /**
   * 计算信用分等级
   */
  calculateCreditLevel(score) {
    const levels = this.data.creditLevelConfig

    if (score >= levels.excellent.min) {
      return {
        level: 'excellent',
        text: levels.excellent.text,
        color: levels.excellent.color
      }
    } else if (score >= levels.good.min) {
      return {
        level: 'good',
        text: levels.good.text,
        color: levels.good.color
      }
    } else if (score >= levels.normal.min) {
      return {
        level: 'normal',
        text: levels.normal.text,
        color: levels.normal.color
      }
    } else {
      return {
        level: 'poor',
        text: levels.poor.text,
        color: levels.poor.color
      }
    }
  },

  /**
   * 加载发布记录
   */
  loadPublishedNews(openid = null) {
    if (this.data.loadingPublished || !this.data.hasMorePublished) {
      return
    }

    this.setData({
      loadingPublished: true
    })

    const targetOpenid = openid || this.data.openid

    get('/user/news', {
      openid: targetOpenid,
      page: this.data.publishedPage,
      pageSize: this.data.publishedPageSize
    }, { showLoading: false })
      .then(res => {
        console.log('加载发布记录成功:', res)

        const newNews = res.data.list || []
        const hasMore = newNews.length >= this.data.publishedPageSize

        // 格式化时间
        newNews.forEach(news => {
          news.formattedTime = formatTime(news.publishTime)
        })

        this.setData({
          publishedNews: this.data.publishedPage === 1 ? newNews : [...this.data.publishedNews, ...newNews],
          publishedPage: this.data.publishedPage + 1,
          hasMorePublished: hasMore,
          loadingPublished: false
        })
      })
      .catch(error => {
        console.error('加载发布记录失败:', error)
        this.setData({
          loadingPublished: false
        })
      })
  },

  /**
   * 加载投票记录
   */
  loadVoteRecords(openid = null) {
    if (this.data.loadingVotes || !this.data.hasMoreVotes) {
      return
    }

    this.setData({
      loadingVotes: true
    })

    const targetOpenid = openid || this.data.openid

    get('/user/votes', {
      openid: targetOpenid,
      page: this.data.votePage,
      pageSize: this.data.votePageSize
    }, { showLoading: false })
      .then(res => {
        console.log('加载投票记录成功:', res)

        const newVotes = res.data.list || []
        const hasMore = newVotes.length >= this.data.votePageSize

        // 格式化时间
        newVotes.forEach(vote => {
          vote.formattedTime = formatTime(vote.voteTime)
        })

        this.setData({
          voteRecords: this.data.votePage === 1 ? newVotes : [...this.data.voteRecords, ...newVotes],
          votePage: this.data.votePage + 1,
          hasMoreVotes: hasMore,
          loadingVotes: false
        })
      })
      .catch(error => {
        console.error('加载投票记录失败:', error)
        this.setData({
          loadingVotes: false
        })
      })
  },

  /**
   * 加载法庭记录
   */
  loadCourtRecords(openid = null) {
    if (this.data.loadingCourts || !this.data.hasMoreCourts) {
      return
    }

    this.setData({
      loadingCourts: true
    })

    const targetOpenid = openid || this.data.openid

    get('/user/courts', {
      openid: targetOpenid,
      page: this.data.courtPage,
      pageSize: this.data.courtPageSize
    }, { showLoading: false })
      .then(res => {
        console.log('加载法庭记录成功:', res)

        const newCourts = res.data.list || []
        const hasMore = newCourts.length >= this.data.courtPageSize

        // 格式化时间
        newCourts.forEach(court => {
          court.formattedTime = formatTime(court.createTime)
        })

        this.setData({
          courtRecords: this.data.courtPage === 1 ? newCourts : [...this.data.courtRecords, ...newCourts],
          courtPage: this.data.courtPage + 1,
          hasMoreCourts: hasMore,
          loadingCourts: false
        })
      })
      .catch(error => {
        console.error('加载法庭记录失败:', error)
        this.setData({
          loadingCourts: false
        })
      })
  },

  /**
   * 切换记录类型
   */
  onSwitchRecordType(e) {
    const type = e.currentTarget.dataset.type

    this.setData({
      currentRecordType: type
    })

    // 根据类型加载相应记录
    if (type === 'published' && this.data.publishedNews.length === 0) {
      this.loadPublishedNews()
    } else if (type === 'votes' && this.data.voteRecords.length === 0) {
      this.loadVoteRecords()
    } else if (type === 'courts' && this.data.courtRecords.length === 0) {
      this.loadCourtRecords()
    }
  },

  /**
   * 点击菜单项
   */
  onMenuTap(e) {
    const menuId = e.currentTarget.dataset.id

    switch (menuId) {
      case 'my_news':
        this.setData({ currentRecordType: 'published' })
        if (this.data.publishedNews.length === 0) {
          this.loadPublishedNews()
        }
        break

      case 'my_votes':
        this.setData({ currentRecordType: 'votes' })
        if (this.data.voteRecords.length === 0) {
          this.loadVoteRecords()
        }
        break

      case 'my_courts':
        this.setData({ currentRecordType: 'courts' })
        if (this.data.courtRecords.length === 0) {
          this.loadCourtRecords()
        }
        break

      case 'credit_history':
        wx.navigateTo({
          url: '/pages/credit-history/credit-history'
        })
        break

      case 'settings':
        wx.navigateTo({
          url: '/pages/settings/settings'
        })
        break
    }
  },

  /**
   * 查看新闻详情
   */
  onViewNews(e) {
    const newsId = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/detail/detail?id=${newsId}`
    })
  },

  /**
   * 查看法庭详情
   */
  onViewCourt(e) {
    const courtId = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/court/court?courtId=${courtId}`
    })
  },

  /**
   * 编辑用户信息
   */
  onEditProfile() {
    this.setData({
      isEditing: true,
      editForm: {
        nickname: this.data.userInfo.nickname,
        avatar: this.data.userInfo.avatarUrl
      }
    })
  },

  /**
   * 选择头像
   */
  onChooseAvatar() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      sizeType: ['compressed'],
      success: (res) => {
        const tempFile = res.tempFiles[0]

        this.setData({
          editForm: {
            ...this.data.editForm,
            avatar: tempFile.tempFilePath
          }
        })
      }
    })
  },

  /**
   * 输入昵称
   */
  onNicknameInput(e) {
    this.setData({
      editForm: {
        ...this.data.editForm,
        nickname: e.detail.value
      }
    })
  },

  /**
   * 保存编辑
   */
  onSaveEdit() {
    const nickname = this.data.editForm.nickname.trim()

    if (!nickname || nickname.length < 2) {
      showToast('昵称至少需要2个字')
      return
    }

    showLoading('保存中...')

    // 上传头像
    this.uploadAvatar().then(avatarUrl => {
      // 更新用户信息
      post('/user/update', {
        nickname: nickname,
        avatarUrl: avatarUrl
      }, { showLoading: false })
        .then(res => {
          console.log('更新用户信息成功:', res)
          hideLoading()

          // 更新本地数据
          const userInfo = {
            ...this.data.userInfo,
            nickname: nickname,
            avatarUrl: avatarUrl
          }

          this.setData({
            userInfo: userInfo,
            isEditing: false
          })

          // 更新全局数据
          app.globalData.userInfo = userInfo
          wx.setStorageSync('userInfo', userInfo)

          showToast('保存成功')
        })
        .catch(error => {
          console.error('更新用户信息失败:', error)
          hideLoading()
          showToast('保存失败')
        })
    }).catch(error => {
      console.error('上传头像失败:', error)
      hideLoading()
      showToast('上传头像失败')
    })
  },

  /**
   * 上传头像
   */
  uploadAvatar() {
    return new Promise((resolve, reject) => {
      const avatar = this.data.editForm.avatar

      // 如果头像没有改变，直接返回原头像URL
      if (avatar === this.data.userInfo.avatarUrl) {
        resolve(avatar)
        return
      }

      const { upload } = require('../../utils/api.js')

      upload('/upload/image', avatar, 'avatar', {
        type: 'user_avatar'
      }, { showLoading: false })
        .then(res => {
          resolve(res.data.url)
        })
        .catch(reject)
    })
  },

  /**
   * 取消编辑
   */
  onCancelEdit() {
    this.setData({
      isEditing: false
    })
  },

  /**
   * 检查管理员权限
   */
  checkAdminStatus() {
    const openid = this.data.openid || app.globalData.openid

    if (!openid) {
      return
    }

    get('/admin/check', { openid: openid }, { showLoading: false })
      .then(res => {
        this.setData({
          isAdmin: res.data.isAdmin
        })
      })
      .catch(error => {
        console.error('检查管理员权限失败:', error)
      })
  },

  /**
   * 跳转到管理员页面
   */
  goToAdmin() {
    if (!this.data.isAdmin) {
      showToast('无权限访问')
      return
    }

    wx.navigateTo({
      url: '/pages/admin/admin'
    })
  },

  /**
   * 加载更多发布记录
   */
  onLoadMorePublished() {
    if (!this.data.hasMorePublished || this.data.loadingPublished) {
      return
    }

    this.loadPublishedNews()
  },

  /**
   * 加载更多投票记录
   */
  onLoadMoreVotes() {
    if (!this.data.hasMoreVotes || this.data.loadingVotes) {
      return
    }

    this.loadVoteRecords()
  },

  /**
   * 加载更多法庭记录
   */
  onLoadMoreCourts() {
    if (!this.data.hasMoreCourts || this.data.loadingCourts) {
      return
    }

    this.loadCourtRecords()
  },

  /**
   * 分享功能
   */
  onShareAppMessage() {
    const userInfo = this.data.pageType === 'my' ? this.data.userInfo : this.data.viewUserInfo

    if (!userInfo) {
      return {
        title: '咫尺天涯 - 个人中心',
        path: '/pages/index/index',
        imageUrl: '/images/share.png'
      }
    }

    return {
      title: `${userInfo.nickname}的信用分：${this.data.creditInfo.score}`,
      path: `/pages/profile/profile?openid=${userInfo.openid}`,
      imageUrl: userInfo.avatarUrl || '/images/share.png'
    }
  }
})
