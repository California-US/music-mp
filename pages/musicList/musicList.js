import request from '../../utils/request'

// 存放歌单的id 用于查询歌曲详情muisicInfo
let trackIdsList = [];
// 存放查到的所有musicInfo
let playingMusicList = [];
// 当前列表的总页数
let page = 0;
// 当前所处的页数
let currentPage = 0;
// 当前歌单是否属于用户
let isListBelongToUser = true;
//是否点击了加载更多
let isLoadMoreTrigger = false;
// 当前歌单的id
let musicListId = '';

const app = getApp();

Page({

  /**
   * 页面的初始数据
   */
  data: {
    // 当前机型的状态栏高度
    barHeight: 0,
    // 歌单详情数据
    musicList: {},
    // 存放歌单，供songDetail使用
    playingMusicList: [],

    // 是否允许scroll-view滚动
    isScroll: false,
    // 显示在页面上的列表
    displayMusicList: [],
    // 控制load组件是否显示
    isLoad: false,
    // 是否有更多数据
    isMore: true,
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad: async function (options) {
    // 获取当前机型的状态栏高度
    const windowInfo = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
    this.setData({
      barHeight: windowInfo.statusBarHeight || 0
    })

    // 检查缓存有效期（5分钟）
    const cacheTime = wx.getStorageSync('musicListCacheTime');
    const cachedId = wx.getStorageSync('musicListId');
    const now = Date.now();
    const fiveMinutes = 5 * 60 * 1000;

    if (cachedId == options.musiclistid && cacheTime && (now - cacheTime < fiveMinutes)) {
      const cachedMusicListData = wx.getStorageSync('musicListData');
      const cachedPlayingMusicList = wx.getStorageSync('playingMusicList');
      const cachedMeta = wx.getStorageSync('musicListMeta');
      if (cachedMusicListData && cachedPlayingMusicList && cachedPlayingMusicList.length > 0) {
        let musicList = cachedMusicListData;
        playingMusicList = cachedPlayingMusicList;
        musicListId = options.musiclistid;
        if (cachedMeta) {
          isListBelongToUser = cachedMeta.isListBelongToUser;
          trackIdsList = cachedMeta.trackIdsList || [];
          page = cachedMeta.page || 0;
          currentPage = cachedMeta.currentPage || 0;
        }
        // 用最新的 playingMusicList 重新构建 tracks
        if (playingMusicList.length > 50) {
          if (page === 0) {
            page = Math.ceil(playingMusicList.length / 50);
            currentPage = 1;
          }
          musicList.tracks = playingMusicList.slice(0, 50 * currentPage);
        } else {
          musicList.tracks = [...playingMusicList];
          page = 0;
          currentPage = 0;
        }
        this.setData({
          musicList,
          isLoad: page > 0 && currentPage < page,
          isMore: page > 0 && currentPage < page,
        });
        return;
      }
    }

    await this.loadMusicList(options.musiclistid);
  },

  // 加载歌单数据，支持 forceRefresh 强制刷新（无视缓存）
  async loadMusicList(musiclistid, forceRefresh = false) {
    // 清空trackIdsList
    trackIdsList = []
    page = 0;
    currentPage = 0;
    playingMusicList = [];

    let musicList;
    // 根据传过来的musiclistid查询歌单
    musicList = await request('/playlist/detail', { id: musiclistid, s: 0 })
    musicListId = musiclistid

    musicList = musicList.playlist;

    // 保存tracksIds
    musicList.trackIds.forEach(item => {
      trackIdsList.push(item.id)
    });
    // 将trackIdsList保存app.js 在songDetail中就不需要重新请求了，节约时间，提升用户体验
    app.globalData.trackIdsList = trackIdsList;

    // 判断当前musicListId是否和storage中的musicListId相同，做前10条对比
    let useCache = false;
    if (!forceRefresh && wx.getStorageSync('musicListId') == musiclistid) {
      let cachedMusicList = wx.getStorageSync('playingMusicList');
      if (cachedMusicList && cachedMusicList.length > 0) {
        // 对比前10条（或实际条数）trackId，一致才使用缓存
        const compareCount = Math.min(10, trackIdsList.length, cachedMusicList.length);
        const latestTopIds = trackIdsList.slice(0, compareCount);
        const cachedTopIds = cachedMusicList.slice(0, compareCount).map(song => song.id);
        useCache = latestTopIds.every((id, index) => id === cachedTopIds[index]);
        if (useCache) {
          musicList.tracks = cachedMusicList;
        }
      }
    }

    // 取musicList中的tracks的前二十条，因为非该歌单的creator，最多只能拿20条tracks，其余的需要通过trackIds去查询详细信息
    // 如果大于20条则表示此表单属于用户获取已经获取过完整的数据，可拿到1000条tracks数据
    if (musicList.tracks.length > 20) {
      // 为每首歌添加 artistNames、nameWithAlias 和 alias 字段
      musicList.tracks = musicList.tracks.map(song => {
        let artistNames = song.ar.map(ar => ar.name).join('/');
        let nameWithAlias = song.name;
        let alias = '';
        if (song.alia && song.alia.length > 0) {
          alias = '（' + song.alia.join(' / ') + '）';
          nameWithAlias += alias;
        } else if (song.tns && song.tns.length > 0) {
          alias = '（' + song.tns.join(' / ') + '）';
          nameWithAlias += alias;
        }
        return {
          ...song,
          artistNames,
          nameWithAlias,
          alias
        };
      });
      // 将tracks保存至playingMusicList中，减小setData的数据量 优化性能
      playingMusicList.push(...musicList.tracks)
      // 判断数据是否大于50条
      if (playingMusicList.length > 50) {
        // 大于50条 对数据进行分页处理
        page = Math.ceil(trackIdsList.length / 50);
        musicList.tracks = playingMusicList.slice(50 * currentPage, 50 * (currentPage + 1))
        currentPage++;
        this.setData({
          isLoad: true
        })
      } else {
        // 小于50条 直接全部渲染至页面中 不用操作就行
        this.setData({
          isLoad: false
        })
      }
      // 关闭加载更多按钮
      this.setData({
        isMore: false,
      })
    } else {
      // 如果tracks长度小于20 说明不是此用户的歌单或是歌单本身小于20首  保存前20首至playingMusicList
      // 为每首歌添加 artistNames、nameWithAlias 和 alias 字段
      musicList.tracks = musicList.tracks.map(song => {
        let artistNames = song.ar.map(ar => ar.name).join('/');
        let nameWithAlias = song.name;
        let alias = '';
        if (song.alia && song.alia.length > 0) {
          alias = '（' + song.alia.join(' / ') + '）';
          nameWithAlias += alias;
        } else if (song.tns && song.tns.length > 0) {
          alias = '（' + song.tns.join(' / ') + '）';
          nameWithAlias += alias;
        }
        return {
          ...song,
          artistNames,
          nameWithAlias,
          alias
        };
      });
      isListBelongToUser = false;
      playingMusicList.push(...musicList.tracks)
    }

    if (musicList.tracks.length == trackIdsList.length) {
      this.setData({
        isMore: false,
        isLoad: false,
      })
    }

    this.setData({
      musicList,
    })

    // 缓存歌单数据供 onLoad / onShow 零请求刷新使用
    wx.setStorageSync('musicListData', musicList);
    wx.setStorageSync('musicListCacheTime', Date.now());
    wx.setStorageSync('musicListMeta', {
      isListBelongToUser,
      trackIdsList,
      page,
      currentPage
    });
  },

  // 根据trackIds 查询歌单详情
  async getListByTrackIdsList() {
    if (trackIdsList.length > 1000) {
      let index = Math.ceil(trackIdsList.length / 100);
      let i = 0
      while (i != index) {
        let partParams = trackIdsList.slice(i * 100, (i + 1) * 100).join(',')
        let result = await request('/song/detail', { ids: partParams })
        result = result.songs;
        // 为每首歌添加 artistNames、nameWithAlias 和 alias 字段
        result = result.map(song => {
          let artistNames = song.ar.map(ar => ar.name).join('/');
          let nameWithAlias = song.name;
          let alias = '';
          if (song.alia && song.alia.length > 0) {
            alias = '（' + song.alia.join(' / ') + '）';
            nameWithAlias += alias;
          } else if (song.tns && song.tns.length > 0) {
            alias = '（' + song.tns.join(' / ') + '）';
            nameWithAlias += alias;
          }
          return {
            ...song,
            artistNames,
            nameWithAlias,
            alias
          };
        });
        playingMusicList.push(...result)
        i++
      }

    } else {
      // 截掉前面20条是因为前20条是用tracks的
      let params = trackIdsList.slice(20).join(',')
      let result = await request('/song/detail', { ids: params });
      result = result.songs;
      // 为每首歌添加 artistNames、nameWithAlias 和 alias 字段
      result = result.map(song => {
        let artistNames = song.ar.map(ar => ar.name).join('/');
        let nameWithAlias = song.name;
        let alias = '';
        if (song.alia && song.alia.length > 0) {
          alias = '（' + song.alia.join(' / ') + '）';
          nameWithAlias += alias;
        } else if (song.tns && song.tns.length > 0) {
          alias = '（' + song.tns.join(' / ') + '）';
          nameWithAlias += alias;
        }
        return {
          ...song,
          artistNames,
          nameWithAlias,
          alias
        };
      });
      // console.log(playingMusicList);
      // console.log(result);
      playingMusicList.push(...result)
    }
  },

  // 跳转至点击歌曲的详情页面
  async toSongDetail(event) {
    // 暂停播放音乐，提升用户体验
    this.backgroundAudioManager = wx.getBackgroundAudioManager();

    // console.log(event);
    let { song } = event.currentTarget.dataset;

    // 跳转至songDetail表示播放此歌单中的音乐，将歌单数据和歌单id存入storage
    wx.setStorageSync('playingMusicList', playingMusicList)
    wx.setStorageSync('musicListId', musicListId)

    wx.navigateTo({
      url: '/pages/songDetail/songDetail?song=' + JSON.stringify(song) + '&type=musiclist'
    })
  },

  handleTouchEnd(e) {
    // startY = e.touches[0].clientY
    // console.log(e);
    if (e.changedTouches[0].pageY - e.changedTouches[0].clientY <= 70) {
      wx.pageScrollTo({
        scrollTop: 0,
        duration: 300
      })
      if (this.data.isScroll == true) {
        this.setData({
          isScroll: false
        })
      }
    } else {
      wx.pageScrollTo({
        scrollTop: 99999,
        duration: 300
      })
      if (this.data.isScroll == false) {
        // console.log('触发自动滚动事件');
        this.setData({
          isScroll: true
        })
      }
    }

  },

  // 列表滚动到底，加载更多数据
  async reachBottom() {
    // 先判断歌单是否属于用户
    if (isListBelongToUser == true) {
      if (currentPage < page) {
        let data = playingMusicList.slice(50 * currentPage, 50 * (currentPage + 1))
        let musicList = this.data.musicList
        musicList.tracks.push(...data)
        this.setData({
          musicList: musicList
        })
        currentPage = currentPage + 1;
      } else {
        this.setData({
          isLoad: false
        })
        return;
      }
    }
    else {
      if (isLoadMoreTrigger == true) {
        if (playingMusicList.length > 50) {
          if (currentPage < page) {
            let musicList = this.data.musicList
            let data = playingMusicList.slice(50 * currentPage, 50 * (currentPage + 1))
            musicList.tracks.push(...data)
            this.setData({
              musicList: musicList
            })
            currentPage++;
          } else {
            this.setData({
              isLoad: false
            })
          }
        } else {
          this.setData({
            isLoad: false,
          })
        }
      }
    }
  },

  // 点击加载更多的回调 
  async loadMore() {
    this.setData({
      isLoad: true,
      isMore: false,
    })
    isLoadMoreTrigger = true
    await this.getListByTrackIdsList()
    // console.log(playingMusicList);
    let musicList = this.data.musicList;
    // console.log(musicList.tracks);
    if (playingMusicList.length > 50) {
      // 大于50条 对数据进行分页处理
      page = Math.ceil(trackIdsList.length / 50);
      currentPage = 1;
      // 之前的30条补上
      let data = playingMusicList.slice(20, 50);
      musicList.tracks.push(...data)
    } else {
      let data = playingMusicList.slice(20);
      // console.log(data);
      musicList.tracks.push(...data)
      // console.log(musicList.tracks);
    }


    this.setData({
      musicList,
    })
  },

  /**
   * 生命周期函数--监听页面初次渲染完成
   */
  onReady: function () {

  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow: async function () {
    if (wx.getStorageSync('favoriteListChanged')) {
      wx.removeStorageSync('favoriteListChanged');
      if (musicListId) {
        // 零请求刷新：直接读取本地缓存更新页面
        const cachedPlayingMusicList = wx.getStorageSync('playingMusicList');
        if (cachedPlayingMusicList && cachedPlayingMusicList.length > 0) {
          playingMusicList = cachedPlayingMusicList;
          let musicList = this.data.musicList;
          if (musicList && musicList.tracks) {
            // 按当前已显示数量重新切片，保持分页状态
            const loadedCount = musicList.tracks.length;
            musicList.tracks = playingMusicList.slice(0, loadedCount);
            // 同步更新 trackIdsList
            trackIdsList = playingMusicList.map(item => item.id);
            this.setData({
              musicList,
              isMore: playingMusicList.length > loadedCount,
              isLoad: playingMusicList.length > loadedCount,
            });
          } else {
            await this.loadMusicList(musicListId);
          }
        } else {
          await this.loadMusicList(musicListId);
        }
      }
    }
  },

  /**
   * 生命周期函数--监听页面隐藏
   */
  onHide: function () {

  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload: function () {
    // 保存当前状态到缓存，供下次快速恢复
    if (this.data.musicList && this.data.musicList.id) {
      wx.setStorageSync('musicListData', this.data.musicList);
      wx.setStorageSync('musicListCacheTime', Date.now());
      wx.setStorageSync('musicListMeta', {
        isListBelongToUser,
        trackIdsList,
        page,
        currentPage
      });
    }
    // 离开页面时，清空模块变量
    playingMusicList = [];
    page = 0;
    currentPage = 0;
  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh: async function () {
    if (musicListId) {
      await this.loadMusicList(musicListId, true);
    }
    wx.stopPullDownRefresh();
  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom: function () {

  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage: function () {

  }
})