// pages/admin/admin.js - 管理员后台页面
const app = getApp()
const { get, post } = require('../../utils/api.js')
const { showToast, showLoading, hideLoading, showConfirm, formatTime } = require('../../utils/util.js')

Page({
  /**
   * 页面的初始数据
   */
  data: {
    // 用户信息
    userInfo: null,
    isLoggedIn: false,
    isAdmin: false,
    adminLevel: 0, // 1: 初级管理员, 2: 高级管理员, 3: 超级管理员

    // 页面加载状态
    loading: true,
    error: null,

    // 当前标签页
    currentTab: 'pending', // pending, audit, stats, config, anti_cheat

    // 待审核内容列表
    pendingList: [],
    pendingPage: 1,
    pendingPageSize: 20,
    pendingTotal: 0,
    pendingHasMore: true,
    pendingLoading: false,

    // 审核历史列表
    auditHistory: [],
    auditPage: 1,
    auditPageSize: 20,
    auditHasMore: true,
    auditLoading: false,

    // 区域列表（用于自治管理）
    regionList: [],
    regionLoading: false,

    // 数据统计
    stats: {
      totalNews: 0,
      pendingNews: 0,
      passedNews: 0,
      rejectedNews: 0,
      totalVotes: 0,
      totalCourts: 0,
      activeUsers: 0,
      todayNews: 0,
      todayVotes: 0,
      avgApproveRate: 0,
      avgVoteTime: 0
    },

    // 区域统计
    regionStats: [],

    // 反作弊数据
    antiCheatData: {
      suspiciousVotes: [],
      suspiciousUsers: [],
      abnormalLocations: [],
      sameWifiVotes: [],
      flaggedContent: []
    },

    // 系统配置
    systemConfig: {
      smallEventVoteTime: 15,
      mediumEventVoteTime: 45,
      largeEventVoteTime: 120,
      smallEventApproveRate: 50,
      mediumEventApproveRate: 60,
      largeEventApproveRate: 75,
      jurySize: 11,
      maxEvidenceRounds: 3,
      evidenceRoundTime: 24,
      evidenceDeadline: 72,
      autoGovernanceThreshold: 50,
      autoGovernanceDays: 7,
      coldStartupLimit: 100
    },

    // 配置编辑状态
    editingConfig: false,
    tempConfig: {},

    // 搜索关键词
    searchKeyword: '',

    // 筛选条件
    pendingFilter: {
      level: 'all',
      status: 'all',
      sortBy: 'time'
    },

    // 时间范围
    statsTimeRange: 'today', // today, week, month, all

    // 刷新定时器
    refreshTimer: null
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    console.log('管理员页面加载', options)

    // 检查管理员权限
    this.checkAdminPermission()
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {
    // 刷新用户信息
    this.refreshUserInfo()

    // 如果是管理员，加载数据
    if (this.data.isAdmin) {
      this.loadData()
    }
  },

  /**
   * 生命周期函数--监听页面隐藏
   */
  onHide() {
    // 停止刷新定时器
    this.stopRefreshTimer()
  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload() {
    // 停止刷新定时器
    this.stopRefreshTimer()
  },

  /**
   * 页面下拉刷新
   */
  onPullDownRefresh() {
    console.log('下拉刷新')
    this.loadData().then(() => {
      wx.stopPullDownRefresh()
    })
  },

  /**
   * 检查管理员权限
   */
  checkAdminPermission() {
    const openid = app.globalData.openid

    if (!openid) {
      wx.showModal({
        title: '无权限',
        content: '您不是管理员，无法访问此页面',
        confirmText: '返回',
        showCancel: false,
        success: () => {
          wx.navigateBack()
        }
      })
      return
    }

    showLoading('验证权限...')

    get('/admin/check', { openid: openid }, { showLoading: false })
      .then(res => {
        hideLoading()

        if (res.data.isAdmin) {
          this.setData({
            isAdmin: true,
            adminLevel: res.data.level || 1,
            userInfo: app.globalData.userInfo,
            isLoggedIn: app.globalData.isLoggedIn
          })

          // 加载数据
          this.loadData()

          // 启动自动刷新
          this.startRefreshTimer()

        } else {
          wx.showModal({
            title: '无权限',
            content: '您不是管理员，无法访问此页面',
            confirmText: '返回',
            showCancel: false,
            success: () => {
              wx.navigateBack()
            }
          })
        }
      })
      .catch(error => {
        hideLoading()
        console.error('检查管理员权限失败:', error)

        wx.showModal({
          title: '验证失败',
          content: '无法验证管理员权限，请重试',
          confirmText: '重试',
          cancelText: '返回',
          success: (res) => {
            if (res.confirm) {
              this.checkAdminPermission()
            } else {
              wx.navigateBack()
            }
          }
        })
      })
  },

  /**
   * 刷新用户信息
   */
  refreshUserInfo() {
    this.setData({
      isLoggedIn: app.globalData.isLoggedIn,
      userInfo: app.globalData.userInfo
    })
  },

  /**
   * 加载所有数据
   */
  loadData() {
    return new Promise((resolve, reject) => {
      this.setData({
        loading: true,
        error: null
      })

      // 根据当前标签页加载对应数据
      const currentTab = this.data.currentTab

      if (currentTab === 'pending') {
        this.loadPendingList()
      } else if (currentTab === 'audit') {
        this.loadAuditHistory()
      } else if (currentTab === 'stats') {
        this.loadStats()
      } else if (currentTab === 'config') {
        this.loadSystemConfig()
      } else if (currentTab === 'anti_cheat') {
        this.loadAntiCheatData()
      }

      // 加载区域列表（所有标签都需要）
      this.loadRegionList()

      this.setData({
        loading: false
      })

      resolve()
    })
  },

  /**
   * 加载待审核内容列表
   */
  loadPendingList() {
    if (this.data.pendingLoading) {
      return
    }

    this.setData({
      pendingLoading: true
    })

    get('/admin/pending', {
      page: this.data.pendingPage,
      pageSize: this.data.pendingPageSize,
      level: this.data.pendingFilter.level,
      status: this.data.pendingFilter.status,
      sortBy: this.data.pendingFilter.sortBy,
      keyword: this.data.searchKeyword
    }, { showLoading: false })
      .then(res => {
        console.log('加载待审核列表成功:', res)

        const pendingList = res.data.list || []

        // 格式化时间
        pendingList.forEach(item => {
          item.formattedTime = formatTime(item.publishTime)
          item.formattedUpdateTime = formatTime(item.updateTime)
        })

        this.setData({
          pendingList: this.data.pendingPage === 1 ? pendingList : [...this.data.pendingList, ...pendingList],
          pendingTotal: res.data.total || 0,
          pendingHasMore: pendingList.length >= this.data.pendingPageSize,
          pendingLoading: false,
          pendingPage: this.data.pendingPage + 1
        })
      })
      .catch(error => {
        console.error('加载待审核列表失败:', error)
        this.setData({
          pendingLoading: false
        })
        showToast('加载失败')
      })
  },

  /**
   * 加载审核历史
   */
  loadAuditHistory() {
    if (this.data.auditLoading) {
      return
    }

    this.setData({
      auditLoading: true
    })

    get('/admin/audit-history', {
      page: this.data.auditPage,
      pageSize: this.data.auditPageSize
    }, { showLoading: false })
      .then(res => {
        console.log('加载审核历史成功:', res)

        const auditHistory = res.data.list || []

        // 格式化时间
        auditHistory.forEach(item => {
          item.formattedTime = formatTime(item.auditTime)
        })

        this.setData({
          auditHistory: this.data.auditPage === 1 ? auditHistory : [...this.data.auditHistory, ...auditHistory],
          auditHasMore: auditHistory.length >= this.data.auditPageSize,
          auditLoading: false,
          auditPage: this.data.auditPage + 1
        })
      })
      .catch(error => {
        console.error('加载审核历史失败:', error)
        this.setData({
          auditLoading: false
        })
        showToast('加载失败')
      })
  },

  /**
   * 加载区域列表
   */
  loadRegionList() {
    this.setData({
      regionLoading: true
    })

    get('/admin/regions', {}, { showLoading: false })
      .then(res => {
        console.log('加载区域列表成功:', res)

        const regionList = res.data.list || []

        // 格式化数据
        regionList.forEach(region => {
          region.formattedTime = formatTime(region.lastActiveTime)
        })

        this.setData({
          regionList: regionList,
          regionLoading: false
        })
      })
      .catch(error => {
        console.error('加载区域列表失败:', error)
        this.setData({
          regionLoading: false
        })
      })
  },

  /**
   * 加载统计数据
   */
  loadStats() {
    showLoading('加载统计...')

    get('/admin/stats', {
      timeRange: this.data.statsTimeRange
    }, { showLoading: false })
      .then(res => {
        console.log('加载统计数据成功:', res)
        hideLoading()

        this.setData({
          stats: res.data.stats,
          regionStats: res.data.regionStats || []
        })
      })
      .catch(error => {
        console.error('加载统计数据失败:', error)
        hideLoading()
        showToast('加载失败')
      })
  },

  /**
   * 加载系统配置
   */
  loadSystemConfig() {
    get('/admin/config', {}, { showLoading: false })
      .then(res => {
        console.log('加载系统配置成功:', res)

        this.setData({
          systemConfig: res.data.config
        })
      })
      .catch(error => {
        console.error('加载系统配置失败:', error)
        showToast('加载失败')
      })
  },

  /**
   * 加载反作弊数据
   */
  loadAntiCheatData() {
    showLoading('加载反作弊数据...')

    get('/admin/anti-cheat', {}, { showLoading: false })
      .then(res => {
        console.log('加载反作弊数据成功:', res)
        hideLoading()

        const antiCheatData = res.data

        // 格式化时间
        if (antiCheatData.suspiciousVotes) {
          antiCheatData.suspiciousVotes.forEach(item => {
            item.formattedTime = formatTime(item.voteTime)
          })
        }

        if (antiCheatData.suspiciousUsers) {
          antiCheatData.suspiciousUsers.forEach(item => {
            item.formattedTime = formatTime(item.flagTime)
          })
        }

        this.setData({
          antiCheatData: antiCheatData
        })
      })
      .catch(error => {
        console.error('加载反作弊数据失败:', error)
        hideLoading()
        showToast('加载失败')
      })
  },

  /**
   * 切换标签页
   */
  onTabChange(e) {
    const tab = e.currentTarget.dataset.tab

    this.setData({
      currentTab: tab
    })

    // 加载对应数据
    if (tab === 'pending') {
      this.setData({ pendingPage: 1 })
      this.loadPendingList()
    } else if (tab === 'audit') {
      this.setData({ auditPage: 1 })
      this.loadAuditHistory()
    } else if (tab === 'stats') {
      this.loadStats()
    } else if (tab === 'config') {
      this.loadSystemConfig()
    } else if (tab === 'anti_cheat') {
      this.loadAntiCheatData()
    }
  },

  /**
   * 搜索待审核内容
   */
  onSearchInput(e) {
    this.setData({
      searchKeyword: e.detail.value
    })
  },

  /**
   * 执行搜索
   */
  onSearch() {
    this.setData({
      pendingPage: 1
    })
    this.loadPendingList()
  },

  /**
   * 清空搜索
   */
  onClearSearch() {
    this.setData({
      searchKeyword: '',
      pendingPage: 1
    })
    this.loadPendingList()
  },

  /**
   * 筛选等级
   */
  onFilterLevel(e) {
    const level = e.currentTarget.dataset.level
    this.setData({
      pendingFilter: {
        ...this.data.pendingFilter,
        level: level
      },
      pendingPage: 1
    })
    this.loadPendingList()
  },

  /**
   * 筛选状态
   */
  onFilterStatus(e) {
    const status = e.currentTarget.dataset.status
    this.setData({
      pendingFilter: {
        ...this.data.pendingFilter,
        status: status
      },
      pendingPage: 1
    })
    this.loadPendingList()
  },

  /**
   * 排序方式
   */
  onSortChange(e) {
    const sortBy = e.currentTarget.dataset.sort
    this.setData({
      pendingFilter: {
        ...this.data.pendingFilter,
        sortBy: sortBy
      },
      pendingPage: 1
    })
    this.loadPendingList()
  },

  /**
   * 查看内容详情
   */
  onViewNews(e) {
    const newsId = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/detail/detail?id=${newsId}`
    })
  },

  /**
   * 审核内容 - 通过
   */
  onAuditApprove(e) {
    const newsId = e.currentTarget.dataset.id

    showConfirm(
      '审核通过',
      '确认通过此内容？内容将进入投票池。注意：管理员只能审核要素完整性，不能判定内容真假。',
      '确认通过',
      '取消'
    ).then(confirm => {
      if (confirm) {
        this.doAudit(newsId, 'approve', '')
      }
    })
  },

  /**
   * 审核内容 - 驳回
   */
  onAuditReject(e) {
    const newsId = e.currentTarget.dataset.id

    wx.showModal({
      title: '驳回内容',
      content: '请输入驳回理由',
      editable: true,
      placeholderText: '例如：要素不齐全、证据不足等',
      success: (res) => {
        if (res.confirm && res.content) {
          this.doAudit(newsId, 'reject', res.content)
        }
      }
    })
  },

  /**
   * 执行审核操作
   */
  doAudit(newsId, action, reason) {
    showLoading('处理中...')

    post('/admin/audit', {
      newsId: newsId,
      action: action,
      reason: reason
    }, { showLoading: false })
      .then(res => {
        console.log('审核成功:', res)
        hideLoading()

        showToast(action === 'approve' ? '已通过' : '已驳回')

        // 刷新列表
        this.setData({
          pendingPage: 1
        })
        this.loadPendingList()
      })
      .catch(error => {
        console.error('审核失败:', error)
        hideLoading()

        wx.showModal({
          title: '操作失败',
          content: error.message || '审核失败，请重试',
          confirmText: '重试',
          success: (res) => {
            if (res.confirm) {
              this.doAudit(newsId, action, reason)
            }
          }
        })
      })
  },

  /**
   * 作废内容
   */
  onInvalidateNews(e) {
    const newsId = e.currentTarget.dataset.id

    wx.showModal({
      title: '作废内容',
      content: '请输入作废理由',
      editable: true,
      placeholderText: '例如：内容严重违规',
      success: (res) => {
        if (res.confirm && res.content) {
          this.doInvalidate(newsId, res.content)
        }
      }
    })
  },

  /**
   * 执行作废操作
   */
  doInvalidate(newsId, reason) {
    showLoading('处理中...')

    post('/admin/invalidate', {
      newsId: newsId,
      reason: reason
    }, { showLoading: false })
      .then(res => {
        console.log('作废成功:', res)
        hideLoading()

        showToast('已作废')

        // 刷新列表
        this.setData({
          pendingPage: 1
        })
        this.loadPendingList()
      })
      .catch(error => {
        console.error('作废失败:', error)
        hideLoading()
        showToast('操作失败')
      })
  },

  /**
   * 特批内容（冷启动阶段）
   */
  onSpecialApprove(e) {
    const newsId = e.currentTarget.dataset.id

    showConfirm(
      '特批内容',
      '确认特批此内容？特批后内容将直接通过，无需投票验证。仅限冷启动阶段使用。',
      '确认特批',
      '取消'
    ).then(confirm => {
      if (confirm) {
        this.doSpecialApprove(newsId)
      }
    })
  },

  /**
   * 执行特批操作
   */
  doSpecialApprove(newsId) {
    showLoading('处理中...')

    post('/admin/special-approve', {
      newsId: newsId
    }, { showLoading: false })
      .then(res => {
        console.log('特批成功:', res)
        hideLoading()

        showToast('特批成功')

        // 刷新列表
        this.setData({
          pendingPage: 1
        })
        this.loadPendingList()
      })
      .catch(error => {
        console.error('特批失败:', error)
        hideLoading()
        showToast('操作失败')
      })
  },

  /**
   * 开启/关闭区域自治
   */
  onToggleAutoGovernance(e) {
    const gridId = e.currentTarget.dataset.id
    const currentStatus = e.currentTarget.dataset.enabled
    const newStatus = !currentStatus

    const actionText = newStatus ? '开启' : '关闭'

    showConfirm(
      `${actionText}区域自治`,
      newStatus
        ? '确认开启区域自治？开启后管理员将不再审核该区域内容，由用户投票决定。'
        : '确认关闭区域自治？关闭后该区域将恢复管理员审核。',
      `确认${actionText}`,
      '取消'
    ).then(confirm => {
      if (confirm) {
        this.doToggleAutoGovernance(gridId, newStatus)
      }
    })
  },

  /**
   * 执行区域自治开关操作
   */
  doToggleAutoGovernance(gridId, enabled) {
    showLoading('处理中...')

    post('/admin/auto-governance', {
      gridId: gridId,
      enabled: enabled
    }, { showLoading: false })
      .then(res => {
        console.log('切换自治成功:', res)
        hideLoading()

        showToast(enabled ? '已开启自治' : '已关闭自治')

        // 刷新区域列表
        this.loadRegionList()
      })
      .catch(error => {
        console.error('切换自治失败:', error)
        hideLoading()
        showToast('操作失败')
      })
  },

  /**
   * 切换统计时间范围
   */
  onTimeRangeChange(e) {
    const timeRange = e.currentTarget.dataset.range

    this.setData({
      statsTimeRange: timeRange
    })

    this.loadStats()
  },

  /**
   * 编辑配置
   */
  onEditConfig() {
    this.setData({
      editingConfig: true,
      tempConfig: { ...this.data.systemConfig }
    })
  },

  /**
   * 配置项修改
   */
  onConfigChange(e) {
    const field = e.currentTarget.dataset.field
    const value = e.detail.value

    this.setData({
      tempConfig: {
        ...this.data.tempConfig,
        [field]: value
      }
    })
  },

  /**
   * 保存配置
   */
  onSaveConfig() {
    showConfirm(
      '保存配置',
      '确认保存系统配置？配置将立即生效。',
      '确认保存',
      '取消'
    ).then(confirm => {
      if (confirm) {
        this.doSaveConfig()
      }
    })
  },

  /**
   * 执行保存配置
   */
  doSaveConfig() {
    showLoading('保存中...')

    post('/admin/config/update', {
      config: this.data.tempConfig
    }, { showLoading: false })
      .then(res => {
        console.log('保存配置成功:', res)
        hideLoading()

        this.setData({
          editingConfig: false,
          systemConfig: this.data.tempConfig
        })

        showToast('配置已保存')
      })
      .catch(error => {
        console.error('保存配置失败:', error)
        hideLoading()
        showToast('保存失败')
      })
  },

  /**
   * 取消编辑配置
   */
  onCancelEditConfig() {
    this.setData({
      editingConfig: false,
      tempConfig: {}
    })
  },

  /**
   * 查看可疑投票详情
   */
  onViewSuspiciousVote(e) {
    const voteId = e.currentTarget.dataset.id

    wx.showModal({
      title: '可疑投票详情',
      content: '查看此投票的详细信息，包括位置、WiFi、时间等。',
      confirmText: '标记处理',
      cancelText: '关闭',
      success: (res) => {
        if (res.confirm) {
          this.flagSuspiciousVote(voteId)
        }
      }
    })
  },

  /**
   * 标记可疑投票
   */
  flagSuspiciousVote(voteId) {
    post('/admin/flag-vote', {
      voteId: voteId
    }, { showLoading: false })
      .then(res => {
        showToast('已标记')
        this.loadAntiCheatData()
      })
      .catch(error => {
        showToast('标记失败')
      })
  },

  /**
   * 查看可疑用户
   */
  onViewSuspiciousUser(e) {
    const openid = e.currentTarget.dataset.openid

    wx.navigateTo({
      url: `/pages/profile/profile?openid=${openid}`
    })
  },

  /**
   * 封禁用户
   */
  onBanUser(e) {
    const openid = e.currentTarget.dataset.openid

    wx.showModal({
      title: '封禁用户',
      content: '请输入封禁理由',
      editable: true,
      placeholderText: '例如：恶意刷票、虚假发布等',
      success: (res) => {
        if (res.confirm && res.content) {
          this.doBanUser(openid, res.content)
        }
      }
    })
  },

  /**
   * 执行封禁用户
   */
  doBanUser(openid, reason) {
    showLoading('处理中...')

    post('/admin/ban-user', {
      openid: openid,
      reason: reason
    }, { showLoading: false })
      .then(res => {
        console.log('封禁成功:', res)
        hideLoading()

        showToast('已封禁')
        this.loadAntiCheatData()
      })
      .catch(error => {
        console.error('封禁失败:', error)
        hideLoading()
        showToast('封禁失败')
      })
  },

  /**
   * 加载更多待审核内容
   */
  onLoadMorePending() {
    if (!this.data.pendingHasMore || this.data.pendingLoading) {
      return
    }

    this.loadPendingList()
  },

  /**
   * 加载更多审核历史
   */
  onLoadMoreAudit() {
    if (!this.data.auditHasMore || this.data.auditLoading) {
      return
    }

    this.loadAuditHistory()
  },

  /**
   * 启动自动刷新定时器
   */
  startRefreshTimer() {
    // 每30秒自动刷新待审核列表
    this.refreshTimer = setInterval(() => {
      if (this.data.currentTab === 'pending') {
        this.setData({
          pendingPage: 1
        })
        this.loadPendingList()
      }
    }, 30000)
  },

  /**
   * 停止自动刷新定时器
   */
  stopRefreshTimer() {
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer)
      this.refreshTimer = null
    }
  },

  /**
   * 手动刷新
   */
  onManualRefresh() {
    this.loadData()
    showToast('已刷新')
  },

  /**
   * 导出数据
   */
  onExportData() {
    wx.showModal({
      title: '导出数据',
      content: '确认导出当前统计数据？数据将以CSV格式导出。',
      confirmText: '确认导出',
      success: (res) => {
        if (res.confirm) {
          showToast('导出功能开发中')
        }
      }
    })
  },

  /**
   * 分享功能
   */
  onShareAppMessage() {
    return {
      title: '咫尺天涯 - 管理员后台',
      path: '/pages/admin/admin',
      imageUrl: '/images/share.png'
    }
  }
})
