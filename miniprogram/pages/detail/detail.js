// pages/detail/detail.js
const app = getApp()
const { get, post } = require('../../utils/api.js')
const { showToast, showLoading, hideLoading, showConfirm, formatTime, formatDistance, formatCountdown } = require('../../utils/util.js')

Page({
  /**
   * 页面的初始数据
   */
  data: {
    // 新闻ID
    newsId: null,

    // 新闻详情
    newsDetail: null,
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

    // 投票状态
    voteStatus: {
      hasVoted: false,
      myVote: null, // approve, doubt
      canVote: false,
      voteReason: ''
    },

    // 投票统计
    voteStats: {
      totalVotes: 0,
      approveVotes: 0,
      doubtVotes: 0,
      approveRate: 0,
      doubtRate: 0,
      requiredRate: 0,
      remainingTime: 0,
      remainingTimeText: ''
    },

    // 追惩状态
    courtStatus: {
      canInitiate: false,
      hasInitiated: false,
      courtId: null,
      courtCount: 0,
      initiateReason: ''
    },

    // 评论列表
    comments: [],
    commentPage: 1,
    commentPageSize: 20,
    hasMoreComments: true,
    loadingComments: false,

    // 评论输入
    commentContent: '',
    replyTo: null,
    replyToName: '',

    // 影响力等级配置
    levelConfig: {
      small: {
        name: '小',
        voteTime: 15,
        approveRate: 50,
        mortgage: 1
      },
      medium: {
        name: '中',
        voteTime: 45,
        approveRate: 60,
        mortgage: 3
      },
      large: {
        name: '大',
        voteTime: 120,
        approveRate: 75,
        mortgage: 5
      }
    },

    // 图片预览
    previewImages: [],
    currentImageIndex: 0,

    // 是否为发布者
    isPublisher: false,

    // 管理员状态
    isAdmin: false,

    // 时间刷新定时器
    timeTimer: null
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    console.log('详情页面加载', options)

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

    // 加载新闻详情
    this.loadNewsDetail(newsId)

    // 启动时间刷新定时器
    this.startTimeTimer()
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {
    // 刷新用户信息
    this.refreshUserInfo()

    // 刷新位置信息
    this.refreshLocation()
  },

  /**
   * 生命周期函数--监听页面隐藏
   */
  onHide() {
    // 停止定时器
    this.stopTimeTimer()
  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload() {
    // 停止定时器
    this.stopTimeTimer()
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
   * 刷新位置信息
   */
  refreshLocation() {
    const location = app.globalData.location
    if (location) {
      this.setData({
        userLocation: location
      })

      // 计算距离
      if (this.data.newsDetail && this.data.newsDetail.location) {
        this.calculateDistance(location, this.data.newsDetail.location)
      }
    }
  },

  /**
   * 加载新闻详情
   */
  loadNewsDetail(newsId) {
    this.setData({
      loading: true,
      error: null
    })

    showLoading('加载中...')

    get('/news/detail', { id: newsId }, { showLoading: false })
      .then(res => {
        console.log('加载新闻详情成功:', res)

        const newsDetail = res.data

        // 格式化数据
        newsDetail.formattedTime = formatTime(newsDetail.publishTime)
        newsDetail.formattedUpdateTime = formatTime(newsDetail.updateTime)

        // 计算投票进度
        if (newsDetail.status === 'voting') {
          this.calculateVoteProgress(newsDetail)
        }

        // 检查是否为发布者
        const isPublisher = this.data.openid === newsDetail.publisherOpenid

        // 计算距离
        if (this.data.userLocation && newsDetail.location) {
          this.calculateDistance(this.data.userLocation, newsDetail.location)
        }

        this.setData({
          newsDetail: newsDetail,
          loading: false,
          isPublisher: isPublisher,
          previewImages: newsDetail.images || []
        })

        // 加载投票状态
        this.loadVoteStatus(newsId)

        // 加载追惩状态
        this.loadCourtStatus(newsId)

        // 加载评论列表
        this.loadComments(newsId)

        // 检查管理员权限
        this.checkAdminStatus()

        hideLoading()
      })
      .catch(error => {
        console.error('加载新闻详情失败:', error)
        hideLoading()

        this.setData({
          loading: false,
          error: error.message || '加载失败'
        })

        showToast('加载失败，请重试')
      })
  },

  /**
   * 计算距离
   */
  calculateDistance(userLocation, newsLocation) {
    // 使用工具函数计算距离
    const util = require('../../utils/util.js')
    const distance = util.calculateDistance(
      userLocation.latitude,
      userLocation.longitude,
      newsLocation.latitude,
      newsLocation.longitude
    )

    const distanceStr = util.formatDistance(distance)

    this.setData({
      distanceToNews: distance,
      distanceStr: distanceStr
    })
  },

  /**
   * 计算投票进度
   */
  calculateVoteProgress(newsDetail) {
    const levelConfig = this.data.levelConfig[newsDetail.level]
    const voteStartTime = new Date(newsDetail.voteStartTime).getTime()
    const voteDuration = levelConfig.voteTime * 60 * 1000
    const endTime = voteStartTime + voteDuration
    const now = Date.now()
    const remainingTime = endTime - now

    const voteStats = {
      totalVotes: newsDetail.totalVotes || 0,
      approveVotes: newsDetail.approveVotes || 0,
      doubtVotes: newsDetail.doubtVotes || 0,
      approveRate: newsDetail.totalVotes > 0 ? Math.round((newsDetail.approveVotes / newsDetail.totalVotes) * 100) : 0,
      doubtRate: newsDetail.totalVotes > 0 ? Math.round((newsDetail.doubtVotes / newsDetail.totalVotes) * 100) : 0,
      requiredRate: levelConfig.approveRate,
      remainingTime: remainingTime,
      remainingTimeText: remainingTime > 0 ? formatCountdown(remainingTime) : '已结束'
    }

    this.setData({
      voteStats: voteStats
    })
  },

  /**
   * 加载投票状态
   */
  loadVoteStatus(newsId) {
    if (!this.data.isLoggedIn) {
      this.setData({
        voteStatus: {
          hasVoted: false,
          myVote: null,
          canVote: false,
          voteReason: '需要登录才能投票'
        }
      })
      return
    }

    get('/vote/check', { newsId: newsId }, { showLoading: false })
      .then(res => {
        console.log('投票状态:', res)

        const voteStatus = {
          hasVoted: res.data.hasVoted,
          myVote: res.data.myVote,
          canVote: res.data.canVote,
          voteReason: res.data.reason || ''
        }

        this.setData({
          voteStatus: voteStatus
        })
      })
      .catch(error => {
        console.error('检查投票状态失败:', error)
      })
  },

  /**
   * 加载追惩状态
   */
  loadCourtStatus(newsId) {
    get('/court/check', { newsId: newsId }, { showLoading: false })
      .then(res => {
        console.log('追惩状态:', res)

        const courtStatus = {
          canInitiate: res.data.canInitiate,
          hasInitiated: res.data.hasInitiated,
          courtId: res.data.courtId,
          courtCount: res.data.courtCount || 0,
          initiateReason: res.data.reason || ''
        }

        this.setData({
          courtStatus: courtStatus
        })
      })
      .catch(error => {
        console.error('检查追惩状态失败:', error)
      })
  },

  /**
   * 加载评论列表
   */
  loadComments(newsId) {
    if (this.data.loadingComments || !this.data.hasMoreComments) {
      return
    }

    this.setData({
      loadingComments: true
    })

    get('/news/comments', {
      newsId: newsId,
      page: this.data.commentPage,
      pageSize: this.data.commentPageSize
    }, { showLoading: false })
      .then(res => {
        console.log('加载评论成功:', res)

        const newComments = res.data.list || []
        const hasMore = newComments.length >= this.data.commentPageSize

        // 格式化评论时间
        newComments.forEach(comment => {
          comment.formattedTime = formatTime(comment.createTime)
        })

        this.setData({
          comments: this.data.commentPage === 1 ? newComments : [...this.data.comments, ...newComments],
          commentPage: this.data.commentPage + 1,
          hasMoreComments: hasMore,
          loadingComments: false
        })
      })
      .catch(error => {
        console.error('加载评论失败:', error)
        this.setData({
          loadingComments: false
        })
      })
  },

  /**
   * 检查管理员权限
   */
  checkAdminStatus() {
    const openid = this.data.openid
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
   * 启动时间刷新定时器
   */
  startTimeTimer() {
    // 每10秒刷新一次投票剩余时间
    this.timeTimer = setInterval(() => {
      if (this.data.newsDetail && this.data.newsDetail.status === 'voting') {
        this.calculateVoteProgress(this.data.newsDetail)
      }
    }, 10000)
  },

  /**
   * 停止时间刷新定时器
   */
  stopTimeTimer() {
    if (this.timeTimer) {
      clearInterval(this.timeTimer)
      this.timeTimer = null
    }
  },

  /**
   * 投票 - 认同
   */
  onVoteApprove() {
    this.submitVote('approve')
  },

  /**
   * 投票 - 存疑
   */
  onVoteDoubt() {
    this.submitVote('doubt')
  },

  /**
   * 提交投票
   */
  submitVote(voteType) {
    // 检查登录状态
    if (!this.data.isLoggedIn) {
      wx.showModal({
        title: '提示',
        content: '请先登录后再投票',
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

    // 检查投票资格
    if (!this.data.voteStatus.canVote) {
      showToast(this.data.voteStatus.voteReason || '无法投票')
      return
    }

    // 检查是否已投票
    if (this.data.voteStatus.hasVoted) {
      showToast('您已经投过票了')
      return
    }

    // 检查定位
    if (!this.data.userLocation) {
      showToast('需要定位权限才能投票')
      return
    }

    // 检查距离（需要在1000米内）
    if (this.data.distanceToNews > 1000) {
      showToast('您不在投票范围内（1000米内）')
      return
    }

    // 确认投票
    showConfirm(
      '确认投票',
      voteType === 'approve' ? '您认同这条新闻的真实性吗？' : '您对这条新闻的真实性存有疑问吗？',
      '确认',
      '取消'
    ).then(confirm => {
      if (confirm) {
        this.doSubmitVote(voteType)
      }
    })
  },

  /**
   * 执行投票提交
   */
  doSubmitVote(voteType) {
    showLoading('投票中...')

    post('/vote/submit', {
      newsId: this.data.newsId,
      voteType: voteType,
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
            myVote: voteType,
            canVote: false,
            voteReason: '您已参与投票'
          }
        })

        // 刷新新闻详情
        this.loadNewsDetail(this.data.newsId)

        showToast('投票成功')

        // 增加信用分提示
        if (res.data.creditBonus > 0) {
          setTimeout(() => {
            wx.showModal({
              title: '恭喜',
              content: `投票成功！获得${res.data.creditBonus}信用分奖励`,
              confirmText: '知道了',
              showCancel: false
            })
          }, 1000)
        }
      })
      .catch(error => {
        console.error('投票失败:', error)
        hideLoading()

        wx.showModal({
          title: '投票失败',
          content: error.message || '投票失败，请重试',
          confirmText: '重试',
          success: (res) => {
            if (res.confirm) {
              this.doSubmitVote(voteType)
            }
          }
        })
      })
  },

  /**
   * 发起追惩
   */
  onInitiateCourt() {
    // 检查登录状态
    if (!this.data.isLoggedIn) {
      wx.showModal({
        title: '提示',
        content: '请先登录后再发起追惩',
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

    // 检查追惩资格
    if (!this.data.courtStatus.canInitiate) {
      showToast(this.data.courtStatus.initiateReason || '无法发起追惩')
      return
    }

    // 跳转到追惩页面
    wx.navigateTo({
      url: `/pages/court/court?newsId=${this.data.newsId}&action=initiate`
    })
  },

  /**
   * 查看追惩详情
   */
  onViewCourt(e) {
    const courtId = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/court/court?courtId=${courtId}`
    })
  },

  /**
   * 预览图片
   */
  onPreviewImage(e) {
    const index = e.currentTarget.dataset.index
    const urls = this.data.previewImages

    wx.previewImage({
      current: urls[index],
      urls: urls
    })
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
    // 检查登录状态
    if (!this.data.isLoggedIn) {
      wx.showModal({
        title: '提示',
        content: '请先登录后再评论',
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

    const content = this.data.commentContent.trim()
    if (!content) {
      showToast('请输入评论内容')
      return
    }

    if (content.length < 5) {
      showToast('评论至少需要5个字')
      return
    }

    showLoading('提交中...')

    post('/news/comment', {
      newsId: this.data.newsId,
      content: content,
      replyTo: this.data.replyTo
    }, { showLoading: false })
      .then(res => {
        console.log('评论成功:', res)
        hideLoading()

        // 清空输入
        this.setData({
          commentContent: '',
          replyTo: null,
          replyToName: ''
        })

        // 重置评论页并刷新
        this.setData({
          commentPage: 1,
          hasMoreComments: true
        })

        this.loadComments(this.data.newsId)

        showToast('评论成功')
      })
      .catch(error => {
        console.error('评论失败:', error)
        hideLoading()
        showToast('评论失败，请重试')
      })
  },

  /**
   * 回复评论
   */
  onReplyComment(e) {
    const commentId = e.currentTarget.dataset.id
    const userName = e.currentTarget.dataset.name

    this.setData({
      replyTo: commentId,
      replyToName: userName
    })

    showToast(`回复 ${userName}`)
  },

  /**
   * 取消回复
   */
  onCancelReply() {
    this.setData({
      replyTo: null,
      replyToName: ''
    })
  },

  /**
   * 加载更多评论
   */
  onLoadMoreComments() {
    if (!this.data.hasMoreComments || this.data.loadingComments) {
      return
    }

    this.loadComments(this.data.newsId)
  },

  /**
   * 管理员作废内容
   */
  onInvalidateNews() {
    if (!this.data.isAdmin) {
      showToast('无权限')
      return
    }

    wx.showModal({
      title: '作废内容',
      content: '请输入作废理由',
      editable: true,
      placeholderText: '例如：内容严重违规',
      success: (res) => {
        if (res.confirm && res.content) {
          this.doInvalidateNews(res.content)
        }
      }
    })
  },

  /**
   * 执行作废
   */
  doInvalidateNews(reason) {
    showLoading('处理中...')

    post('/admin/invalidate', {
      newsId: this.data.newsId,
      reason: reason
    }, { showLoading: false })
      .then(res => {
        console.log('作废成功:', res)
        hideLoading()

        showToast('已作废')

        // 刷新详情
        this.loadNewsDetail(this.data.newsId)
      })
      .catch(error => {
        console.error('作废失败:', error)
        hideLoading()
        showToast('操作失败')
      })
  },

  /**
   * 分享功能
   */
  onShareAppMessage() {
    const newsDetail = this.data.newsDetail
    if (!newsDetail) {
      return {
        title: '咫尺天涯 - 基于地理共识的邻里信息平台',
        path: '/pages/index/index',
        imageUrl: '/images/share.png'
      }
    }

    return {
      title: newsDetail.title,
      path: `/pages/detail/detail?id=${newsDetail.id}`,
      imageUrl: newsDetail.images && newsDetail.images.length > 0 ? newsDetail.images[0] : '/images/share.png'
    }
  },

  /**
   * 分享到朋友圈
   */
  onShareTimeline() {
    const newsDetail = this.data.newsDetail
    if (!newsDetail) {
      return {
        title: '咫尺天涯 - 基于地理共识的邻里信息平台',
        query: '',
        imageUrl: '/images/share.png'
      }
    }

    return {
      title: newsDetail.title,
      query: `id=${newsDetail.id}`,
      imageUrl: newsDetail.images && newsDetail.images.length > 0 ? newsDetail.images[0] : '/images/share.png'
    }
  },

  /**
   * 刷新页面
   */
  onRefresh() {
    this.loadNewsDetail(this.data.newsId)
  },

  /**
   * 返回上一页
   */
  onGoBack() {
    wx.navigateBack()
  },

  /**
   * 跳转到投票页面
   */
  goToVotePage() {
    wx.navigateTo({
      url: `/pages/vote/vote?id=${this.data.newsId}`
    })
  },

  /**
   * 查看发布者信息
   */
  onViewPublisher() {
    const publisherOpenid = this.data.newsDetail.publisherOpenid
    wx.navigateTo({
      url: `/pages/profile/profile?openid=${publisherOpenid}`
    })
  }
})
