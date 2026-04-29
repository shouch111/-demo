// pages/vote/vote.js
const app = getApp()
const { get, post } = require('../../utils/api.js')
const { showToast, showLoading, hideLoading, showConfirm, formatTime, formatDistance, formatCountdown, calculateDistance, isInVoteRange } = require('../../utils/util.js')

Page({
  /**
   * 页面的初始数据
   */
  data: {
    // 新闻ID
    newsId: null,

    // 新闻信息
    newsInfo: null,
    loading: true,
    error: null,

    // 用户信息
    userInfo: null,
    isLoggedIn: false,
    creditScore: 100,
    openid: null,

    // 位置信息
    userLocation: null,
    distanceToNews: null,
    distanceStr: '',
    isInVoteRange: false,

    // 投票资格
    voteEligibility: {
      canVote: false,
      reason: '',
      checks: {
        login: false,
        location: false,
        distance: false,
        credit: false,
        notVoted: false,
        notPublisher: false
      }
    },

    // 投票状态
    voteStatus: {
      hasVoted: false,
      myVote: null, // approve, doubt
      voteTime: null,
      voteReward: 0
    },

    // 投票统计
    voteStats: {
      totalVotes: 0,
      approveVotes: 0,
      doubtVotes: 0,
      approveRate: 0,
      doubtRate: 0,
      requiredRate: 0,
      progress: 0,
      status: 'voting', // voting, passed, rejected, pending
      remainingTime: 0,
      remainingTimeText: '',
      estimatedResult: ''
    },

    // 投票配置
    voteConfig: {
      level: 'small',
      voteTime: 15, // 分钟
      approveRate: 50, // %
      radius: 1000, // 米
      mortgageMultiplier: 1
    },

    // 影响力等级配置
    levelConfig: {
      small: {
        name: '小',
        voteTime: 15,
        approveRate: 50,
        mortgage: 1,
        radius: 500,
        color: '#4A90E2'
      },
      medium: {
        name: '中',
        voteTime: 45,
        approveRate: 60,
        mortgage: 3,
        radius: 800,
        color: '#FA8C16'
      },
      large: {
        name: '大',
        voteTime: 120,
        approveRate: 75,
        mortgage: 5,
        radius: 1000,
        color: '#F5222D'
      }
    },

    // 投票类型
    voteType: null, // approve, doubt

    // 投票理由
    voteReason: '',
    showReasonInput: false,

    // 投票历史
    voteHistory: [],

    // 投票参与者列表（部分）
    voters: [],

    // 评论列表
    comments: [],

    // 实时更新
    autoRefresh: true,
    refreshInterval: 5000, // 5秒刷新一次

    // 定时器
    timeTimer: null,
    statsTimer: null,

    // 页面状态
    submittingVote: false,
    showVoteSuccess: false,
    voteSuccessData: null
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    console.log('投票页面加载', options)

    const newsId = options.id
    if (!newsId) {
      showToast('新闻ID不存在')
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
      return
    }

    this.setData({
      newsId: newsId
    })

    // 检查登录状态
    this.checkLoginStatus()

    // 获取用户位置
    this.getUserLocation()

    // 加载投票信息
    this.loadVoteInfo(newsId)

    // 启动定时器
    this.startTimers()
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {
    // 刷新用户信息
    this.refreshUserInfo()

    // 刷新位置信息
    this.refreshLocation()

    // 如果自动刷新开启，启动定时器
    if (this.data.autoRefresh) {
      this.startTimers()
    }
  },

  /**
   * 生命周期函数--监听页面隐藏
   */
  onHide() {
    // 停止定时器
    this.stopTimers()
  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload() {
    // 停止定时器
    this.stopTimers()
  },

  /**
   * 页面下拉刷新
   */
  onPullDownRefresh() {
    console.log('下拉刷新')
    this.loadVoteInfo(this.data.newsId).then(() => {
      wx.stopPullDownRefresh()
    })
  },

  /**
   * 检查登录状态
   */
  checkLoginStatus() {
    const isLoggedIn = app.globalData.isLoggedIn
    const userInfo = app.globalData.userInfo
    const creditScore = app.globalData.creditScore
    const openid = app.globalData.openid

    this.setData({
      isLoggedIn: isLoggedIn,
      userInfo: userInfo,
      creditScore: creditScore,
      openid: openid
    })

    if (!isLoggedIn) {
      this.setData({
        voteEligibility: {
          canVote: false,
          reason: '请先登录后再参与投票',
          checks: {
            login: false,
            location: false,
            distance: false,
            credit: false,
            notVoted: false,
            notPublisher: false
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
      creditScore: app.globalData.creditScore || 100,
      openid: app.globalData.openid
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

      // 计算距离
      if (this.data.newsInfo && this.data.newsInfo.location) {
        this.calculateDistance(location, this.data.newsInfo.location)
      }

    }).catch(error => {
      console.error('获取位置失败:', error)

      this.setData({
        voteEligibility: {
          ...this.data.voteEligibility,
          canVote: false,
          reason: '需要定位权限才能参与投票',
          checks: {
            ...this.data.voteEligibility.checks,
            location: false
          }
        }
      })

      wx.showModal({
        title: '需要定位权限',
        content: '参与投票需要授权您的位置信息，以验证您是否在事发地附近',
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
   * 刷新位置信息
   */
  refreshLocation() {
    const location = app.globalData.location
    if (location) {
      this.setData({
        userLocation: location
      })

      // 计算距离
      if (this.data.newsInfo && this.data.newsInfo.location) {
        this.calculateDistance(location, this.data.newsInfo.location)
      }
    }
  },

  /**
   * 授权定位
   */
  authorizeLocation() {
    app.authorizeLocation().then(location => {
      this.setData({
        userLocation: location
      })

      // 计算距离
      if (this.data.newsInfo && this.data.newsInfo.location) {
        this.calculateDistance(location, this.data.newsInfo.location)
      }

      // 重新检查投票资格
      this.checkVoteEligibility()

    }).catch(error => {
      console.error('授权失败:', error)
      showToast('需要定位权限才能参与投票')
    })
  },

  /**
   * 计算距离
   */
  calculateDistance(userLocation, newsLocation) {
    const distance = calculateDistance(
      userLocation.latitude,
      userLocation.longitude,
      newsLocation.latitude,
      newsLocation.longitude
    )

    const distanceStr = formatDistance(distance)

    // 根据等级判断是否在投票范围内
    const voteRadius = this.data.voteConfig.radius || 1000
    const isInVoteRange = distance <= voteRadius

    this.setData({
      distanceToNews: distance,
      distanceStr: distanceStr,
      isInVoteRange: isInVoteRange
    })

    // 重新检查投票资格
    this.checkVoteEligibility()
  },

  /**
   * 加载投票信息
   */
  loadVoteInfo(newsId) {
    return new Promise((resolve, reject) => {
      this.setData({
        loading: true,
        error: null
      })

      get('/vote/info', { newsId: newsId }, { showLoading: false })
        .then(res => {
          console.log('加载投票信息成功:', res)

          const voteInfo = res.data

          // 设置投票配置
          const levelConfig = this.data.levelConfig[voteInfo.level]

          this.setData({
            newsInfo: voteInfo.newsInfo,
            voteConfig: {
              level: voteInfo.level,
              voteTime: levelConfig.voteTime,
              approveRate: levelConfig.approveRate,
              radius: levelConfig.radius,
              mortgageMultiplier: levelConfig.mortgage
            },
            voteStats: {
              totalVotes: voteInfo.totalVotes || 0,
              approveVotes: voteInfo.approveVotes || 0,
              doubtVotes: voteInfo.doubtVotes || 0,
              approveRate: voteInfo.approveRate || 0,
              doubtRate: voteInfo.doubtRate || 0,
              requiredRate: levelConfig.approveRate,
              progress: voteInfo.approveRate || 0,
              status: voteInfo.status || 'voting',
              remainingTime: voteInfo.remainingTime || 0,
              remainingTimeText: voteInfo.remainingTime > 0 ? formatCountdown(voteInfo.remainingTime) : '已结束'
            },
            voteHistory: voteInfo.voteHistory || [],
            voters: voteInfo.voters || [],
            loading: false
          })

          // 计算距离（如果已有位置信息）
          if (this.data.userLocation && voteInfo.newsInfo.location) {
            this.calculateDistance(this.data.userLocation, voteInfo.newsInfo.location)
          }

          // 检查投票资格
          this.checkVoteEligibility()

          // 加载投票状态
          this.loadVoteStatus(newsId)

          // 加载评论
          this.loadComments(newsId)

          resolve()
        })
        .catch(error => {
          console.error('加载投票信息失败:', error)

          this.setData({
            loading: false,
            error: error.message || '加载失败'
          })

          showToast('加载失败，请重试')
          reject(error)
        })
    })
  },

  /**
   * 检查投票资格
   */
  checkVoteEligibility() {
    const checks = {
      login: this.data.isLoggedIn,
      location: this.data.userLocation !== null,
      distance: this.data.isInVoteRange,
      credit: this.data.creditScore >= 0,
      notVoted: !this.data.voteStatus.hasVoted,
      notPublisher: this.data.newsInfo && this.data.openid !== this.data.newsInfo.publisherOpenid
    }

    // 检查各项条件
    let reason = ''
    if (!checks.login) {
      reason = '请先登录'
    } else if (!checks.location) {
      reason = '需要定位权限'
    } else if (!checks.distance) {
      reason = `您不在投票范围内（${this.data.voteConfig.radius}米内），当前距离${this.data.distanceStr}`
    } else if (!checks.credit) {
      reason = '信用分不足'
    } else if (!checks.notVoted) {
      reason = '您已参与投票'
    } else if (!checks.notPublisher) {
      reason = '发布者不能投票自己的内容'
    }

    const canVote = Object.values(checks).every(check => check === true)

    this.setData({
      voteEligibility: {
        canVote: canVote,
        reason: reason,
        checks: checks
      }
    })
  },

  /**
   * 加载投票状态
   */
  loadVoteStatus(newsId) {
    if (!this.data.isLoggedIn) {
      return
    }

    get('/vote/check', { newsId: newsId }, { showLoading: false })
      .then(res => {
        console.log('投票状态:', res)

        this.setData({
          voteStatus: {
            hasVoted: res.data.hasVoted,
            myVote: res.data.myVote,
            voteTime: res.data.voteTime,
            voteReward: res.data.reward || 0
          }
        })

        // 更新投票资格检查
        this.checkVoteEligibility()
      })
      .catch(error => {
        console.error('检查投票状态失败:', error)
      })
  },

  /**
   * 加载评论
   */
  loadComments(newsId) {
    get('/news/comments', {
      newsId: newsId,
      page: 1,
      pageSize: 20
    }, { showLoading: false })
      .then(res => {
        const comments = res.data.list || []

        // 格式化时间
        comments.forEach(comment => {
          comment.formattedTime = formatTime(comment.createTime)
        })

        this.setData({
          comments: comments
        })
      })
      .catch(error => {
        console.error('加载评论失败:', error)
      })
  },

  /**
   * 刷新投票统计
   */
  refreshVoteStats() {
    if (!this.data.newsId || this.data.voteStats.status !== 'voting') {
      return
    }

    get('/vote/stats', { newsId: this.data.newsId }, { showLoading: false })
      .then(res => {
        console.log('刷新投票统计:', res)

        const stats = res.data

        this.setData({
          voteStats: {
            totalVotes: stats.totalVotes,
            approveVotes: stats.approveVotes,
            doubtVotes: stats.doubtVotes,
            approveRate: stats.approveRate,
            doubtRate: stats.doubtRate,
            progress: stats.approveRate,
            remainingTime: stats.remainingTime,
            remainingTimeText: stats.remainingTime > 0 ? formatCountdown(stats.remainingTime) : '已结束',
            estimatedResult: this.estimateResult(stats.approveRate, stats.remainingTime)
          }
        })

        // 如果投票结束，停止定时器
        if (stats.remainingTime <= 0 || stats.status !== 'voting') {
          this.stopTimers()

          // 加载最终结果
          this.loadVoteInfo(this.data.newsId)
        }
      })
      .catch(error => {
        console.error('刷新投票统计失败:', error)
      })
  },

  /**
   * 预估投票结果
   */
  estimateResult(approveRate, remainingTime) {
    const requiredRate = this.data.voteStats.requiredRate

    if (approveRate >= requiredRate) {
      return '有望通过'
    } else if (approveRate >= requiredRate * 0.8) {
      return '接近通过标准'
    } else if (remainingTime > 0) {
      return '需要更多认同票'
    } else {
      return '可能被驳回'
    }
  },

  /**
   * 选择投票类型 - 认同
   */
  onSelectApprove() {
    this.setData({
      voteType: 'approve',
      showReasonInput: false,
      voteReason: ''
    })

    // 直接提交认同票
    this.onSubmitVote()
  },

  /**
   * 选择投票类型 - 存疑
   */
  onSelectDoubt() {
    this.setData({
      voteType: 'doubt',
      showReasonInput: true
    })
  },

  /**
   * 输入投票理由
   */
  onReasonInput(e) {
    this.setData({
      voteReason: e.detail.value
    })
  },

  /**
   * 提交投票
   */
  onSubmitVote() {
    // 检查投票类型
    if (!this.data.voteType) {
      showToast('请选择投票类型')
      return
    }

    // 检查投票资格
    if (!this.data.voteEligibility.canVote) {
      showToast(this.data.voteEligibility.reason)
      return
    }

    // 存疑票需要理由
    if (this.data.voteType === 'doubt') {
      const reason = this.data.voteReason.trim()
      if (!reason || reason.length < 10) {
        showToast('存疑票需要说明理由（至少10字）')
        return
      }
    }

    // 显示确认对话框
    const voteText = this.data.voteType === 'approve' ? '认同' : '存疑'
    const content = this.data.voteType === 'approve'
      ? '您认同这条新闻的真实性吗？投票后将无法更改。'
      : '您对这条新闻的真实性存有疑问吗？请说明您的疑虑。'

    showConfirm(
      `确认${voteText}投票`,
      content,
      '确认投票',
      '取消'
    ).then(confirm => {
      if (confirm) {
        this.doSubmitVote()
      }
    })
  },

  /**
   * 执行投票提交
   */
  doSubmitVote() {
    if (this.data.submittingVote) {
      return
    }

    this.setData({
      submittingVote: true
    })

    showLoading('投票中...')

    post('/vote/submit', {
      newsId: this.data.newsId,
      voteType: this.data.voteType,
      reason: this.data.voteReason,
      latitude: this.data.userLocation.latitude,
      longitude: this.data.userLocation.longitude
    }, { showLoading: false })
      .then(res => {
        console.log('投票成功:', res)
        hideLoading()

        // 更新投票状态
        this.setData({
          voteStatus: {
            hasVoted: true,
            myVote: this.data.voteType,
            voteTime: new Date().getTime(),
            voteReward: res.data.reward || 0
          },
          showVoteSuccess: true,
          voteSuccessData: {
            voteType: this.data.voteType,
            reward: res.data.reward || 0,
            message: res.data.message || '投票成功'
          },
          submittingVote: false,
          showReasonInput: false,
          voteReason: ''
        })

        // 停止定时器（已投票）
        this.stopTimers()

        // 刷新投票统计
        this.refreshVoteStats()

        // 刷新投票资格
        this.checkVoteEligibility()

        // 显示成功动画
        setTimeout(() => {
          this.setData({
            showVoteSuccess: false
          })
        }, 3000)
      })
      .catch(error => {
        console.error('投票失败:', error)
        hideLoading()

        this.setData({
          submittingVote: false
        })

        wx.showModal({
          title: '投票失败',
          content: error.message || '投票失败，请重试',
          confirmText: '重试',
          success: (res) => {
            if (res.confirm) {
              this.doSubmitVote()
            }
          }
        })
      })
  },

  /**
   * 查看投票历史
   */
  onViewVoteHistory() {
    // 跳转到投票历史页面
    wx.navigateTo({
      url: `/pages/vote-history/vote-history?newsId=${this.data.newsId}`
    })
  },

  /**
   * 查看投票者列表
   */
  onViewVoters() {
    // 显示投票者列表弹窗
    this.setData({
      showVotersModal: true
    })
  },

  /**
   * 关闭投票者列表
   */
  onCloseVotersModal() {
    this.setData({
      showVotersModal: false
    })
  },

  /**
   * 启动定时器
   */
  startTimers() {
    // 停止之前的定时器
    this.stopTimers()

    // 时间刷新定时器（每10秒）
    this.timeTimer = setInterval(() => {
      if (this.data.voteStats.remainingTime > 0) {
        const newTime = this.data.voteStats.remainingTime - 10000
        this.setData({
          voteStats: {
            ...this.data.voteStats,
            remainingTime: newTime,
            remainingTimeText: newTime > 0 ? formatCountdown(newTime) : '已结束'
          }
        })

        if (newTime <= 0) {
          this.stopTimers()
          this.loadVoteInfo(this.data.newsId)
        }
      }
    }, 10000)

    // 投票统计刷新定时器（每5秒）
    this.statsTimer = setInterval(() => {
      if (this.data.autoRefresh && this.data.voteStats.status === 'voting') {
        this.refreshVoteStats()
      }
    }, this.data.refreshInterval)
  },

  /**
   * 停止定时器
   */
  stopTimers() {
    if (this.timeTimer) {
      clearInterval(this.timeTimer)
      this.timeTimer = null
    }

    if (this.statsTimer) {
      clearInterval(this.statsTimer)
      this.statsTimer = null
    }
  },

  /**
   * 切换自动刷新
   */
  onToggleAutoRefresh() {
    const autoRefresh = !this.data.autoRefresh

    this.setData({
      autoRefresh: autoRefresh
    })

    if (autoRefresh) {
      this.startTimers()
      showToast('已开启自动刷新')
    } else {
      this.stopTimers()
      showToast('已关闭自动刷新')
    }
  },

  /**
   * 手动刷新
   */
  onManualRefresh() {
    this.loadVoteInfo(this.data.newsId)
    showToast('已刷新')
  },

  /**
   * 评论输入
   */
  onCommentInput(e) {
    this.setData({
      commentContent: e.detail.value
    })
  },

  /**
   * 提交评论
   */
  onSubmitComment() {
    // 检查登录
    if (!this.data.isLoggedIn) {
      showToast('请先登录')
      return
    }

    const content = this.data.commentContent.trim()
    if (!content || content.length < 5) {
      showToast('评论至少需要5个字')
      return
    }

    showLoading('提交中...')

    post('/news/comment', {
      newsId: this.data.newsId,
      content: content
    }, { showLoading: false })
      .then(res => {
        hideLoading()

        // 清空输入
        this.setData({
          commentContent: ''
        })

        // 刷新评论
        this.loadComments(this.data.newsId)

        showToast('评论成功')
      })
      .catch(error => {
        hideLoading()
        showToast('评论失败')
      })
  },

  /**
   * 返回详情页
   */
  goToDetail() {
    wx.navigateTo({
      url: `/pages/detail/detail?id=${this.data.newsId}`
    })
  },

  /**
   * 分享功能
   */
  onShareAppMessage() {
    const newsInfo = this.data.newsInfo
    if (!newsInfo) {
      return {
        title: '咫尺天涯 - 参与投票验证',
        path: '/pages/index/index',
        imageUrl: '/images/share.png'
      }
    }

    return {
      title: `投票验证：${newsInfo.title}`,
      path: `/pages/vote/vote?id=${this.data.newsId}`,
      imageUrl: newsInfo.images && newsInfo.images.length > 0 ? newsInfo.images[0] : '/images/share.png'
    }
  }
})
