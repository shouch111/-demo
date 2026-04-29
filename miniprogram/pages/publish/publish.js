// pages/publish/publish.js
const app = getApp()
const { post, upload } = require('../../utils/api.js')
const { showToast, showLoading, hideLoading, showConfirm, formatDistance, formatDuration } = require('../../utils/util.js')

Page({
  /**
   * 页面的初始数据
   */
  data: {
    // 用户信息
    userInfo: null,
    isLoggedIn: false,
    creditScore: 100,

    // 位置信息
    userLocation: null,
    locationName: '',
    locationAuthorized: false,

    // 表单数据
    title: '',
    content: '',
    selectedLevel: 'small', // small, medium, large
    images: [],
    evidence: [],
    contactInfo: '',

    // 影响力等级配置
    levelConfig: {
      small: {
        name: '小',
        displayName: '小事件',
        voteTime: 15,
        voteTimeUnit: '分钟',
        approveRate: 50,
        approveRateUnit: '%',
        mortgage: 1,
        mortgageUnit: '倍',
        description: '适用于邻里小事、社区通知等',
        color: '#4A90E2',
        icon: '/images/level-small.png',
        radius: 500,
        examples: ['社区活动通知', '邻里小事', '便民信息']
      },
      medium: {
        name: '中',
        displayName: '中事件',
        voteTime: 45,
        voteTimeUnit: '分钟',
        approveRate: 60,
        approveRateUnit: '%',
        mortgage: 3,
        mortgageUnit: '倍',
        description: '适用于社区重要事件、公共事务等',
        color: '#FA8C16',
        icon: '/images/level-medium.png',
        radius: 800,
        examples: ['社区公共事务', '重要事件', '安全提醒']
      },
      large: {
        name: '大',
        displayName: '大事件',
        voteTime: 120,
        voteTimeUnit: '小时',
        approveRate: 75,
        approveRateUnit: '%',
        mortgage: 5,
        mortgageUnit: '倍',
        description: '适用于重大事件、紧急情况等',
        color: '#F5222D',
        icon: '/images/level-large.png',
        radius: 1000,
        examples: ['重大事件', '紧急情况', '公共安全']
      }
    },

    // 表单验证
    titleError: '',
    contentError: '',
    imageError: '',
    locationError: '',

    // 上传状态
    isUploading: false,
    uploadProgress: 0,

    // 发布状态
    isPublishing: false,

    // 系统建议
    systemSuggestion: null,
    showSuggestion: false,

    // 权限检查
    canPublish: true,
    publishLimit: null,

    // 字数限制
    titleMaxLength: 50,
    contentMaxLength: 500,

    // 图片限制
    imageMaxCount: 9,
    imageMaxSize: 5 * 1024 * 1024, // 5MB

    // 冷启动状态
    isManagedArea: false,
    managedInfo: null
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    console.log('发布页面加载', options)

    // 检查登录状态
    this.checkLoginStatus()

    // 获取用户位置
    this.getUserLocation()

    // 检查发布权限
    this.checkPublishPermission()

    // 检查冷启动状态
    this.checkManagedStatus()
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
   * 检查登录状态
   */
  checkLoginStatus() {
    const isLoggedIn = app.globalData.isLoggedIn
    const userInfo = app.globalData.userInfo
    const creditScore = app.globalData.creditScore

    this.setData({
      isLoggedIn: isLoggedIn,
      userInfo: userInfo,
      creditScore: creditScore
    })

    if (!isLoggedIn) {
      wx.showModal({
        title: '提示',
        content: '请先登录后再发布内容',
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
      creditScore: app.globalData.creditScore || 100
    })
  },

  /**
   * 获取用户位置
   */
  getUserLocation() {
    app.getUserLocation().then(location => {
      console.log('获取位置成功:', location)

      this.setData({
        userLocation: location,
        locationAuthorized: true
      })

      // 获取位置名称
      this.getLocationName(location)

    }).catch(error => {
      console.error('获取位置失败:', error)

      this.setData({
        locationAuthorized: false,
        locationError: '需要定位权限才能发布内容'
      })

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
    })
  },

  /**
   * 刷新位置信息
   */
  refreshLocation() {
    if (app.globalData.location) {
      this.setData({
        userLocation: app.globalData.location,
        locationAuthorized: app.globalData.locationAuthorized
      })
    }
  },

  /**
   * 授权定位
   */
  authorizeLocation() {
    app.authorizeLocation().then(location => {
      this.setData({
        userLocation: location,
        locationAuthorized: true,
        locationError: ''
      })

      this.getLocationName(location)

    }).catch(error => {
      console.error('授权失败:', error)
      this.setData({
        locationError: '需要定位权限才能发布内容'
      })
    })
  },

  /**
   * 获取位置名称
   */
  getLocationName(location) {
    wx.request({
      url: 'https://apis.map.qq.com/ws/geocoder/v1/',
      data: {
        location: `${location.latitude},${location.longitude}`,
        key: 'YOUR_TENCENT_MAP_KEY',
        get_poi: 1
      },
      success: (res) => {
        if (res.data.status === 0) {
          const address = res.data.result
          const locationName = address.formatted_addresses?.recommend || address.address
          const poi = address.pois?.[0]?.title || ''

          this.setData({
            locationName: locationName,
            poiName: poi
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
   * 检查发布权限
   */
  checkPublishPermission() {
    const creditScore = this.data.creditScore

    // 检查信用分是否足够
    if (creditScore < 0) {
      this.setData({
        canPublish: false,
        publishLimit: '信用分不足，暂时无法发布内容'
      })
      return
    }

    // 检查是否有发布限制（违规后）
    post('/user/publish-limit', {}, { showLoading: false })
      .then(res => {
        if (res.data limited) {
          this.setData({
            canPublish: false,
            publishLimit: res.data.message
          })
        } else {
          this.setData({
            canPublish: true,
            publishLimit: null
          })
        }
      })
      .catch(error => {
        console.error('检查发布权限失败:', error)
      })
  },

  /**
   * 检查冷启动状态
   */
  checkManagedStatus() {
    if (!this.data.userLocation) {
      return
    }

    post('/location/managed-status', {
      latitude: this.data.userLocation.latitude,
      longitude: this.data.userLocation.longitude
    }, { showLoading: false })
      .then(res => {
        this.setData({
          isManagedArea: res.data.isManaged,
          managedInfo: res.data.info
        })
      })
      .catch(error => {
        console.error('检查冷启动状态失败:', error)
      })
  },

  /**
   * 选择影响力等级
   */
  onLevelSelect(e) {
    const level = e.currentTarget.dataset.level
    const levelConfig = this.data.levelConfig[level]

    this.setData({
      selectedLevel: level
    })

    // 显示系统建议
    this.generateSystemSuggestion(level)
  },

  /**
   * 生成系统建议
   */
  generateSystemSuggestion(level) {
    const levelConfig = this.data.levelConfig[level]

    const suggestion = {
      level: level,
      voteTime: levelConfig.voteTime,
      approveRate: levelConfig.approveRate,
      mortgage: levelConfig.mortgage,
      mortgageScore: this.data.creditScore * levelConfig.mortgage,
      radius: levelConfig.radius,
      estimatedVoters: Math.floor(Math.random() * 50 + 20), // 模拟数据
      riskWarning: level === 'large' ? '大事件需要更高的认同比例，发布失败将扣除更多信用分' : null
    }

    this.setData({
      systemSuggestion: suggestion,
      showSuggestion: true
    })
  },

  /**
   * 输入标题
   */
  onTitleInput(e) {
    const title = e.detail.value

    this.setData({
      title: title
    })

    // 实时验证
    this.validateTitle(title)
  },

  /**
   * 输入内容
   */
  onContentInput(e) {
    const content = e.detail.value

    this.setData({
      content: content
    })

    // 实时验证
    this.validateContent(content)
  },

  /**
   * 输入联系方式
   */
  onContactInput(e) {
    this.setData({
      contactInfo: e.detail.value
    })
  },

  /**
   * 验证标题
   */
  validateTitle(title) {
    if (!title || title.trim().length === 0) {
      this.setData({
        titleError: '请输入标题'
      })
      return false
    }

    if (title.length < 5) {
      this.setData({
        titleError: '标题至少需要5个字'
      })
      return false
    }

    if (title.length > this.data.titleMaxLength) {
      this.setData({
        titleError: `标题不能超过${this.data.titleMaxLength}个字`
      })
      return false
    }

    this.setData({
      titleError: ''
    })
    return true
  },

  /**
   * 验证内容
   */
  validateContent(content) {
    if (!content || content.trim().length === 0) {
      this.setData({
        contentError: '请输入内容描述'
      })
      return false
    }

    if (content.length < 20) {
      this.setData({
        contentError: '内容至少需要20个字'
      })
      return false
    }

    if (content.length > this.data.contentMaxLength) {
      this.setData({
        contentError: `内容不能超过${this.data.contentMaxLength}个字`
      })
      return false
    }

    this.setData({
      contentError: ''
    })
    return true
  },

  /**
   * 选择图片
   */
  onChooseImage() {
    const remainingCount = this.data.imageMaxCount - this.data.images.length

    if (remainingCount <= 0) {
      showToast(`最多只能上传${this.data.imageMaxCount}张图片`)
      return
    }

    wx.chooseMedia({
      count: remainingCount,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      sizeType: ['compressed'],
      success: (res) => {
        const tempFiles = res.tempFiles

        // 检查图片大小
        const validFiles = tempFiles.filter(file => {
          if (file.size > this.data.imageMaxSize) {
            showToast('图片大小不能超过5MB')
            return false
          }
          return true
        })

        if (validFiles.length > 0) {
          this.setData({
            images: [...this.data.images, ...validFiles]
          })

          this.validateImages()
        }
      },
      fail: (error) => {
        console.error('选择图片失败:', error)
      }
    })
  },

  /**
   * 删除图片
   */
  onDeleteImage(e) {
    const index = e.currentTarget.dataset.index
    const images = this.data.images

    images.splice(index, 1)

    this.setData({
      images: images
    })

    this.validateImages()
  },

  /**
   * 预览图片
   */
  onPreviewImage(e) {
    const index = e.currentTarget.dataset.index
    const urls = this.data.images.map(img => img.tempFilePath || img.path)

    wx.previewImage({
      current: urls[index],
      urls: urls
    })
  },

  /**
   * 验证图片
   */
  validateImages() {
    if (this.data.images.length === 0) {
      this.setData({
        imageError: '建议上传至少1张图片作为证据'
      })
      return false
    }

    this.setData({
      imageError: ''
    })
    return true
  },

  /**
   * 添加证据链接
   */
  onAddEvidence() {
    wx.showModal({
      title: '添加证据',
      content: '请输入证据链接或描述',
      editable: true,
      placeholderText: '例如：相关新闻报道链接',
      success: (res) => {
        if (res.confirm && res.content) {
          this.setData({
            evidence: [...this.data.evidence, res.content]
          })
        }
      }
    })
  },

  /**
   * 删除证据
   */
  onDeleteEvidence(e) {
    const index = e.currentTarget.dataset.index
    const evidence = this.data.evidence

    evidence.splice(index, 1)

    this.setData({
      evidence: evidence
    })
  },

  /**
   * 上传图片到服务器
   */
  uploadImages() {
    return new Promise((resolve, reject) => {
      if (this.data.images.length === 0) {
        resolve([])
        return
      }

      this.setData({
        isUploading: true,
        uploadProgress: 0
      })

      const uploadedUrls = []
      const totalImages = this.data.images.length
      let uploadedCount = 0

      // 逐个上传图片
      const uploadPromises = this.data.images.map((image, index) => {
        const filePath = image.tempFilePath || image.path

        return upload('/upload/image', filePath, 'image', {
          type: 'news'
        }, { showLoading: false })
          .then(res => {
            uploadedCount++
            const progress = Math.floor((uploadedCount / totalImages) * 100)

            this.setData({
              uploadProgress: progress
            })

            uploadedUrls.push(res.data.url)
          })
          .catch(error => {
            console.error(`上传第${index + 1}张图片失败:`, error)
            throw error
          })
      })

      Promise.all(uploadPromises)
        .then(() => {
          this.setData({
            isUploading: false,
            uploadProgress: 100
          })

          resolve(uploadedUrls)
        })
        .catch(error => {
          this.setData({
            isUploading: false,
            uploadProgress: 0
          })

          reject(error)
        })
    })
  },

  /**
   * 提交发布
   */
  onSubmitPublish() {
    // 验证所有字段
    const validations = [
      this.validateTitle(this.data.title),
      this.validateContent(this.data.content),
      this.validateImages(),
      this.checkLocationValid()
    ]

    if (!validations.every(v => v)) {
      showToast('请完善所有必填项')
      return
    }

    // 检查登录状态
    if (!this.data.isLoggedIn) {
      showToast('请先登录')
      return
    }

    // 检查定位
    if (!this.data.userLocation) {
      showToast('需要定位权限')
      return
    }

    // 检查发布权限
    if (!this.data.canPublish) {
      showToast(this.data.publishLimit || '暂时无法发布')
      return
    }

    // 显示确认对话框
    const levelConfig = this.data.levelConfig[this.data.selectedLevel]
    const mortgageScore = this.data.creditScore * levelConfig.mortgage

    showConfirm(
      '确认发布',
      `发布后将进入投票池，需要${levelConfig.approveRate}%的用户认同才能通过。如果投票失败，将扣除${mortgageScore}信用分。`,
      '确认发布',
      '取消'
    ).then(confirm => {
      if (confirm) {
        this.doPublish()
      }
    })
  },

  /**
   * 执行发布
   */
  async doPublish() {
    if (this.data.isPublishing) {
      return
    }

    this.setData({
      isPublishing: true
    })

    showLoading('发布中...')

    try {
      // 1. 上传图片
      const imageUrls = await this.uploadImages()

      // 2. 提交发布数据
      const publishData = {
        title: this.data.title,
        content: this.data.content,
        level: this.data.selectedLevel,
        images: imageUrls,
        evidence: this.data.evidence,
        contactInfo: this.data.contactInfo,
        location: {
          latitude: this.data.userLocation.latitude,
          longitude: this.data.userLocation.longitude,
          name: this.data.locationName,
          poi: this.data.poiName
        }
      }

      const res = await post('/news/publish', publishData, { showLoading: false })

      console.log('发布成功:', res)

      hideLoading()

      // 显示成功提示
      wx.showModal({
        title: '发布成功',
        content: `您的内容已提交，将在${levelConfig.voteTime}分钟内完成投票验证。投票期间请保持定位。`,
        confirmText: '查看详情',
        cancelText: '继续发布',
        success: (modalRes) => {
          if (modalRes.confirm) {
            // 跳转到详情页
            wx.navigateTo({
              url: `/pages/detail/detail?id=${res.data.newsId}`
            })
          } else {
            // 重置表单
            this.resetForm()
          }
        }
      })

    } catch (error) {
      console.error('发布失败:', error)
      hideLoading()

      wx.showModal({
        title: '发布失败',
        content: error.message || '发布失败，请重试',
        confirmText: '重试',
        success: (res) => {
          if (res.confirm) {
            this.doPublish()
          }
        }
      })
    } finally {
      this.setData({
        isPublishing: false
      })
    }
  },

  /**
   * 检查定位是否有效
   */
  checkLocationValid() {
    if (!this.data.userLocation) {
      this.setData({
        locationError: '需要定位权限'
      })
      return false
    }

    if (!this.data.locationAuthorized) {
      this.setData({
        locationError: '定位权限未授权'
      })
      return false
    }

    this.setData({
      locationError: ''
    })
    return true
  },

  /**
   * 重置表单
   */
  resetForm() {
    this.setData({
      title: '',
      content: '',
      selectedLevel: 'small',
      images: [],
      evidence: [],
      contactInfo: '',
      titleError: '',
      contentError: '',
      imageError: '',
      locationError: '',
      systemSuggestion: null,
      showSuggestion: false,
      uploadProgress: 0
    })
  },

  /**
   * 查看发布规范
   */
  onViewRules() {
    wx.navigateTo({
      url: '/pages/webview/webview?url=https://www.zhichi-tianya.com/publish-rules'
    })
  },

  /**
   * 查看信用分规则
   */
  onViewCreditRules() {
    wx.navigateTo({
      url: '/pages/webview/webview?url=https://www.zhichi-tianya.com/credit-rules'
    })
  },

  /**
   * 分享功能
   */
  onShareAppMessage() {
    return {
      title: '咫尺天涯 - 发布本地真实新闻',
      path: '/pages/index/index',
      imageUrl: '/images/share.png'
    }
  }
})
