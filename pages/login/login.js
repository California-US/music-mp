import request from '../../utils/request'

Page({
  /**
   * 页面的初始数据
   */
  data: {
    phone: '', // 手机号
    captcha: '', // 验证码
    countdown: 0, // 倒计时秒数
    isCounting: false, // 是否在倒计时中
    showQR: false, // 控制二维码登录界面显示
    qrCodeImg: '', // 二维码图片
    qrKey: '', // 二维码key
    timer: null, // 轮询定时器
    countryCode: '86', // 当前选中的国家码
    countryIndex: 0, // 当前选中的国家索引
    countryCodeList: [ // 全球国家码列表
      { code: '86', name: '中国大陆' },
      { code: '852', name: '中国香港' },
      { code: '853', name: '中国澳门' },
      { code: '886', name: '中国台湾' },
      { code: '1', name: '美国' },
      { code: '44', name: '英国' },
      { code: '81', name: '日本' },
      { code: '82', name: '韩国' },
      { code: '65', name: '新加坡' },
      { code: '61', name: '澳大利亚' },
      { code: '7', name: '俄罗斯' },
      { code: '33', name: '法国' },
      { code: '49', name: '德国' },
      { code: '39', name: '意大利' },
      { code: '34', name: '西班牙' },
      { code: '31', name: '荷兰' },
      { code: '32', name: '比利时' },
      { code: '41', name: '瑞士' },
      { code: '43', name: '奥地利' },
      { code: '46', name: '瑞典' },
      { code: '47', name: '挪威' },
      { code: '45', name: '丹麦' },
      { code: '358', name: '芬兰' },
      { code: '351', name: '葡萄牙' },
      { code: '30', name: '希腊' },
      { code: '420', name: '捷克' },
      { code: '48', name: '波兰' },
      { code: '40', name: '罗马尼亚' },
      { code: '36', name: '匈牙利' },
      { code: '381', name: '塞尔维亚' },
      { code: '386', name: '斯洛文尼亚' },
      { code: '421', name: '斯洛伐克' },
      { code: '371', name: '拉脱维亚' },
      { code: '372', name: '爱沙尼亚' },
      { code: '370', name: '立陶宛' },
      { code: '359', name: '保加利亚' },
      { code: '375', name: '白俄罗斯' },
      { code: '380', name: '乌克兰' },
      { code: '373', name: '摩尔多瓦' },
      { code: '995', name: '格鲁吉亚' },
      { code: '374', name: '亚美尼亚' },
      { code: '994', name: '阿塞拜疆' },
      { code: '92', name: '巴基斯坦' },
      { code: '91', name: '印度' },
      { code: '880', name: '孟加拉国' },
      { code: '94', name: '斯里兰卡' },
      { code: '95', name: '缅甸' },
      { code: '66', name: '泰国' },
      { code: '84', name: '越南' },
      { code: '855', name: '柬埔寨' },
      { code: '673', name: '文莱' },
      { code: '62', name: '印度尼西亚' },
      { code: '63', name: '菲律宾' },
      { code: '60', name: '马来西亚' },
      { code: '679', name: '斐济' },
      { code: '682', name: '库克群岛' },
      { code: '685', name: '萨摩亚' },
      { code: '678', name: '瓦努阿图' },
      { code: '677', name: '所罗门群岛' },
      { code: '691', name: '密克罗尼西亚' },
      { code: '680', name: '帕劳' },
      { code: '681', name: '纽埃' },
      { code: '683', name: '托克劳' },
      { code: '687', name: '新喀里多尼亚' },
      { code: '689', name: '法属波利尼西亚' },
      { code: '54', name: '阿根廷' },
      { code: '55', name: '巴西' },
      { code: '56', name: '智利' },
      { code: '57', name: '哥伦比亚' },
      { code: '58', name: '委内瑞拉' },
      { code: '51', name: '秘鲁' },
      { code: '591', name: '玻利维亚' },
      { code: '593', name: '厄瓜多尔' },
      { code: '592', name: '圭亚那' },
      { code: '509', name: '海地' },
      { code: '590', name: '瓜德罗普' },
      { code: '594', name: '法属圭亚那' },
      { code: '596', name: '马提尼克' },
      { code: '597', name: '苏里南' },
      { code: '599', name: '荷属安的列斯' },
      { code: '501', name: '伯利兹' },
      { code: '502', name: '危地马拉' },
      { code: '503', name: '萨尔瓦多' },
      { code: '504', name: '洪都拉斯' },
      { code: '505', name: '尼加拉瓜' },
      { code: '506', name: '哥斯达黎加' },
      { code: '507', name: '巴拿马' },
      { code: '1', name: '加拿大' },
      { code: '1809', name: '多米尼加' },
      { code: '1829', name: '多米尼加' },
      { code: '1849', name: '多米尼加' },
      { code: '218', name: '利比亚' },
      { code: '212', name: '摩洛哥' },
      { code: '213', name: '阿尔及利亚' },
      { code: '216', name: '突尼斯' },
      { code: '20', name: '埃及' },
      { code: '249', name: '苏丹' },
      { code: '250', name: '卢旺达' },
      { code: '251', name: '埃塞俄比亚' },
      { code: '252', name: '索马里' },
      { code: '253', name: '吉布提' },
      { code: '254', name: '肯尼亚' },
      { code: '255', name: '坦桑尼亚' },
      { code: '256', name: '乌干达' },
      { code: '257', name: '布隆迪' },
      { code: '258', name: '莫桑比克' },
      { code: '260', name: '赞比亚' },
      { code: '261', name: '马达加斯加' },
      { code: '262', name: '留尼旺' },
      { code: '263', name: '津巴布韦' },
      { code: '264', name: '纳米比亚' },
      { code: '265', name: '马拉维' },
      { code: '266', name: '莱索托' },
      { code: '267', name: '博茨瓦纳' },
      { code: '268', name: '斯威士兰' },
      { code: '269', name: '科摩罗' },
      { code: '27', name: '南非' },
      { code: '291', name: '厄立特里亚' },
      { code: '297', name: '阿鲁巴' },
      { code: '298', name: '法罗群岛' },
      { code: '299', name: '格陵兰' },
      { code: '231', name: '利比里亚' },
      { code: '232', name: '塞拉利昂' },
      { code: '233', name: '加纳' },
      { code: '234', name: '尼日利亚' },
      { code: '235', name: '乍得' },
      { code: '236', name: '中非' },
      { code: '237', name: '喀麦隆' },
      { code: '238', name: '佛得角' },
      { code: '239', name: '圣多美和普林西比' },
      { code: '240', name: '赤道几内亚' },
      { code: '241', name: '加蓬' },
      { code: '242', name: '刚果' },
      { code: '243', name: '刚果民主共和国' },
      { code: '244', name: '安哥拉' },
      { code: '245', name: '几内亚比绍' },
      { code: '246', name: '英属印度洋领地' },
      { code: '247', name: '阿森松' },
      { code: '248', name: '塞舌尔' },
      { code: '220', name: '冈比亚' },
      { code: '221', name: '塞内加尔' },
      { code: '222', name: '毛里塔尼亚' },
      { code: '223', name: '马里' },
      { code: '224', name: '几内亚' },
      { code: '225', name: '科特迪瓦' },
      { code: '226', name: '布基纳法索' },
      { code: '227', name: '尼日尔' },
      { code: '228', name: '多哥' },
      { code: '229', name: '贝宁' },
      { code: '211', name: '南苏丹' },
      { code: '690', name: '托克劳' },
      { code: '960', name: '马尔代夫' },
      { code: '961', name: '黎巴嫩' },
      { code: '962', name: '约旦' },
      { code: '963', name: '叙利亚' },
      { code: '964', name: '伊拉克' },
      { code: '965', name: '科威特' },
      { code: '966', name: '沙特阿拉伯' },
      { code: '967', name: '也门' },
      { code: '968', name: '阿曼' },
      { code: '970', name: '巴勒斯坦' },
      { code: '971', name: '阿联酋' },
      { code: '972', name: '以色列' },
      { code: '973', name: '巴林' },
      { code: '974', name: '卡塔尔' },
      { code: '975', name: '不丹' },
      { code: '976', name: '蒙古' },
      { code: '977', name: '尼泊尔' },
      { code: '98', name: '伊朗' },
      { code: '992', name: '塔吉克斯坦' },
      { code: '993', name: '土库曼斯坦' },
      { code: '996', name: '吉尔吉斯斯坦' },
      { code: '998', name: '乌兹别克斯坦' }
    ],
    countryPickerArray: [] // picker组件使用的数组
  },

  // 国家码选择变化
  onCountryChange(e) {
    const index = e.detail.value
    this.setData({
      countryIndex: index,
      countryCode: this.data.countryCodeList[index].code
    })
  },

  onLoad() {
    // 初始化picker数组
    const countryPickerArray = this.data.countryCodeList.map(item => `${item.name} +${item.code}`)
    this.setData({
      countryPickerArray
    })
  },

  //点击注册事件
  register(event) {
    wx.reLaunch({
      url: '/pages/register/register'
    })
  },

  // 表单项内容发生改变的回调
  handleInput(event) {
    let type = event.currentTarget.dataset.type;
    this.setData({
      [type]: event.detail.value
    });
  },

  // 验证码登录逻辑
  // 发送验证码
  async sendCaptcha() {
    const { phone, isCounting, countryCode } = this.data;
    if (isCounting) return;

    // 验证手机号
    if (!phone.trim()) {
      wx.showToast({ title: '手机号不能为空!', icon: 'error' });
      return;
    }

    try {
      // 发送验证码
      const result = await request('/captcha/sent', {
        phone,
        ctcode: countryCode
      });
      if (result.code === 200) {
        wx.showToast({ title: '验证码已发送', icon: 'none' });
        // 开始倒计时
        this.startCountdown();
      } else {
        throw new Error('验证码发送失败');
      }
    } catch (err) {
      wx.showToast({
        title: err.message || '验证码发送失败',
        icon: 'none'
      });
    }
  },

  // 开始倒计时
  startCountdown() {
    this.setData({ isCounting: true, countdown: 60 });
    const timer = setInterval(() => {
      if (this.data.countdown <= 1) {
        clearInterval(timer);
        this.setData({ isCounting: false, countdown: 0 });
        return;
      }
      this.setData({ countdown: this.data.countdown - 1 });
    }, 1000);
  },

  // 验证码登录
  async login() {
    // 收集表单项数据
    let { phone, captcha, countryCode, agreed } = this.data;
    // 前端验证
    if (!phone.trim()) {
      wx.showToast({ title: '手机号不能为空!', icon: 'error' });
      return;
    }
    if (!captcha) {
      wx.showToast({ title: '验证码不能为空', icon: 'error' });
      return;
    }

    // 后端验证
    try {
      let result = await request('/login/cellphone', {
        phone,
        captcha,
        countrycode: countryCode,
        isLogin: true
      });
      if (result.code === 200) {
        wx.showToast({ title: '登录成功', icon: 'success' });
        // 存储用户信息
        wx.setStorageSync('userInfo', JSON.stringify(result.profile));
        wx.setStorageSync('userId', result.profile.userId);
        // 跳回个人中心页
        wx.reLaunch({ url: '/pages/personal/personal' });
      } else if (result.code === 400) {
        wx.showToast({ title: '手机号错误', icon: 'error' });
      } else if (result.code === 502) {
        wx.showToast({ title: '验证码错误', icon: 'error' });
      } else {
        wx.showToast({ title: '登录失败', icon: 'error' });
      }
    } catch (err) {
      wx.showToast({ title: '登录失败', icon: 'error' });
    }
  },
  // 二维码登录逻辑
  toggleQRLogin() {
    if (!this.data.showQR) {
      this.getQRCode();
    } else {
      clearInterval(this.data.timer); 
    }
    
    this.setData({
      showQR: !this.data.showQR
    });
  },

  async getQRCode() {
    try {
      // 获取二维码key
      const keyRes = await request('/login/qr/key', { timestamp: Date.now() });
      if (keyRes.code !== 200 || !keyRes.data.unikey) {
        throw new Error('获取二维码失败');
      }
      
      const key = keyRes.data.unikey;
      this.setData({ qrKey: key });
      
      // 获取二维码图片
      const qrRes = await request(`/login/qr/create?key=${key}&qrimg=true`, { 
        timestamp: Date.now() 
      });
      
      if (qrRes.code === 200) {
        this.setData({ 
          qrCodeImg: qrRes.data.qrimg
        });
        this.checkQRStatus(); 
      } else {
        throw new Error('生成二维码失败');
      }
    } catch (err) {
      wx.showToast({
        title: err.message || '二维码获取失败',
        icon: 'none'
      });
    }
  },

  checkQRStatus() {
    clearInterval(this.data.timer); 
    
    const timer = setInterval(async () => {
      const { qrKey } = this.data;
      if (!qrKey) return;
      
      try {
        const statusRes = await request(`/login/qr/check?key=${qrKey}`, {
          timestamp: Date.now()
        });
        
        switch (statusRes.code) {
          case 800: // 二维码过期
            wx.showToast({ title: '二维码已过期', icon: 'none' });
            this.getQRCode();
            break;
          case 801: // 等待扫码
            break;
          case 802: // 已扫码待确认
            wx.showToast({ title: '请确认登录', icon: 'none' });
            break;
          case 803: // 登录成功
            clearInterval(timer);
            this.setData({ timer: null });
            this.handleLoginSuccess(statusRes.cookie);
            break;
          default:
            if (statusRes.code === 502) {
              // 处理502错误
              await request(`/login/qr/check?key=${qrKey}&noCookie=true`, {
                timestamp: Date.now()
              });
            } else {
              throw new Error(`状态错误: ${statusRes.code}`);
            }
        }
      } catch (err) {
        console.error('二维码状态检查失败:', err);
      }
    }, 30000);
    
    this.setData({ timer });
  },

  // 修复用户信息获取问题
  async handleLoginSuccess(cookie) {
    // ✅ 关键修改：提取并存储精简的MUSIC_U
    const musicU = cookie.match(/MUSIC_U=([^;]+)/)?.[1];
    if (!musicU) {
      wx.showToast({ title: '登录凭证获取失败', icon: 'none' });
      return;
    }
    
    // ✅ 仅存储MUSIC_U部分
    wx.setStorageSync('cookie', `MUSIC_U=${musicU}`);
    
    try {
      // 获取用户账号信息
      const accountRes = await request('/user/account', {
        cookie,
        timestamp: Date.now()
      });
      
      if (accountRes.code === 200 && accountRes.account) {
        const profile = accountRes.profile || {
          nickname: accountRes.account.userName || '网易云用户',
          userId: accountRes.account.id,
          avatarUrl: '/static/images/default-avatar.png'
        };
        
        // 存储用户信息 - 与手机登录一致
        wx.setStorageSync('userInfo', JSON.stringify(profile));
        wx.setStorageSync('userId', profile.userId);
        
        wx.showToast({ title: '登录成功', icon: 'success' });
        wx.reLaunch({ url: '/pages/personal/personal' });
      } else {
        throw new Error('获取用户信息失败');
      }
    } catch (err) {
      wx.showToast({
        title: err.message || '用户信息获取失败',
        icon: 'none'
      });
    }
  },
  /**
   * 生命周期函数--监听页面初次渲染完成
   */
  onReady() {

  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {

  },

  /**
   * 生命周期函数--监听页面隐藏
   */
  onHide() {

  },

  /**
   * 生命周期函数--页面卸载时清除定时器
   */
  onUnload() {
    clearInterval(this.data.timer);
  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh() {

  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom() {

  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {

  }
})
