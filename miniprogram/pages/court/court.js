// pages/court/court.js - 追惩法庭页面
const app = getApp()
const { get, post } = require('../../utils/api.js')
const { showToast, showLoading, hideLoading, showConfirm, formatTime, formatCountdown } = require('../../utils/util.js')

Page({
  /**
   * 页面的初始数据
   */
  data: {
    // 页面类型：initiate(发起追惩), detail(法庭详情), jury(陪审员投票)
    pageType: 'detail',

    // 法庭ID
    courtId: null,

    // 新闻ID
    newsId: null,

    // 法庭详情
    courtDetail: null,
    loading: true,
    error: null,

    // 新闻详情
    newsDetail: null,

    // 用户信息
    userInfo: null,
    isLoggedIn: false,
    creditScore: 100,
    openid: null,
    isLocalUser: false,

    // 位置信息
    userLocation: null,

    // 发起追惩表单
    initiateForm: {
      reason: '',
      evidence: [],
      evidenceLinks: [],
      mortgageScore: 0,
      agreeToMortgage: false
    },

    // 发起追惩资格
    initiateEligibility: {
      canInitiate: false,
      reason: '',
      requiredScore: 60,
      requiredMortgage: 0
    },

    // 举证阶段
    evidencePhase: {
      currentRound: 1,
      maxRounds: 3,
      initiatorDeadline: null,
      publisherDeadline: null,
      initiatorEvidence: [],
      publisherEvidence: [],
      initiatorSubmitted: false,
      publisherSubmitted: false,
      roundDeadlineText: ''
    },

    // 陪审团信息
    juryInfo: {
      members: [],
      totalMembers: 11,
      votedMembers: 0,
      approveVotes: 0,
      rejectVotes: 0,
      myJuryStatus: null, // null, pending, voted
      myVote: null, // approve, reject
      votingDeadline: null,
      votingDeadlineText: '',
      votingStarted: false,
      votingEnded: false
    },

    // 法庭状态
    courtStatus: {
      status: '', // pending, evidence_phase, jury_voting, settled, dismissed
      statusText: '',
      result: null, // success, failed
      settlementTime: null,
      settlementDetail: null
    },

    // 结算详情
    settlementDetail: {
      publisherPenalty: 0,
      initiatorReward: 0,
      juryRewards: [],
      myReward: 0
    },

    // 举证输入
    evidenceInput: {
      description: '',
      images: [],
      links: []
    },

    // 图片上传
    uploadingImages: false,
    uploadProgress: 0,

    // 影响力等级配置
    levelConfig: {
      small: { mortgage: 1 },
      medium: { mortgage: 3 },
      large: { mortgage: 5 }
    },

    // 时间刷新定时器
    timeTimer: null,

    // 是否为发起者
    isInitiator: false,

    // 是否为发布者
    isPublisher: false,

    // 是否为陪审员
    isJuror: false,

    // 管理员状态
    isAdmin: false
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    console.log('法庭页面加载', options)

    // 判断页面类型
    const action = options.action || 'detail'
    const courtId = options.courtId
    const newsId = options.newsId

    this.setData({
      pageType: action,
      courtId: courtId,
      newsId: newsId
    })

    // 检查登录状态
    this.checkLoginStatus()

    // 根据页面类型加载不同内容
    if (action === 'initiate') {
      // 发起追惩
      this.loadInitiateData(newsId)
    } else if (action === 'jury') {
      // 陪审员投票
      this.loadJuryData(courtId)
    } else {
      // 查看法庭详情
      this.loadCourtDetail(courtId)
    }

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
    this.stopTimeTimer()
  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload() {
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

    if (!isLoggedIn) {
      wx.showModal({
        title: '提示',
        content: '请先登录后再参与追惩法庭',
        confirmText: '去登录',
        success: (res) => {
          if (res.confirm) {
            wx.navigateTo({
              url: '/pages/login/login'
            })
          } else {
            wx.navigateBack()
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
   * 刷新位置信息
   */
  refreshLocation() {
    const location = app.globalData.location
    if (location) {
      this.setData({
        userLocation: location
      })

      // 检查是否为当地用户
      this.checkLocalUser()
    }
  },

  /**
   * 检查是否为当地用户
   */
  checkLocalUser() {
    if (!this.data.userLocation || !this.data.newsDetail) {
      return
    }

    const util = require('../../utils/util.js')
    const distance = util.calculateDistance(
      this.data.userLocation.latitude,
      this.data.userLocation.longitude,
      this.data.newsDetail.location.latitude,
      this.data.newsDetail.location.longitude
    )

    // 当地用户定义：在事发地一定范围内
    const isLocalUser = distance <= 5000 // 5公里内

    this.setData({
      isLocalUser: isLocalUser
    })
  },

  /**
   * 加载发起追惩数据
   */
  loadInitiateData(newsId) {
    showLoading('加载中...')

    // 加载新闻详情
    get('/news/detail', { id: newsId }, { showLoading: false })
      .then(res => {
        console.log('加载新闻详情成功:', res)

        const newsDetail = res.data
        newsDetail.formattedTime = formatTime(newsDetail.publishTime)

        // 计算抵押分数
        const levelConfig = this.data.levelConfig[newsDetail.level]
        const requiredMortgage = this.data.creditScore * levelConfig.mortgage

        this.setData({
          newsDetail: newsDetail,
          loading: false
        })

        // 检查发起资格
        this.checkInitiateEligibility(newsDetail, requiredMortgage)

        // 检查是否为当地用户
        this.checkLocalUser()

        hideLoading()
      })
      .catch(error => {
        console.error('加载新闻详情失败:', error)
        hideLoading()

        this.setData({
          loading: false,
          error: error.message || '加载失败'
        })

        showToast('加载失败')
      })
  },

  /**
   * 检查发起追惩资格
   */
  checkInitiateEligibility(newsDetail, requiredMortgage) {
    // 检查条件
    const eligibilityChecks = []

    // 1. 信用分达标（至少60分）
    if (this.data.creditScore < 60) {
      eligibilityChecks.push({
        passed: false,
        reason: '信用分不足，需要至少60分才能发起追惩'
      })
    } else {
      eligibilityChecks.push({
        passed: true,
        reason: '信用分达标'
      })
    }

    // 2. 是否为当地用户
    if (!this.data.isLocalUser) {
      eligibilityChecks.push({
        passed: false,
        reason: '仅当地用户可发起追惩（事发地5公里内）'
      })
    } else {
      eligibilityChecks.push({
        passed: true,
        reason: '当地用户'
      })
    }

    // 3. 新闻是否已通过
    if (newsDetail.status !== 'passed') {
      eligibilityChecks.push({
        passed: false,
        reason: '只能对已通过的内容发起追惩'
      })
    } else {
      eligibilityChecks.push({
        passed: true,
        reason: '内容已通过'
      })
    }

    // 4. 是否已发起追惩
    if (newsDetail.hasCourt) {
      eligibilityChecks.push({
        passed: false,
        reason: '该内容已有追惩进行中'
      })
    } else {
      eligibilityChecks.push({
        passed: true,
        reason: '可发起追惩'
      })
    }

    // 5. 抵押分数足够
    if (this.data.creditScore < requiredMortgage) {
      eligibilityChecks.push({
        passed: false,
        reason: `信用分不足以抵押（需要${requiredMortgage}分）`
      })
    } else {
      eligibilityChecks.push({
        passed: true,
        reason: `可抵押${requiredMortgage}信用分`
      })
    }

    // 综合判断
    const canInitiate = eligibilityChecks.every(check => check.passed)
    const failedChecks = eligibilityChecks.filter(check => !check.passed)
    const reason = failedChecks.length > 0 ? failedChecks[0].reason : ''

    this.setData({
      initiateEligibility: {
        canInitiate: canInitiate,
        reason: reason,
        requiredScore: 60,
        requiredMortgage: requiredMortgage,
        checks: eligibilityChecks
      },
      initiateForm: {
        ...this.data.initiateForm,
        mortgageScore: requiredMortgage
      }
    })
  },

  /**
   * 加载陪审员数据
   */
  loadJuryData(courtId) {
    showLoading('加载中...')

    get('/court/detail', { courtId: courtId }, { showLoading: false })
      .then(res => {
        console.log('加载法庭详情成功:', res)

        const courtDetail = res.data

        this.setData({
          courtDetail: courtDetail,
          courtId: courtId,
          newsDetail: courtDetail.news,
          loading: false
        })

        // 检查是否为陪审员
        this.checkJuryStatus(courtDetail)

        // 加载陪审团信息
        this.loadJuryInfo(courtId)

        hideLoading()
      })
      .catch(error => {
        console.error('加载法庭详情失败:', error)
        hideLoading()

        this.setData({
          loading: false,
          error: error.message || '加载失败'
        })

        showToast('加载失败')
      })
  },

  /**
   * 加载法庭详情
   */
  loadCourtDetail(courtId) {
    this.setData({
      loading: true,
      error: null
    })

    showLoading('加载中...')

    get('/court/detail', { courtId: courtId }, { showLoading: false })
      .then(res => {
        console.log('加载法庭详情成功:', res)

        const courtDetail = res.data

        // 格式化时间
        courtDetail.formattedCreateTime = formatTime(courtDetail.createTime)
        courtDetail.formattedUpdateTime = formatTime(courtDetail.updateTime)

        // 处理举证阶段
        this.processEvidencePhase(courtDetail)

        // 处理陪审团信息
        this.processJuryInfo(courtDetail)

        // 处理法庭状态
        this.processCourtStatus(courtDetail)

        // 检查用户角色
        this.checkUserRole(courtDetail)

        this.setData({
          courtDetail: courtDetail,
          newsDetail: courtDetail.news,
          loading: false
        })

        hideLoading()
      })
      .catch(error => {
        console.error('加载法庭详情失败:', error)
        hideLoading()

        this.setData({
          loading: false,
          error: error.message || '加载失败'
        })

        showToast('加载失败')
      })
  },

  /**
   * 处理举证阶段
   */
  processEvidencePhase(courtDetail) {
    const evidencePhase = {
      currentRound: courtDetail.currentRound || 1,
      maxRounds: 3,
      initiatorDeadline: courtDetail.initiatorDeadline,
      publisherDeadline: courtDetail.publisherDeadline,
      initiatorEvidence: courtDetail.initiatorEvidence || [],
      publisherEvidence: courtDetail.publisherEvidence || [],
      initiatorSubmitted: courtDetail.initiatorSubmitted || false,
      publisherSubmitted: courtDetail.publisherSubmitted || false,
      roundDeadlineText: ''
    }

    // 计算倒计时
    if (courtDetail.status === 'evidence_phase') {
      const now = Date.now()

      // 判断当前轮次是谁举证
      const isInitiatorRound = evidencePhase.currentRound % 2 === 1

      if (isInitiatorRound) {
        // 发起者举证
        const deadline = new Date(evidencePhase.initiatorDeadline).getTime()
        const remaining = deadline - now

        if (remaining > 0) {
          evidencePhase.roundDeadlineText = `发起者举证剩余：${formatCountdown(remaining)}`
        } else {
          evidencePhase.roundDeadlineText = '发起者举证已超时'
        }
      } else {
        // 发布者举证
        const deadline = new Date(evidencePhase.publisherDeadline).getTime()
        const remaining = deadline - now

        if (remaining > 0) {
          evidencePhase.roundDeadlineText = `发布者举证剩余：${formatCountdown(remaining)}`
        } else {
          evidencePhase.roundDeadlineText = '发布者举证已超时'
        }
      }
    }

    this.setData({
      evidencePhase: evidencePhase
    })
  },

  /**
   * 处理陪审团信息
   */
  processJuryInfo(courtDetail) {
    const juryInfo = {
      members: courtDetail.juryMembers || [],
      totalMembers: 11,
      votedMembers: courtDetail.votedMembers || 0,
      approveVotes: courtDetail.approveVotes || 0,
      rejectVotes: courtDetail.rejectVotes || 0,
      myJuryStatus: null,
      myVote: null,
      votingDeadline: courtDetail.votingDeadline,
      votingDeadlineText: '',
      votingStarted: courtDetail.status === 'jury_voting',
      votingEnded: courtDetail.status === 'settled'
    }

    // 计算投票倒计时
    if (courtDetail.status === 'jury_voting' && juryInfo.votingDeadline) {
      const deadline = new Date(juryInfo.votingDeadline).getTime()
      const now = Date.now()
      const remaining = deadline - now

      if (remaining > 0) {
        juryInfo.votingDeadlineText = `投票剩余：${formatCountdown(remaining)}`
      } else {
        juryInfo.votingDeadlineText = '投票已结束'
      }
    }

    this.setData({
      juryInfo: juryInfo
    })
  },

  /**
   * 处理法庭状态
   */
  processCourtStatus(courtDetail) {
    const statusMap = {
      'pending': '等待受理',
      'evidence_phase': '举证阶段',
      'jury_voting': '陪审团投票',
      'settled': '已结算',
      'dismissed': '已驳回'
    }

    const courtStatus = {
      status: courtDetail.status,
      statusText: statusMap[courtDetail.status] || '未知状态',
      result: courtDetail.result,
      settlementTime: courtDetail.settlementTime,
      settlementDetail: courtDetail.settlementDetail
    }

    // 处理结算详情
    if (courtDetail.status === 'settled' && courtDetail.settlementDetail) {
      const settlementDetail = {
        publisherPenalty: courtDetail.settlementDetail.publisherPenalty || 0,
        initiatorReward: courtDetail.settlementDetail.initiatorReward || 0,
        juryRewards: courtDetail.settlementDetail.juryRewards || [],
        myReward: 0
      }

      // 查找我的奖励
      if (this.data.openid) {
        const myReward = settlementDetail.juryRewards.find(r => r.openid === this.data.openid)
        if (myReward) {
          settlementDetail.myReward = myReward.reward
        }
      }

      this.setData({
        settlementDetail: settlementDetail
      })
    }

    this.setData({
      courtStatus: courtStatus
    })
  },

  /**
   * 检查用户角色
   */
  checkUserRole(courtDetail) {
    const openid = this.data.openid

    const isInitiator = openid === courtDetail.initiatorOpenid
    const isPublisher = openid === courtDetail.news.publisherOpenid
    const isJuror = courtDetail.juryMembers && courtDetail.juryMembers.some(m => m.openid === openid)

    this.setData({
      isInitiator: isInitiator,
      isPublisher: isPublisher,
      isJuror: isJuror
    })
  },

  /**
   * 检查陪审员状态
   */
  checkJuryStatus(courtDetail) {
    const openid = this.data.openid

    if (!courtDetail.juryMembers) {
      this.setData({
        juryInfo: {
          ...this.data.juryInfo,
          myJuryStatus: null,
          myVote: null
        }
      })
      return
    }

    const myMember = courtDetail.juryMembers.find(m => m.openid === openid)

    if (!myMember) {
      this.setData({
        juryInfo: {
          ...this.data.juryInfo,
          myJuryStatus: null,
          myVote: null
        },
        isJuror: false
      })
      return
    }

    this.setData({
      juryInfo: {
        ...this.data.juryInfo,
        myJuryStatus: myMember.status, // pending, voted
        myVote: myMember.vote // approve, reject
      },
      isJuror: true
    })
  },

  /**
   * 加载陪审团信息
   */
  loadJuryInfo(courtId) {
    get('/court/jury', { courtId: courtId }, { showLoading: false })
      .then(res => {
        console.log('加载陪审团信息成功:', res)

        const juryMembers = res.data.members || []

        this.setData({
          juryInfo: {
            ...this.data.juryInfo,
            members: juryMembers,
            votedMembers: juryMembers.filter(m => m.status === 'voted').length,
            approveVotes: juryMembers.filter(m => m.vote === 'approve').length,
            rejectVotes: juryMembers.filter(m => m.vote === 'reject').length
          }
        })
      })
      .catch(error => {
        console.error('加载陪审团信息失败:', error)
      })
  },

  /**
   * 启动时间刷新定时器
   */
  startTimeTimer() {
    this.timeTimer = setInterval(() => {
      if (this.data.courtDetail) {
        if (this.data.courtDetail.status === 'evidence_phase') {
          this.processEvidencePhase(this.data.courtDetail)
        } else if (this.data.courtDetail.status === 'jury_voting') {
          this.processJuryInfo(this.data.courtDetail)
        }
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
   * 发起追惩 - 输入理由
   */
  onReasonInput(e) {
    this.setData({
      initiateForm: {
        ...this.data.initiateForm,
        reason: e.detail.value
      }
    })
  },

  /**
   * 发起追惩 - 同意抵押
   */
  onAgreeMortgage(e) {
    const agreed = e.detail.value.length > 0
    this.setData({
      initiateForm: {
        ...this.data.initiateForm,
        agreeToMortgage: agreed
      }
    })
  },

  /**
   * 发起追惩 - 选择图片
   */
  onChooseEvidenceImage() {
    wx.chooseMedia({
      count: 9,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      sizeType: ['compressed'],
      success: (res) => {
        const tempFiles = res.tempFiles

        this.setData({
          initiateForm: {
            ...this.data.initiateForm,
            evidence: [...this.data.initiateForm.evidence, ...tempFiles]
          }
        })
      }
    })
  },

  /**
   * 发起追惩 - 删除图片
   */
  onDeleteEvidenceImage(e) {
    const index = e.currentTarget.dataset.index
    const evidence = this.data.initiateForm.evidence

    evidence.splice(index, 1)

    this.setData({
      initiateForm: {
        ...this.data.initiateForm,
        evidence: evidence
      }
    })
  },

  /**
   * 发起追惩 - 添加证据链接
   */
  onAddEvidenceLink() {
    wx.showModal({
      title: '添加证据链接',
      content: '请输入证据链接',
      editable: true,
      placeholderText: '例如：相关新闻报道链接',
      success: (res) => {
        if (res.confirm && res.content) {
          this.setData({
            initiateForm: {
              ...this.data.initiateForm,
              evidenceLinks: [...this.data.initiateForm.evidenceLinks, res.content]
            }
          })
        }
      }
    })
  },

  /**
   * 发起追惩 - 删除证据链接
   */
  onDeleteEvidenceLink(e) {
    const index = e.currentTarget.dataset.index
    const evidenceLinks = this.data.initiateForm.evidenceLinks

    evidenceLinks.splice(index, 1)

    this.setData({
      initiateForm: {
        ...this.data.initiateForm,
        evidenceLinks: evidenceLinks
      }
    })
  },

  /**
   * 提交发起追惩
   */
  onSubmitInitiate() {
    // 检查登录状态
    if (!this.data.isLoggedIn) {
      showToast('请先登录')
      return
    }

    // 检查发起资格
    if (!this.data.initiateEligibility.canInitiate) {
      showToast(this.data.initiateEligibility.reason)
      return
    }

    // 检查理由
    const reason = this.data.initiateForm.reason.trim()
    if (!reason || reason.length < 10) {
      showToast('请详细说明追惩理由（至少10字）')
      return
    }

    // 检查证据
    if (this.data.initiateForm.evidence.length === 0 && this.data.initiateForm.evidenceLinks.length === 0) {
      showToast('请提供至少一项证据')
      return
    }

    // 检查抵押同意
    if (!this.data.initiateForm.agreeToMortgage) {
      showToast('请同意抵押信用分')
      return
    }

    // 确认发起
    showConfirm(
      '确认发起追惩',
      `发起追惩将抵押${this.data.initiateForm.mortgageScore}信用分。如果追惩失败，抵押的信用分将赔偿给发布者。`,
      '确认发起',
      '取消'
    ).then(confirm => {
      if (confirm) {
        this.doInitiate()
      }
    })
  },

  /**
   * 执行发起追惩
   */
  async doInitiate() {
    showLoading('提交中...')

    try {
      // 上传图片证据
      const uploadedImages = await this.uploadEvidenceImages()

      // 提交追惩
      const data = {
        newsId: this.data.newsId,
        reason: this.data.initiateForm.reason,
        evidenceImages: uploadedImages,
        evidenceLinks: this.data.initiateForm.evidenceLinks,
        mortgageScore: this.data.initiateForm.mortgageScore
      }

      const res = await post('/court/initiate', data, { showLoading: false })

      console.log('发起追惩成功:', res)
      hideLoading()

      wx.showModal({
        title: '发起成功',
        content: '追惩已受理，进入举证阶段。请在24小时内提交首轮举证。',
        confirmText: '查看详情',
        success: (modalRes) => {
          if (modalRes.confirm) {
            // 跳转到法庭详情
            wx.redirectTo({
              url: `/pages/court/court?courtId=${res.data.courtId}`
            })
          } else {
            wx.navigateBack()
          }
        }
      })

    } catch (error) {
      console.error('发起追惩失败:', error)
      hideLoading()

      wx.showModal({
        title: '发起失败',
        content: error.message || '发起追惩失败，请重试',
        confirmText: '重试',
        success: (res) => {
          if (res.confirm) {
            this.doInitiate()
          }
        }
      })
    }
  },

  /**
   * 上传证据图片
   */
  uploadEvidenceImages() {
    return new Promise((resolve, reject) => {
      if (this.data.initiateForm.evidence.length === 0) {
        resolve([])
        return
      }

      const { upload } = require('../../utils/api.js')
      const uploadedUrls = []

      this.setData({
        uploadingImages: true,
        uploadProgress: 0
      })

      const uploadPromises = this.data.initiateForm.evidence.map((image, index) => {
        const filePath = image.tempFilePath || image.path

        return upload('/upload/image', filePath, 'image', {
          type: 'court_evidence'
        }, { showLoading: false })
          .then(res => {
            uploadedUrls.push(res.data.url)

            const progress = Math.floor((uploadedUrls.length / this.data.initiateForm.evidence.length) * 100)
            this.setData({
              uploadProgress: progress
            })
          })
      })

      Promise.all(uploadPromises)
        .then(() => {
          this.setData({
            uploadingImages: false,
            uploadProgress: 100
          })
          resolve(uploadedUrls)
        })
        .catch(error => {
          this.setData({
            uploadingImages: false,
            uploadProgress: 0
          })
          reject(error)
        })
    })
  },

  /**
   * 举证 - 输入描述
   */
  onEvidenceDescriptionInput(e) {
    this.setData({
      evidenceInput: {
        ...this.data.evidenceInput,
        description: e.detail.value
      }
    })
  },

  /**
   * 举证 - 选择图片
   */
  onChooseRoundImage() {
    wx.chooseMedia({
      count: 9,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      sizeType: ['compressed'],
      success: (res) => {
        const tempFiles = res.tempFiles

        this.setData({
          evidenceInput: {
            ...this.data.evidenceInput,
            images: [...this.data.evidenceInput.images, ...tempFiles]
          }
        })
      }
    })
  },

  /**
   * 举证 - 删除图片
   */
  onDeleteRoundImage(e) {
    const index = e.currentTarget.dataset.index
    const images = this.data.evidenceInput.images

    images.splice(index, 1)

    this.setData({
      evidenceInput: {
        ...this.data.evidenceInput,
        images: images
      }
    })
  },

  /**
   * 举证 - 添加链接
   */
  onAddRoundLink() {
    wx.showModal({
      title: '添加证据链接',
      content: '请输入证据链接',
      editable: true,
      success: (res) => {
        if (res.confirm && res.content) {
          this.setData({
            evidenceInput: {
              ...this.data.evidenceInput,
              links: [...this.data.evidenceInput.links, res.content]
            }
          })
        }
      }
    })
  },

  /**
   * 提交举证
   */
  onSubmitEvidence() {
    // 检查是否为发起者或发布者
    if (!this.data.isInitiator && !this.data.isPublisher) {
      showToast('只有当事方可以提交举证')
      return
    }

    // 检查举证阶段
    if (this.data.courtStatus.status !== 'evidence_phase') {
      showToast('当前不在举证阶段')
      return
    }

    // 检查是否已提交
    if (this.data.isInitiator && this.data.evidencePhase.initiatorSubmitted) {
      showToast('您已提交本轮举证')
      return
    }

    if (this.data.isPublisher && this.data.evidencePhase.publisherSubmitted) {
      showToast('您已提交本轮举证')
      return
    }

    // 检查内容
    const description = this.data.evidenceInput.description.trim()
    if (!description || description.length < 10) {
      showToast('请详细说明举证内容（至少10字）')
      return
    }

    // 检查证据
    if (this.data.evidenceInput.images.length === 0 && this.data.evidenceInput.links.length === 0) {
      showToast('请提供至少一项证据')
      return
    }

    showConfirm(
      '提交举证',
      '确认提交本轮举证？提交后将进入下一轮或陪审团投票阶段。',
      '确认提交',
      '取消'
    ).then(confirm => {
      if (confirm) {
        this.doSubmitEvidence()
      }
    })
  },

  /**
   * 执行提交举证
   */
  async doSubmitEvidence() {
    showLoading('提交中...')

    try {
      // 上传图片
      const uploadedImages = await this.uploadRoundImages()

      // 提交举证
      const data = {
        courtId: this.data.courtId,
        party: this.data.isInitiator ? 'initiator' : 'publisher',
        round: this.data.evidencePhase.currentRound,
        description: this.data.evidenceInput.description,
        images: uploadedImages,
        links: this.data.evidenceInput.links
      }

      const res = await post('/court/evidence', data, { showLoading: false })

      console.log('提交举证成功:', res)
      hideLoading()

      // 清空输入
      this.setData({
        evidenceInput: {
          description: '',
          images: [],
          links: []
        }
      })

      // 刷新法庭详情
      this.loadCourtDetail(this.data.courtId)

      showToast('举证提交成功')

    } catch (error) {
      console.error('提交举证失败:', error)
      hideLoading()

      wx.showModal({
        title: '提交失败',
        content: error.message || '提交举证失败，请重试',
        confirmText: '重试',
        success: (res) => {
          if (res.confirm) {
            this.doSubmitEvidence()
          }
        }
      })
    }
  },

  /**
   * 上传举证图片
   */
  uploadRoundImages() {
    return new Promise((resolve, reject) => {
      if (this.data.evidenceInput.images.length === 0) {
        resolve([])
        return
      }

      const { upload } = require('../../utils/api.js')
      const uploadedUrls = []

      this.setData({
        uploadingImages: true
      })

      const uploadPromises = this.data.evidenceInput.images.map((image) => {
        const filePath = image.tempFilePath || image.path

        return upload('/upload/image', filePath, 'image', {
          type: 'court_evidence'
        }, { showLoading: false })
          .then(res => {
            uploadedUrls.push(res.data.url)
          })
      })

      Promise.all(uploadPromises)
        .then(() => {
          this.setData({
            uploadingImages: false
          })
          resolve(uploadedUrls)
        })
        .catch(error => {
          this.setData({
            uploadingImages: false
          })
          reject(error)
        })
    })
  },

  /**
   * 陪审员投票 - 认同追惩
   */
  onJuryVoteApprove() {
    this.submitJuryVote('approve')
  },

  /**
   * 陪审员投票 - 反对追惩
   */
  onJuryVoteReject() {
    this.submitJuryVote('reject')
  },

  /**
   * 提交陪审员投票
   */
  submitJuryVote(voteType) {
    // 检查是否为陪审员
    if (!this.data.isJuror) {
      showToast('您不是陪审员')
      return
    }

    // 检查陪审员状态
    if (this.data.juryInfo.myJuryStatus === 'voted') {
      showToast('您已投票')
      return
    }

    // 检查投票阶段
    if (this.data.courtStatus.status !== 'jury_voting') {
      showToast('当前不在投票阶段')
      return
    }

    // 确认投票
    showConfirm(
      '确认投票',
      voteType === 'approve' ? '您认同追惩理由，支持判定内容虚假吗？' : '您认为追惩理由不成立，反对判定吗？',
      '确认',
      '取消'
    ).then(confirm => {
      if (confirm) {
        this.doJuryVote(voteType)
      }
    })
  },

  /**
   * 执行陪审员投票
   */
  doJuryVote(voteType) {
    showLoading('投票中...')

    post('/court/jury-vote', {
      courtId: this.data.courtId,
      vote: voteType
    }, { showLoading: false })
      .then(res => {
        console.log('陪审员投票成功:', res)
        hideLoading()

        // 更新陪审员状态
        this.setData({
          juryInfo: {
            ...this.data.juryInfo,
            myJuryStatus: 'voted',
            myVote: voteType
          }
        })

        // 刷新法庭详情
        this.loadCourtDetail(this.data.courtId)

        showToast('投票成功')

        // 提示奖励
        if (res.data.expectedReward > 0) {
          setTimeout(() => {
            wx.showModal({
              title: '投票完成',
              content: `投票已提交。法庭结算后，正确投票将获得${res.data.expectedReward}信用分奖励。`,
              confirmText: '知道了',
              showCancel: false
            })
          }, 1000)
        }
      })
      .catch(error => {
        console.error('陪审员投票失败:', error)
        hideLoading()

        wx.showModal({
          title: '投票失败',
          content: error.message || '投票失败，请重试',
          confirmText: '重试',
          success: (res) => {
            if (res.confirm) {
              this.doJuryVote(voteType)
            }
          }
        })
      })
  },

  /**
   * 查看证据图片
   */
  onPreviewEvidenceImage(e) {
    const index = e.currentTarget.dataset.index
    const urls = e.currentTarget.dataset.urls || []

    if (urls.length === 0) {
      return
    }

    wx.previewImage({
      current: urls[index],
      urls: urls
    })
  },

  /**
   * 查看陪审员详情
   */
  onViewJuror(e) {
    const openid = e.currentTarget.dataset.openid

    wx.navigateTo({
      url: `/pages/profile/profile?openid=${openid}`
    })
  },

  /**
   * 查看新闻详情
   */
  onViewNews() {
    const newsId = this.data.newsDetail.id

    wx.navigateTo({
      url: `/pages/detail/detail?id=${newsId}`
    })
  },

  /**
   * 分享功能
   */
  onShareAppMessage() {
    const courtDetail = this.data.courtDetail
    const newsDetail = this.data.newsDetail

    if (!courtDetail) {
      return {
        title: '咫尺天涯 - 追惩法庭',
        path: '/pages/index/index',
        imageUrl: '/images/share.png'
      }
    }

    return {
      title: `追惩法庭：${newsDetail ? newsDetail.title : '内容真实性争议'}`,
      path: `/pages/court/court?courtId=${courtDetail.id}`,
      imageUrl: '/images/share-court.png'
    }
  },

  /**
   * 刷新页面
   */
  onRefresh() {
    if (this.data.pageType === 'initiate') {
      this.loadInitiateData(this.data.newsId)
    } else {
      this.loadCourtDetail(this.data.courtId)
    }
  },

  /**
   * 返回上一页
   */
  onGoBack() {
    wx.navigateBack()
  }
})
