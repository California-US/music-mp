import request from '../../utils/request'

// 存放所有排行榜完整数据
let allTopList = [];
// 排行榜swiper当前所处的current
let currentPage = 0;

Page({

  /**
   * 页面的初始数据
   */
  data: {
    // 轮播图数据
    bannerList: [],
    // 推荐歌单数据
    recommendList: [],
    // 排行榜数据
    topList: [],
    // 当前播放歌单id
    musicListId: '',
    // 是否播放
    isPlay: false,
    // 是否显示开屏动画
    isStartShow: true,
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad: async function (options) {

    wx.hideTabBar()

    let bannerListData = await request('/banner', {
      type: 1
    })
    this.setData({
      bannerList: bannerListData.banners
    })

    // 获取推荐歌单数据
    let recommmendListData = await request('/personalized')
    this.setData({
      recommendList: recommmendListData.result.splice(0,15)
    })

    // 获取排行榜列表
    let toplist = await request('/toplist')
    toplist.list.splice(5)
    toplist = toplist.list
    let index = 0
    let listItem = {};
    let topList = [];
    while (index < 5) {
      let topListData = await request('/playlist/detail', {
        id: toplist[index].id
      })
      allTopList.push(topListData.playlist.tracks)
      let tracksData = topListData.playlist.tracks.slice(0, 3).map(track => {
        let artistNames = track.ar.map(ar => ar.name).join('/');
        return {
          ...track,
          artistNames
        };
      });
      listItem = {
        name: topListData.playlist.name,
        id: topListData.playlist.id,
        tracks: tracksData
      }
      index++;
      topList.push(listItem)
      this.setData({
        topList,
      })
    }
    
    // 设置开屏动画显示时间
    setTimeout(() => {
      if (this.data.isStartShow === true) {
        this.setData({
          isStartShow: false
        })
        wx.showTabBar({
          animation: true
        })
      }
    }, 1000);

  },



  /* 跳转至每日推荐页面 */
  goToRecommend() {
    wx.navigateTo({
      url: '/pages/recommendSong/recommendSong',
    });
  },

  /* 跳转至点击歌曲的详情页面 */
  async toSongDetail(event) {
    let {
      song
    } = event.currentTarget.dataset;
    wx.setStorageSync('playingMusicList', allTopList[currentPage])
    wx.navigateTo({
      url: '/pages/songDetail/songDetail?song=' + JSON.stringify(song)
    })
  },

  /* 跳转至音乐列表页面 */
  toMusicList(e) {
    wx.navigateTo({
      url: '/pages/musicList/musicList?musiclistid=' + e.currentTarget.dataset.musiclistid
    })
  },

  /* 跳转至搜索页面 */
  toSearch() {
    wx.navigateTo({
      url: '/pages/search/search'
    })
  },

  /* 跳转至歌单广场页面 */
  goToMusicListSquare() {
    wx.navigateTo({
      url: '/pages/musicListSquare/musicListSquare'
    })
  },

  /* 获取排行榜当前所处的页数 */
  getCurrentPage(e) {
    currentPage = e.detail.current
  },

  /* 跳转至推荐歌单页面 */
  toMoreRecommendMusicList() {
    wx.navigateTo({
      url: '/pages/recommendMusicList/recommendMusicList'
    })
  },

  /*  跳转至排行榜页面 */
  goToRanking() {
    wx.navigateTo({
      url: '/pages/ranking/ranking'
    })
  },

  /* 跳转至视频页面 */
  goToVideos() {
    wx.switchTab({
      url: '/pages/video/video'
    })
  },

  /* 跳转至我的页面 */
  goToPersonal() {
    wx.switchTab({
      url: '/pages/personal/personal'
    })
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
   * 生命周期函数--监听页面卸载
   */
  onUnload() {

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