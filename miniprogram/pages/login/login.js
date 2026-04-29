// pages/login/login.js
const app = getApp()
const { post } = require('../../utils/api.js')
const { showToast, showLoading, hideLoading, navigateBack } = require('../../utils/util.js')

Page({
  /**
   * 页面的初始数据
   */
  data: {
    // 是否正在登录
    isLoggingIn: false,

    // 用户信息
    userInfo: null,
    hasUserInfo: false,

    // 是否可以获取用户信息
    canIUseGetUserProfile: false,

    // 定位授权状态
    locationAuthorized: false,

    // 协议同意状态
    agreedToTerms: false,

    // 步骤状态
    currentStep: 1, // 1: 微信登录, 2: 授权定位, 3: 获取用户信息

    // 系统信息
    systemInfo: null
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    console.log('登录页面加载', options)

    // 检查是否已经登录
    if (app.globalData.isLoggedIn) {
      console.log('用户已登录，跳转回上一页')
      navigateBack()
      return
    }

    // 检查getUserProfile接口是否可用
    if (wx.getUserProfile) {
      this.setData({
        canIUseGetUserProfile: true
      })
    }

    // 获取系统信息
    this.setData({
      systemInfo: app.globalData.systemInfo
    })
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {
    // 检查定位授权状态
    this.checkLocationAuthorization()
  },

  /**
   * 检查定位授权状态
   */
  checkLocationAuthorization() {
    wx.getSetting({
      success: (res) => {
        const locationAuthorized = res.authSetting['scope.userLocation'] === true
        this.setData({
          locationAuthorized: locationAuthorized
        })
        console.log('定位授权状态:', locationAuthorized)
      },
      fail: (error) => {
        console.error('获取授权设置失败:', error)
      }
    })
  },

  /**
   * 微信登录
   */
  wxLogin() {
    if (this.data.isLoggingIn) {
      return
    }

    // 检查是否同意协议
    if (!this.data.agreedToTerms) {
      showToast('请先同意用户协议和隐私政策')
      return
    }

    this.setData({
      isLoggingIn: true
    })

    showLoading('登录中...')

    // 1. 调用wx.login获取code
    wx.login({
      success: (res) => {
        if (res.code) {
          console.log('获取code成功:', res.code)
          // 2. 发送code到后台换取openid和session_key
          this.loginToBackend(res.code)
        } else {
          console.error('登录失败:', res.errMsg)
          showToast('登录失败：' + res.errMsg)
          this.setData({
            isLoggingIn: false
          })
          hideLoading()
        }
      },
      fail: (error) => {
        console.error('wx.login失败:', error)
        showToast('微信登录失败')
        this.setData({
          isLoggingIn: false
        })
        hideLoading()
      }
    })
  },

  /**
   * 发送code到后台登录
   */
  loginToBackend(code) {
    post('/auth/login', { code }, { showLoading: false })
      .then(res => {
        console.log('后台登录成功:', res)

        // 存储用户信息
        const openid = res.data.openid
        const session_key = res.data.session_key
        const token = res.data.token
        const userInfo = res.data.userInfo || {}

        // 保存到本地存储
        wx.setStorageSync('openid', openid)
        wx.setStorageSync('session_key', session_key)
        wx.setStorageSync('token', token)

        // 如果后台返回了用户信息，也保存
        if (userInfo.nickname) {
          wx.setStorageSync('userInfo', userInfo)
          app.globalData.userInfo = userInfo
        }

        // 更新全局数据
        app.globalData.openid = openid
        app.globalData.isLoggedIn = true
        app.globalData.creditScore = userInfo.creditScore || 100

        // 进入下一步：授权定位
        this.setData({
          currentStep: 2,
          isLoggingIn: false
        })

        hideLoading()

        showToast('登录成功')

        // 自动请求定位授权
        setTimeout(() => {
          this.requestLocationAuthorization()
        }, 1000)
      })
      .catch(error => {
        console.error('后台登录失败:', error)
        showToast('登录失败，请重试')
        this.setData({
          isLoggingIn: false
        })
        hideLoading()
      })
  },

  /**
   * 使用getUserProfile获取用户信息
   */
  getUserProfile() {
    if (!this.data.canIUseGetUserProfile) {
      showToast('当前微信版本不支持')
      return
    }

    wx.getUserProfile({
      desc: '用于完善用户资料', // 声明获取用户个人信息后的用途
      success: (res) => {
        console.log('获取用户信息成功:', res.userInfo)

        const userInfo = res.userInfo

        this.setData({
          userInfo: userInfo,
          hasUserInfo: true
        })

        // 更新用户信息到后台
        this.updateUserInfo(userInfo)
      },
      fail: (error) => {
        console.error('获取用户信息失败:', error)
        showToast('获取用户信息失败')
      }
    })
  },

  /**
   * 更新用户信息到后台
   */
  updateUserInfo(userInfo) {
    showLoading('更新用户信息...')

    post('/user/update', {
      openid: app.globalData.openid,
      userInfo: userInfo
    }, { showLoading: false })
      .then(res => {
        console.log('更新用户信息成功:', res)

        // 保存用户信息
        wx.setStorageSync('userInfo', userInfo)
        app.globalData.userInfo = userInfo

        hideLoading()

        // 进入下一步
        this.setData({
          currentStep: 3
        })

        showToast('用户信息更新成功')

        // 检查是否完成所有步骤
        this.checkLoginComplete()
      })
      .catch(error => {
        console.error('更新用户信息失败:', error)
        hideLoading()
        showToast('更新用户信息失败')
      })
  },

  /**
   * 请求定位授权
   */
  requestLocationAuthorization() {
    wx.authorize({
      scope: 'scope.userLocation',
      success: () => {
        console.log('定位授权成功')
        this.setData({
          locationAuthorized: true
        })

        // 获取位置信息
        this.getUserLocation()
      },
      fail: (error) => {
        console.error('定位授权失败:', error)

        // 引导用户手动授权
        wx.showModal({
          title: '需要定位权限',
          content: '咫尺天涯是一个基于地理位置的邻里信息平台，需要获取您的位置信息才能正常使用。',
          confirmText: '去授权',
          cancelText: '稍后',
          success: (res) => {
            if (res.confirm) {
              // 打开设置页面
              wx.openSetting({
                success: (res) => {
                  if (res.authSetting['scope.userLocation']) {
                    this.setData({
                      locationAuthorized: true
                    })
                    this.getUserLocation()
                  }
                }
              })
            } else {
              // 用户拒绝授权，但允许继续使用（部分功能受限）
              this.setData({
                currentStep: 3
              })
              showToast('部分功能需要定位权限才能使用')
            }
          }
        })
      }
    })
  },

  /**
   * 获取用户位置
   */
  getUserLocation() {
    wx.getLocation({
      type: 'gcj02', // 国测局坐标
      altitude: true,
      success: (res) => {
        console.log('获取位置成功:', res)

        const location = {
          latitude: res.latitude,
          longitude: res.longitude,
          speed: res.speed,
          accuracy: res.accuracy,
          altitude: res.altitude
        }

        app.globalData.location = location
        app.globalData.locationAuthorized = true

        wx.setStorageSync('lastLocation', location)

        // 获取位置名称
        this.getLocationName(location)

        // 进入下一步
        this.setData({
          currentStep: 3,
          locationAuthorized: true
        })

        // 检查是否完成所有步骤
        this.checkLoginComplete()
      },
      fail: (error) => {
        console.error('获取位置失败:', error)
        showToast('获取位置失败')

        // 仍然进入下一步，但标记定位失败
        this.setData({
          currentStep: 3
        })
      }
    })
  },

  /**
   * 获取位置名称（逆地理编码）
   */
  getLocationName(location) {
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

          wx.setStorageSync('locationName', locationName)
          console.log('位置名称:', locationName)
        }
      },
      fail: (error) => {
        console.error('获取位置名称失败:', error)
      }
    })
  },

  /**
   * 检查登录是否完成
   */
  checkLoginComplete() {
    const { currentStep, locationAuthorized, hasUserInfo } = this.data

    // 如果完成了所有必要步骤
    if (currentStep === 3) {
      // 3秒后自动跳转
      setTimeout(() => {
        this.completeLogin()
      }, 1500)
    }
  },

  /**
   * 完成登录流程
   */
  completeLogin() {
    hideLoading()

    showToast('欢迎使用咫尺天涯')

    // 延迟跳转，让用户看到提示
    setTimeout(() => {
      // 跳转到首页
      wx.switchTab({
        url: '/pages/index/index'
      })
    }, 500)
  },

  /**
   * 同意协议
   */
  onAgreeTerms(e) {
    const agreed = e.detail.value.length > 0
    this.setData({
      agreedToTerms: agreed
    })
  },

  /**
   * 查看用户协议
   */
  viewUserAgreement() {
    wx.navigateTo({
      url: '/pages/webview/webview?url=https://www.zhichi-tianya.com/user-agreement'
    })
  },

  /**
   * 查看隐私政策
   */
  viewPrivacyPolicy() {
    wx.navigateTo({
      url: '/pages/webview/webview?url=https://www.zhichi-tianya.com/privacy-policy'
    })
  },

  /**
   * 跳过获取用户信息
   */
  skipUserProfile() {
    this.setData({
      currentStep: 3
    })

    this.checkLoginComplete()
  },

  /**
   * 稍后授权定位
   */
  skipLocationAuthorization() {
    this.setData({
      currentStep: 3
    })

    showToast('部分功能需要定位权限')

    this.checkLoginComplete()
  },

  /**
   * 手动重新授权定位
   */
  retryLocationAuthorization() {
    this.requestLocationAuthorization()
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
  }
})
