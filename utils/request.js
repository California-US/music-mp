import config from './config'

// 递归转换对象中所有的 HTTP URL 为 HTTPS
const convertHttpToHttps = (obj) => {
  if (obj === null || obj === undefined) {
    return obj
  }
  
  if (typeof obj === 'string') {
    return obj.replace(/^http:\/\//g, 'https://')
  }
  
  if (Array.isArray(obj)) {
    return obj.map(item => convertHttpToHttps(item))
  }
  
  if (typeof obj === 'object') {
    const newObj = {}
    for (let key in obj) {
      if (obj.hasOwnProperty(key)) {
        newObj[key] = convertHttpToHttps(obj[key])
      }
    }
    return newObj
  }
  
  return obj
}

export default (url, data = {}, method = 'GET') => {
  return new Promise((resolve, reject) => {
    // new Promise初始化promise实例状态为pending 
    wx.request({
      // 拼接完整的请求地址
      url: config.host + url,
      data,
      method,
      header: {
        cookie: wx.getStorageSync('cookies') ? wx.getStorageSync('cookies').find(item => item.indexOf('MUSIC_U') !== -1) : ''
      },
      success: (res) => {
        if (data.isLogin) {
          // 将用户的cookie存至本地
          wx.setStorage({
            key: 'cookies',
            data: res.cookies,
          });
        }
        // console.log('请求成功:', res);
        // 转换所有 HTTP URL 为 HTTPS
        const convertedData = convertHttpToHttps(res.data)
        resolve(convertedData) // resolve修改promise的状态为成功状态resolved
      },
      fail: (err) => {
        console.log('请求失败:', err);
        reject(err)
      }
    })
  })
}    