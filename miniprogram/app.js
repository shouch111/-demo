// app.js
App({
  /**
   * 全局数据
   */
  globalData: {
    userInfo: null,           // 用户信息
    isLoggedIn: false,        // 登录状态
    location: null,           // 用户位置信息
    locationAuthorized: false, // 定位授权状态
    creditScore: 100,         // 用户信用分（初始100分）
    openid: null,             // 用户唯一标识
    systemInfo: null          // 系统信息
  },

  /**
   * 小程序初始化
   */
  onLaunch() {
    console.log('小程序启动');

    // 获取系统信息
    this.getSystemInfo();

    // 检查登录状态
    this.checkLoginStatus();

    // 初始化定位
    this.initLocation();
  },

  /**
   * 小程序显示
   */
  onShow() {
    console.log('小程序显示');
  },

  /**
   * 小程序隐藏
   */
  onHide() {
    console.log('小程序隐藏');
  },

  /**
   * 获取系统信息
   */
  getSystemInfo() {
    try {
      const systemInfo = wx.getSystemInfoSync();
      this.globalData.systemInfo = systemInfo;
      console.log('系统信息:', systemInfo);
    } catch (error) {
      console.error('获取系统信息失败:', error);
    }
  },

  /**
   * 检查登录状态
   */
  checkLoginStatus() {
    const userInfo = wx.getStorageSync('userInfo');
    const openid = wx.getStorageSync('openid');

    if (userInfo && openid) {
      this.globalData.userInfo = userInfo;
      this.globalData.openid = openid;
      this.globalData.isLoggedIn = true;
      console.log('用户已登录:', userInfo);

      // 同步用户信用分
      this.syncUserCreditScore();
    } else {
      console.log('用户未登录');
    }
  },

  /**
   * 初始化定位
   */
  initLocation() {
    wx.getSetting({
      success: (res) => {
        if (res.authSetting['scope.userLocation']) {
          this.globalData.locationAuthorized = true;
          this.getUserLocation();
        } else {
          console.log('未授权定位');
          this.globalData.locationAuthorized = false;
        }
      },
      fail: (error) => {
        console.error('获取授权设置失败:', error);
      }
    });
  },

  /**
   * 获取用户位置
   */
  getUserLocation() {
    return new Promise((resolve, reject) => {
      wx.getLocation({
        type: 'gcj02', // 国测局坐标
        altitude: true,
        success: (res) => {
          const location = {
            latitude: res.latitude,
            longitude: res.longitude,
            speed: res.speed,
            accuracy: res.accuracy,
            altitude: res.altitude
          };

          this.globalData.location = location;
          this.globalData.locationAuthorized = true;
          console.log('获取位置成功:', location);

          // 存储位置信息
          wx.setStorageSync('lastLocation', location);

          resolve(location);
        },
        fail: (error) => {
          console.error('获取位置失败:', error);
          this.globalData.locationAuthorized = false;

          // 尝试使用缓存的位置
          const cachedLocation = wx.getStorageSync('lastLocation');
          if (cachedLocation) {
            this.globalData.location = cachedLocation;
            console.log('使用缓存位置:', cachedLocation);
            resolve(cachedLocation);
          } else {
            reject(error);
          }
        }
      });
    });
  },

  /**
   * 用户登录
   */
  userLogin() {
    return new Promise((resolve, reject) => {
      wx.login({
        success: (res) => {
          if (res.code) {
            // 发送 code 到后台换取 openid 和 session_key
            this.requestLogin(res.code).then(data => {
              this.globalData.openid = data.openid;
              this.globalData.isLoggedIn = true;
              wx.setStorageSync('openid', data.openid);
              wx.setStorageSync('session_key', data.session_key);
              resolve(data);
            }).catch(reject);
          } else {
            reject(new Error('登录失败：' + res.errMsg));
          }
        },
        fail: reject
      });
    });
  },

  /**
   * 请求后台登录接口
   */
  requestLogin(code) {
    return new Promise((resolve, reject) => {
      wx.request({
        url: this.globalData.apiBaseUrl + '/auth/login',
        method: 'POST',
        data: { code },
        success: (res) => {
          if (res.statusCode === 200) {
            resolve(res.data);
          } else {
            reject(new Error('登录请求失败'));
          }
        },
        fail: reject
      });
    });
  },

  /**
   * 更新用户信息
   */
  updateUserInfo(userInfo) {
    this.globalData.userInfo = userInfo;
    wx.setStorageSync('userInfo', userInfo);

    // 同步到服务器
    return this.syncUserInfo(userInfo);
  },

  /**
   * 同步用户信息到服务器
   */
  syncUserInfo(userInfo) {
    return new Promise((resolve, reject) => {
      wx.request({
        url: this.globalData.apiBaseUrl + '/user/update',
        method: 'POST',
        data: {
          openid: this.globalData.openid,
          userInfo: userInfo
        },
        success: (res) => {
          if (res.statusCode === 200) {
            resolve(res.data);
          } else {
            reject(new Error('同步用户信息失败'));
          }
        },
        fail: reject
      });
    });
  },

  /**
   * 同步用户信用分
   */
  syncUserCreditScore() {
    return new Promise((resolve, reject) => {
      if (!this.globalData.openid) {
        reject(new Error('用户未登录'));
        return;
      }

      wx.request({
        url: this.globalData.apiBaseUrl + '/user/credit',
        method: 'GET',
        data: {
          openid: this.globalData.openid
        },
        success: (res) => {
          if (res.statusCode === 200 && res.data.score !== undefined) {
            this.globalData.creditScore = res.data.score;
            wx.setStorageSync('creditScore', res.data.score);
            resolve(res.data.score);
          } else {
            reject(new Error('获取信用分失败'));
          }
        },
        fail: reject
      });
    });
  },

  /**
   * 更新信用分
   */
  updateCreditScore(score) {
    this.globalData.creditScore = score;
    wx.setStorageSync('creditScore', score);
  },

  /**
   * 检查用户权限
   */
  checkPermission(permissionType) {
    const creditScore = this.globalData.creditScore;

    const permissions = {
      publish: {
        minScore: 0,      // 发布内容最低分数
        description: '发布内容'
      },
      vote: {
        minScore: 0,      // 投票最低分数
        description: '参与投票'
      },
      court_initiate: {
        minScore: 60,     // 发起追惩最低分数
        description: '发起追惩'
      },
      jury: {
        minScore: 80,     // 成为陪审员最低分数
        description: '成为陪审员'
      }
    };

    const permission = permissions[permissionType];
    if (!permission) {
      return { allowed: false, reason: '未知权限类型' };
    }

    if (creditScore >= permission.minScore) {
      return { allowed: true };
    } else {
      return {
        allowed: false,
        reason: `信用分不足，${permission.description}需要至少${permission.minScore}分`,
        currentScore: creditScore,
        requiredScore: permission.minScore
      };
    }
  },

  /**
   * 请求用户授权定位
   */
  authorizeLocation() {
    return new Promise((resolve, reject) => {
      wx.authorize({
        scope: 'scope.userLocation',
        success: () => {
          this.globalData.locationAuthorized = true;
          this.getUserLocation().then(resolve).catch(reject);
        },
        fail: (error) => {
          console.error('定位授权失败:', error);
          // 引导用户打开设置页面
          wx.showModal({
            title: '需要定位权限',
            content: '为了发布和验证本地新闻，需要获取您的位置信息',
            confirmText: '去设置',
            success: (res) => {
              if (res.confirm) {
                wx.openSetting({
                  success: (res) => {
                    if (res.authSetting['scope.userLocation']) {
                      this.globalData.locationAuthorized = true;
                      this.getUserLocation().then(resolve).catch(reject);
                    } else {
                      reject(new Error('用户拒绝授权'));
                    }
                  }
                });
              } else {
                reject(new Error('用户取消'));
              }
            }
          });
        }
      });
    });
  },

  /**
   * 全局错误处理
   */
  onError(error) {
    console.error('小程序错误:', error);

    // 可以在这里上报错误日志
    // wx.request({
    //   url: this.globalData.apiBaseUrl + '/log/error',
    //   method: 'POST',
    //   data: {
    //     error: error,
    //     userInfo: this.globalData.userInfo,
    //     systemInfo: this.globalData.systemInfo
    //   }
    // });
  },

  /**
   * 页面不存在处理
   */
  onPageNotFound(res) {
    console.error('页面不存在:', res);
    wx.redirectTo({
      url: '/pages/index/index'
    });
  }
});
