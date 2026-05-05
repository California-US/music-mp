import moment from 'moment'

// pages/songDetail/songDetail.js
import request from '../../utils/request'
// 获取全局实例
const app = getApp();
const backgroundAudioManager = wx.getBackgroundAudioManager()


// 实时时间的毫秒数(用于计算当前歌词的位置)
let originCurrentTime = 0;
// 总时长的毫秒数(用于计算进度条宽度)
let dt = 0;
// 当前歌单id
let musicListId = '';
// 音乐的链接
let musicLink = '';
// 当前播放歌曲的id
let musicId = '';
// 当前播放音乐的索引
let playingMusicIndex = 0;
// 用户喜欢的音乐的列表
let likeList = [];
// 当前播放的音乐列表
let playingMusicList = [];
// 碟子swiper的索引
let discSwiperIndex = 0;
// 随机播放历史记录
let playHistory = [];
// 当前在历史记录中的位置
let historyIndex = -1;


Page({

  /**
   * 页面的初始数据
   */
  // 如果不渲染到视图层，尽量不要放在data中
  data: {
    isPlay: false,
    musicInfo: {},
    // 当前机型的状态栏高度
    barHeight: 0,
    // 实时时间
    currentTime: '00:00',
    // 总时长
    durationTime: '00:00',
    // 进度条实时宽度
    currentWidth: 0,
    // 当前播放歌单
    // playingMusicList: [],
    // 显示歌单列表
    showList: 58,
    // 是否显示歌词
    isLyricsShow: false,
    // 存放歌词
    lyrics: [
      ['Tip', '正在加载歌词']
    ],
    // 当前歌词位置索引
    lyricsIndex: 0,
    // 是否喜欢当前音乐
    isLike: false,
    // 当前播放歌曲id（用于列表高亮）
    currentMusicId: '',
    displayMusicList: [],
    // 音乐列表滑动到的位置
    scrollPosition: 0,
    // 用于切歌时重置动画, true代表加载完成，false代表未完成，
    //  可以通过加载存在时间间隔达到删除并重置动画类名从而重置动画的效果
    switchMusicAnimationState: true,
    // 碟子的swiper
    discSwiper: [
      [],
      [],
      []
    ],
    // 指针是否是播放状态
    isNeedlePlay: false,
    // 碟子当前swiper-item的索引
    discSwiperIndex: 0,
    //列表循环 单曲循环 随机播放
    mode: ["loop", "single", "random"],
    modeindex: 0,
    modestate: "loop",
    // 歌曲名跑马灯是否需要动画
    needSongMarquee: false,
    // 歌手名跑马灯是否需要动画
    needAuthorMarquee: false,
    // VIP/试听相关
    isVipSong: false,
    isVipUser: false,
    trialStart: 0,
    trialEnd: 0,
    trialStartPercent: 0,
    trialEndPercent: 0,
    // 喜欢数量与评论数量
    likeCount: '',
    commentCount: '',
    // 用户是否正在手动滑动歌词
    isUserScrolling: false,
    // 滑动歌词时中间高亮的行索引
    activeScrollIndex: -1,
    // 用户是否手动滑动过歌词（用于区分是否恢复自动歌词滚动）
    userScrolled: false,
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad: async function (options) {
    // 标记 songDetail 页面已打开，让 bottomControl 的 onEnded 跳过执行
    app.globalData.isSongDetailActive = true

    playingMusicList = [];
    discSwiperIndex = 0;
    // 初始化随机播放历史记录
    playHistory = [];
    historyIndex = -1;
    // console.log(options);
    
    // 读取保存的播放模式
    const savedMode = wx.getStorageSync('playMode')
    const savedModeIndex = wx.getStorageSync('playModeIndex')
    if (savedMode && savedModeIndex !== '') {
      this.setData({
        modestate: savedMode,
        modeindex: savedModeIndex
      })
    }
    
    this.setData({
      isPlay: app.globalData.isPlay,
      isNeedlePlay: app.globalData.isPlay,
      displayMusicList: [],
    })

    // console.log('musicId', app.globalData.musicId);
    // console.log('options.song', options.song);

    // 判断正在播放音乐id和当前页面id是否一致
    // 当musicid为空时，在getMusicInfo中会进行赋值
    musicId = app.globalData.musicId;
    this.setData({ currentMusicId: musicId });

    // 如果原来就是播放状态，并且是同一首歌，继续播放
    if (app.globalData.isPlay && musicId == options.song) {
      // console.log('继续播放');
      backgroundAudioManager.play()
    } else {
      backgroundAudioManager.pause()
    }

    // 获取当前机型的状态栏高度
    const windowInfo = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
    let barheight = windowInfo.statusBarHeight || 0;
    this.setData({
      barHeight: barheight
    })




    // 获取音乐列表
    if (options.type == 'components') {
      playingMusicList = wx.getStorageSync('playingMusicList')
      this.setData({
        displayMusicList: []
      })
    } else if (options.type == 'searchList') {
      // 如果是搜索列表的歌曲，就不用请求列表了，直接把歌曲插入到当前的歌单中
      // 从全局拿到当前的播放歌单 以及 当前播放歌曲的索引
      // let playingMusicList = app.globalData.playingMusicList;
      playingMusicList = wx.getStorageSync('playingMusicList')
      playingMusicIndex = wx.getStorageSync('playingMusicIndex');
      // 向查询音乐id，再将查询到的临时musicInfo插入到playingMusicList中
      let info = await request('/song/detail', {
        ids: options.song
      })
      info = info.songs[0]
      // 判断搜索歌曲是否已经在歌单中存在了 不存在就将当前音乐插入歌单，存在就不做操作
      if (!playingMusicList.some(item => {
          return item.id == info.id
        })) {
        // console.log(info.id);
        playingMusicList.splice(playingMusicIndex + 1, 0, info)
      }

    } else {
      // 从musicList页面，recommend页面， personal页面进入songDetial页面均直接从storage中读取playingMusicList
      // console.log(165);
      playingMusicList = wx.getStorageSync('playingMusicList')
    }
    // 获取当前播放歌曲索引
    this.getPlayingMusicIndex(options.song)

    // 获取musicInfo
    await this.getMusicInfo(options.song)
    musicId = options.song
    this.setData({ currentMusicId: musicId });

    // 渲染碟子swiper
    let discSwiper = this.data.discSwiper;
    if (playingMusicList.length >= 3) {
      discSwiper[discSwiperIndex - 1 == -1 ? discSwiper.length - 1 : discSwiperIndex - 1] = playingMusicList[wx.getStorageSync('playingMusicIndex') - 1 == -1 ? playingMusicList.length - 1 : wx.getStorageSync('playingMusicIndex') - 1]
      discSwiper[discSwiperIndex] = playingMusicList[wx.getStorageSync('playingMusicIndex')]
      discSwiper[discSwiperIndex + 1 == discSwiper.length ? 0 : discSwiperIndex + 1] = playingMusicList[wx.getStorageSync('playingMusicIndex') + 1 == playingMusicList.length ? 0 : wx.getStorageSync('playingMusicIndex') + 1]
    } else {
      discSwiper = playingMusicList;
    }

    this.setData({
      discSwiper,
    })

    // 判断当前的页面音乐是否在播放
    if (app.globalData.isPlay && app.globalData.musicId === options.song) {
      // 修改当前页面的播放状态为true
      this.setData({
        isPlay: true,
        isNeedlePlay: true,
      })
    }

    // 创建控制音乐播放的实例对象
    // 通过this将实例变为页面的属性
    backgroundAudioManager.onPlay(() => {
      this.changePlayState(true);

      // 修改全局音乐播放的id
      // app.globalData.musicId = options.song;
    })
    backgroundAudioManager.onPause(() => {
      this.changePlayState(false)
    })
    backgroundAudioManager.onStop(() => {
      this.changePlayState(false)
    })
    // 监听音乐自然播放结束
    backgroundAudioManager.onEnded(() => {
      const mode = this.data.modestate
      
      if (mode === 'single') {
        // 单曲循环：重置进度和歌词，然后回到开头重新播放
        this.setData({
          currentWidth: 0,
          currentTime: '00:00',
          lyricsIndex: 0,
        })
        backgroundAudioManager.seek(0)
        backgroundAudioManager.play()
        return
      }
      
      // 自动切换至下一首音乐并自动播放
      backgroundAudioManager.stop()
      
      if (mode === 'random') {
        // 随机播放：随机选择一首
        let randomIndex = Math.floor(Math.random() * playingMusicList.length)
        // 避免随机到当前播放的歌曲
        while (randomIndex === playingMusicIndex && playingMusicList.length > 1) {
          randomIndex = Math.floor(Math.random() * playingMusicList.length)
        }
        // 添加到历史记录
        playHistory.push(randomIndex)
        historyIndex = playHistory.length - 1
        // 计算需要切换的步数
        const diff = randomIndex - playingMusicIndex
        this.switchMusic(diff)
      } else {
        // 列表循环：播放下一首
        this.switchMusic(1)
      }

      // 将进度条的长度和实时播放时间还原成0
      this.setData({
        currentWidth: 0,
        currentTime: '00:00',
        lyrics: [
          ['Tip', '正在加载歌词']
        ],
        lyricsIndex: 0,
        isLyricsShow: false,
        showList: 58,
      })
    })

    // 监听音乐实时播放进度
    let lastTime = 0;
    let currentWidth = 0;
    backgroundAudioManager.onTimeUpdate(() => {
      // console.log(backgroundAudioManager.currentTime);
      // 格式化实时的播放时间
      let currentTime = moment(backgroundAudioManager.currentTime * 1000).format('mm:ss')
      // 保存原有秒数时间
      originCurrentTime = backgroundAudioManager.currentTime
      // let that = this;
      // console.log(lastTime);
      // console.log(currentTime);
      // console.log(currentTime);

      // 根据实时播放时间实现歌词滚动
      // console.log(backgroundAudioManager.currentTime);
      if (this.data.lyrics && this.data.lyrics.length > 0 && this.data.lyricsIndex < this.data.lyrics.length) {
        const currentLyric = this.data.lyrics[this.data.lyricsIndex];
        if (currentLyric && backgroundAudioManager.currentTime >= currentLyric[0]) {
          let lyricsIndex = this.data.lyricsIndex + 1
          this.setData({
            lyricsIndex,
          })
        }
      }

      // 节流，每秒setData一次
      if (lastTime != currentTime) {
        // console.log(currentTime);
        // console.log(lastTime);
        // 百分比乘100 前面是秒 后面是毫秒，再乘1000
        // console.log('执行了243行');
        currentWidth = backgroundAudioManager.currentTime / dt * 100000;
        // console.log(currentWidth);
        this.setData({
          currentTime,
          currentWidth,
          // originCurrentTime
        })
        lastTime = currentTime;
      }


    })

    // 在onload结束后将playingMusicList和playingMusicIndex存储到本地
    wx.setStorageSync('playingMusicIndex', playingMusicIndex)
    wx.setStorageSync('playingMusicList', playingMusicList)

    this.getIsLike()

  },

  //播放模式
  palymode: function () {
    const mode = this.data.mode
    let modeindex = this.data.modeindex
    modeindex++
    if (modeindex === mode.length) {
      modeindex = 0
    }
    this.setData({
      modestate: mode[modeindex],
      modeindex:modeindex
    })
    // 保存播放模式到本地存储
    wx.setStorageSync('playMode', mode[modeindex])
    wx.setStorageSync('playModeIndex', modeindex)
    // 提示用户当前模式
    const modeText = {
      'loop': '列表循环',
      'single': '单曲循环',
      'random': '随机播放'
    }
    wx.showToast({
      title: modeText[mode[modeindex]],
      icon: 'none',
      duration: 1000
    })
  },

  // 修改播放状态的功能函数
  changePlayState(isPlay) {
    this.setData({
      isPlay,
      isNeedlePlay: isPlay,
    })
    // 修改全局播放音乐的状态
    app.globalData.isPlay = isPlay;
  },

  // 检测是否需要跑马灯
  checkMarquee() {
    // 先强制关闭跑马灯
    this.setData({
      needSongMarquee: false,
      needAuthorMarquee: false
    });

    const query = wx.createSelectorQuery().in(this);
    query.select('.songName .marquee-text').boundingClientRect();
    query.select('.songName').boundingClientRect();
    query.select('.author .marquee-text').boundingClientRect();
    query.select('.author').boundingClientRect();
    query.exec((res) => {
      const songTextRect = res[0];
      const songContainerRect = res[1];
      const authorTextRect = res[2];
      const authorContainerRect = res[3];

      let needSongMarquee = false;
      let needAuthorMarquee = false;

      // 歌曲名检测 - 更严格，确保文本宽度真正超过容器宽度至少10px才启用
      if (songTextRect && songContainerRect && songTextRect.width && songContainerRect.width) {
        if (songTextRect.width > songContainerRect.width + 10) {
          needSongMarquee = true;
        }
      }

      // 歌手名检测 - 更严格，确保文本宽度真正超过容器宽度至少10px才启用
      if (authorTextRect && authorContainerRect && authorTextRect.width && authorContainerRect.width) {
        if (authorTextRect.width > authorContainerRect.width + 10) {
          needAuthorMarquee = true;
        }
      }

      this.setData({
        needSongMarquee,
        needAuthorMarquee
      });
    });
  },

  // 点击播放/暂停的回调
  handleMusicPlay() {
    const isPlay = !this.data.isPlay
    this.musicControl(isPlay, musicId, musicLink);
  },

  // 查询歌曲详细信息
  async getMusicInfo(id) {
    this.setData({
      switchMusicAnimationState: false,
      needSongMarquee: false,
      needAuthorMarquee: false,
      isVipSong: false,
      isVipUser: false,
      trialStart: 0,
      trialEnd: 0,
      trialStartPercent: 0,
      trialEndPercent: 0,
    })
    let musicInfo = await request('/song/detail', {
      ids: id
    })
    // dt的单位是毫秒，通过第三方库moment转换格式
    let durationTime = moment(musicInfo.songs[0].dt).format('mm:ss');
    dt = musicInfo.songs[0].dt
    
    // 将 fee 信息补充到 playingMusicList 中对应歌曲，供播放列表VIP标签显示
    const playListIndex = playingMusicList.findIndex(item => item.id == id);
    if (playListIndex !== -1 && musicInfo.songs[0].fee !== undefined) {
      playingMusicList[playListIndex].fee = musicInfo.songs[0].fee;
    }
    
    // 初始化VIP试听状态（即使不调用musicControl，页面也能正确显示试听UI）
    // 如果/song/detail没有返回freeTrialInfo，但歌曲是VIP歌曲，额外调用/song/url获取
    let songData = musicInfo.songs[0];
    if (songData.fee === 1 && !songData.freeTrialInfo) {
      try {
        let musicLinkData = await request('/song/url', {
          id,
          br: 320000,
          cookie: wx.getStorageSync('cookie')
        });
        const urlData = musicLinkData.data && musicLinkData.data[0];
        if (urlData && urlData.freeTrialInfo) {
          songData = { ...songData, freeTrialInfo: urlData.freeTrialInfo };
        }
      } catch (e) {
        console.error('获取试听信息失败', e);
      }
    }
    this.initVipState(songData);
    
    this.setData({
      musicInfo: songData,
      durationTime,
      switchMusicAnimationState: true,
      needSongMarquee: false,
      needAuthorMarquee: false
      // isLike: musicInfo.isLike,
      // dt: musicInfo.songs[0].dt,
    })

    // 获取喜欢数量和评论数量
    this.getSongCounts(id);

    // 延迟检测内容是否超出宽度 - 分两次检测确保准确
    setTimeout(() => {
      this.checkMarquee();
    }, 200);
    setTimeout(() => {
      this.checkMarquee();
    }, 500);

    // != 比较时，若类型不同，会偿试转换类型。
    // !== 只有相同类型才会比较
    // 如果id不相同 自动播放这首音乐
    if (musicId != musicInfo.songs[0].id || musicId == '') {
      // console.log('执行了这里');
      this.musicControl(true, musicInfo.songs[0].id)
      this.setData({
        currentWidth: 0,
        currentTime: '00:00'
      })
      musicId = musicInfo.songs[0].id
      app.globalData.musicId = musicId
      this.setData({ currentMusicId: musicId });
      
      // 如果是随机模式，将当前歌曲添加到历史记录
      if (this.data.modestate === 'random' && historyIndex === -1) {
        playHistory.push(playingMusicIndex)
        historyIndex = 0
      }
    }

    // 第一次执行没有playingMusicList的数据，在获取到playingMusicList之后再执行getPlayingMusicIndex
    if (playingMusicList.length != 0) {
      this.getPlayingMusicIndex(this.data.musicInfo.id)
      wx.setStorageSync('playingMusicIndex', playingMusicIndex)
      wx.setStorageSync('playingMusicList', playingMusicList)
    }

  },


  //控制音乐播放/暂停的函数
  // async musicControl(isPlay, id, link) {
  //   if (isPlay) {
  //     if (!link) {
  //       // console.log('执行了musicControl');
  //       // 获取音乐播放链接
  //       let musicLinkData = await request('/song/url', {
  //         id,
  //         br: 320000
  //       })
  //       // 音乐播放链接
  //       musicLink = musicLinkData.data[0].url;

  //       if (musicLink == null) {
  //         wx.showToast({
  //           title: '无法播放该歌曲，已自动为您切换到下一首',
  //           icon: 'none',
  //           success: () => {
  //             // 切换到下一首
  //             this.switchMusic(1)
  //           }
  //         })
  //         return
  //       }

  //       backgroundAudioManager.title = this.data.musicInfo.name
  //       // console.log(musicLink);
  //       backgroundAudioManager.src = musicLink;
  //     }
  //     backgroundAudioManager.play()
  //   } else {
  //     // 暂停
  //     backgroundAudioManager.pause()
  //   }
  // },
  // 判断用户是否为VIP
  checkUserVip() {
    const userInfoStr = wx.getStorageSync('userInfo');
    if (userInfoStr) {
      try {
        const userInfo = JSON.parse(userInfoStr);
        // vipType: 0=非VIP, 10=音乐包VIP, 11=黑胶VIP
        return userInfo.vipType && userInfo.vipType > 0;
      } catch (e) {
        return false;
      }
    }
    return false;
  },

  // 根据歌曲数据初始化VIP试听状态
  initVipState(songData) {
    const isVipSong = songData.fee === 1;
    const isVipUser = this.checkUserVip();
    let trialStart = 0;
    let trialEnd = 0;
    
    if (isVipSong && !isVipUser) {
      const ftInfo = songData.freeTrialInfo;
      if (ftInfo && ftInfo.end > ftInfo.start) {
        let endVal = ftInfo.end;
        let startVal = ftInfo.start;
        if (endVal > 1000) {
          endVal = endVal / 1000;
          startVal = startVal / 1000;
        }
        trialStart = startVal;
        trialEnd = endVal;
      }
    }
    
    let trialStartPercent = 0;
    let trialEndPercent = 0;
    if (dt > 0) {
      trialStartPercent = trialStart * 1000 / dt * 100;
      trialEndPercent = trialEnd * 1000 / dt * 100;
    }
    
    this.setData({
      isVipSong,
      isVipUser,
      trialStart,
      trialEnd,
      trialStartPercent,
      trialEndPercent
    });
  },

  async musicControl(isPlay, id, link) {
    if (isPlay) {
      if (!link) {
        // 获取音乐播放链接（确保携带VIP认证）
        let musicLinkData = await request('/song/url', {
          id,
          br: 320000,
          cookie: wx.getStorageSync('cookie') // 关键：携带VIP认证信息
        })
        
        const songData = musicLinkData.data && musicLinkData.data[0];
        
        if (!songData || !songData.url) {
          wx.showToast({
            title: '当前歌曲无法播放',
            icon: 'none',
            success: () => {
              this.changePlayState(false);
            }
          });
          return;
        }
        
        // 将 fee 信息补充到 playingMusicList 中对应歌曲，供播放列表VIP标签显示
        const playListIndex = playingMusicList.findIndex(item => item.id == id);
        if (playListIndex !== -1) {
          playingMusicList[playListIndex].fee = songData.fee;
        }
        
        // 初始化VIP试听状态
        this.initVipState(songData);
        
        // 显示试听提示
        if (this.data.isVipSong && !this.data.isVipUser) {
          const ftInfo = songData.freeTrialInfo;
          if (ftInfo && ftInfo.end > ftInfo.start) {
            const trialSeconds = Math.round(this.data.trialEnd - this.data.trialStart);
            wx.showToast({
              title: trialSeconds > 0 ? 'VIP歌曲，试听' + trialSeconds + '秒' : 'VIP歌曲试听中',
              icon: 'none',
              duration: 2000
            });
          } else {
            wx.showToast({
              title: 'VIP歌曲试听中',
              icon: 'none',
              duration: 2000
            });
          }
        }
        
        musicLink = songData.url;
      }
  
      backgroundAudioManager.title = this.data.musicInfo.name
      backgroundAudioManager.src = musicLink;
      backgroundAudioManager.play();
    } else {
      backgroundAudioManager.pause();
    }
  },
  // 点击切歌的回调
  async handleSwitch(event) {
    // if (!type) {
    // 获取切歌的类型
    let type = event.currentTarget.dataset.type;
    // }
    // 关闭当前播放的音乐
    backgroundAudioManager.stop()

    if (type == 'next') {
      // 随机播放模式下，使用历史记录
      if (this.data.modestate === 'random') {
        if (historyIndex < playHistory.length - 1) {
          // 有下一首历史记录，播放下一首
          historyIndex++
          const targetIndex = playHistory[historyIndex]
          const diff = targetIndex - playingMusicIndex
          this.switchMusic(diff)
        } else {
          // 没有下一首历史记录，随机新歌曲
          let randomIndex = Math.floor(Math.random() * playingMusicList.length)
          while (randomIndex === playingMusicIndex && playingMusicList.length > 1) {
            randomIndex = Math.floor(Math.random() * playingMusicList.length)
          }
          // 添加到历史记录
          playHistory.push(randomIndex)
          historyIndex = playHistory.length - 1
          const diff = randomIndex - playingMusicIndex
          this.switchMusic(diff)
        }
      } else {
        this.switchMusic(1)
      }
    } else if (type == 'pre') {
      // 随机播放模式下，使用历史记录
      if (this.data.modestate === 'random') {
        if (historyIndex > 0) {
          // 有上一首历史记录，播放上一首
          historyIndex--
          const targetIndex = playHistory[historyIndex]
          const diff = targetIndex - playingMusicIndex
          this.switchMusic(diff)
        } else {
          // 没有上一首历史记录，随机新歌曲并添加到开头
          let randomIndex = Math.floor(Math.random() * playingMusicList.length)
          while (randomIndex === playingMusicIndex && playingMusicList.length > 1) {
            randomIndex = Math.floor(Math.random() * playingMusicList.length)
          }
          // 添加到历史记录的开头
          playHistory.unshift(randomIndex)
          historyIndex = 0
          const diff = randomIndex - playingMusicIndex
          this.switchMusic(diff)
        }
      } else {
        this.switchMusic(-1)
      }
    } else if (type == 'click') {
      // displayMusicList的数据是动态的，导致index的数据也是实时变化的，所以不能直接赋值
      // playingMusicIndex = event.currentTarget.dataset.index;
      // 可以用id找对应的索引
      playingMusicIndex = playingMusicList.findIndex(item => {
        return item.id == event.currentTarget.dataset.musicid
      })

      app.globalData.musicId = event.currentTarget.dataset.musicid
      musicId = event.currentTarget.dataset.musicid;
      this.setData({ currentMusicId: musicId });
      // 先关闭歌词页面，提升用户体验
      this.setData({
        currentWidth: 0,
        currentTime: '00:00',
        lyrics: [
          ['Tip', '正在加载歌词']
        ],
        lyricsIndex: 0,
        isLyricsShow: false,
        showList: 58,
        discSwiper: [
          [],
          [],
          []
        ],
        isVipSong: false,
        isVipUser: false,
        trialStart: 0,
        trialEnd: 0,
        trialStartPercent: 0,
        trialEndPercent: 0,
      })

      let discSwiper = this.data.discSwiper;
      discSwiper[discSwiperIndex - 1 == -1 ? 2 : discSwiperIndex - 1] = playingMusicList[playingMusicIndex - 1 == -1 ? playingMusicList.length - 1 : playingMusicIndex - 1]
      discSwiper[discSwiperIndex] = playingMusicList[playingMusicIndex]
      discSwiper[discSwiperIndex + 1 == 3 ? 0 : discSwiperIndex + 1] = playingMusicList[playingMusicIndex + 1 == playingMusicList.length ? 0 : playingMusicIndex + 1]
      this.setData({
        discSwiper,
      })

      await this.getMusicInfo(event.currentTarget.dataset.musicid)
      this.musicControl(true, event.currentTarget.dataset.musicid);

      this.getIsLike()
      // this.setData({

      wx.setStorageSync('playingMusicIndex', playingMusicIndex)
      wx.setStorageSync('playingMusicList', playingMusicList)
    }
  },

  // 滑动碟子切歌的回调
  swiperDisc(event) {
    // 判断切换到上一首还是下一首
    this.setData({
      isPlay: false,
      musicInfo: {},
    })
    // console.log('触发了这里');
    backgroundAudioManager.pause()
    if (discSwiperIndex - event.detail.current == 2 || discSwiperIndex - event.detail.current == -1) {
      discSwiperIndex = discSwiperIndex + 1 == 3 ? 0 : discSwiperIndex + 1;
      // 随机播放模式下，使用历史记录
      if (this.data.modestate === 'random') {
        if (historyIndex < playHistory.length - 1) {
          // 有下一首历史记录，播放下一首
          historyIndex++
          const targetIndex = playHistory[historyIndex]
          const diff = targetIndex - playingMusicIndex
          this.switchMusic(diff)
        } else {
          // 没有下一首历史记录，随机新歌曲
          let randomIndex = Math.floor(Math.random() * playingMusicList.length)
          while (randomIndex === playingMusicIndex && playingMusicList.length > 1) {
            randomIndex = Math.floor(Math.random() * playingMusicList.length)
          }
          // 添加到历史记录
          playHistory.push(randomIndex)
          historyIndex = playHistory.length - 1
          const diff = randomIndex - playingMusicIndex
          this.switchMusic(diff)
        }
      } else {
        this.switchMusic(1)
      }
    } else if (discSwiperIndex - event.detail.current == -2 || discSwiperIndex - event.detail.current == 1) {
      discSwiperIndex = discSwiperIndex - 1 == -1 ? 2 : discSwiperIndex - 1
      // 随机播放模式下，使用历史记录
      if (this.data.modestate === 'random') {
        if (historyIndex > 0) {
          // 有上一首历史记录，播放上一首
          historyIndex--
          const targetIndex = playHistory[historyIndex]
          const diff = targetIndex - playingMusicIndex
          this.switchMusic(diff)
        } else {
          // 没有上一首历史记录，随机新歌曲并添加到开头
          let randomIndex = Math.floor(Math.random() * playingMusicList.length)
          while (randomIndex === playingMusicIndex && playingMusicList.length > 1) {
            randomIndex = Math.floor(Math.random() * playingMusicList.length)
          }
          // 添加到历史记录的开头
          playHistory.unshift(randomIndex)
          historyIndex = 0
          const diff = randomIndex - playingMusicIndex
          this.switchMusic(diff)
        }
      } else {
        this.switchMusic(-1)
      }
    }
  },

  // 移动碟子时的回调
  moveSwiperItem() {
    // console.log('拖动swiperItem');
    if (this.data.isNeedlePlay == true) {
      this.setData({
        isNeedlePlay: false,
      })
    }
  },

  moveSwiperItemEnd() {
    if (this.data.isNeedlePlay == false && this.data.isPlay == true) {
      this.setData({
        isNeedlePlay: true
      })
    }
  },



  // 试听结束后的处理
  handleTrialEnd() {
    const mode = this.data.modestate;
    
    if (mode === 'single') {
      // 单曲循环：重新播放试听片段
      this.setData({
        currentWidth: 0,
        currentTime: '00:00',
        lyricsIndex: 0,
      });
      backgroundAudioManager.stop();
      setTimeout(() => {
        this.musicControl(true, musicId, musicLink);
      }, 200);
      return;
    }
    
    // 停止当前播放
    backgroundAudioManager.stop();
    
    if (mode === 'random') {
      // 随机播放
      let randomIndex = Math.floor(Math.random() * playingMusicList.length);
      while (randomIndex === playingMusicIndex && playingMusicList.length > 1) {
        randomIndex = Math.floor(Math.random() * playingMusicList.length);
      }
      playHistory.push(randomIndex);
      historyIndex = playHistory.length - 1;
      const diff = randomIndex - playingMusicIndex;
      this.switchMusic(diff);
    } else {
      // 列表循环
      this.switchMusic(1);
    }
    
    this.setData({
      currentWidth: 0,
      currentTime: '00:00',
      lyrics: [
        ['Tip', '正在加载歌词']
      ],
      lyricsIndex: 0,
      isLyricsShow: false,
      showList: 58,
    });
  },

  // 实现切歌的逻辑
  // 第一个参数为 1或-1 表示上一首或下一首
  async switchMusic(n) {
    // console.log('切歌前', playingMusicIndex);
    playingMusicIndex = playingMusicIndex + n;
    // console.log('切歌后', playingMusicIndex);
    // 先关闭歌词页面，提升用户体验
    this.setData({
      currentWidth: 0,
      currentTime: '00:00',
      lyrics: [
        ['Tip', '正在加载歌词']
      ],
      lyricsIndex: 0,
      isLyricsShow: false,
      showList: 58,
      isVipSong: false,
      isVipUser: false,
      trialStart: 0,
      trialEnd: 0,
      trialStartPercent: 0,
      trialEndPercent: 0,
      userScrolled: false,
    })
    // if(playingMusicIndex<0)
    playingMusicIndex = playingMusicIndex < 0 ? playingMusicList.length - 1 : playingMusicIndex;
    playingMusicIndex = playingMusicIndex > playingMusicList.length - 1 ? 0 : playingMusicIndex;

    // 更新discSwiper
    let discSwiper = this.data.discSwiper;
    discSwiper[discSwiperIndex - 1 == -1 ? discSwiper.length - 1 : discSwiperIndex - 1] = playingMusicList[playingMusicIndex - 1 == -1 ? playingMusicList.length - 1 : playingMusicIndex - 1]
    discSwiper[discSwiperIndex] = playingMusicList[playingMusicIndex]
    discSwiper[discSwiperIndex + 1 == discSwiper.length ? 0 : discSwiperIndex + 1] = playingMusicList[playingMusicIndex + 1 == playingMusicList.length ? 0 : playingMusicIndex + 1]
    this.setData({
      discSwiper,
      discSwiperIndex,
    })

    // 请求需要一定时间，所以先执行discSwiper的数据更新
    let nextMusicId = playingMusicList[playingMusicIndex].id;
    app.globalData.musicId = nextMusicId
    // 不提前更新 musicId，让 getMusicInfo 判断为新歌曲并调用 musicControl
    // musicId 会在 getMusicInfo 的 musicControl 中被正确更新
    this.setData({ currentMusicId: nextMusicId });
    // musicinfo中判断如果传入id与当前播放id不同时会调用musicControl播放下一首
    await this.getMusicInfo(nextMusicId);
    // console.log(app.globalData.musicId);
    // await this.musicControl(true, nextMusicId);

    this.getIsLike()
    // this.controlDisplayList()
  },

  // 拖动进度条动作结束后的回调
  async handleSliderChange(e) {
    // console.log(e);
    // console.log(e.detail.value);
    await backgroundAudioManager.pause()
    let progress = e.detail.value / 100;
    // 计算拖动进度后的当前播放时间(毫秒)
    let time = dt * progress;
    
    // 试听歌曲限制拖动范围
    if (this.data.isVipSong && !this.data.isVipUser && this.data.trialEnd > 0) {
      const trialEndMs = this.data.trialEnd * 1000;
      if (time > trialEndMs) {
        time = trialEndMs;
        progress = trialEndMs / dt;
      }
    }
    
    backgroundAudioManager.seek(time / 1000)
    let currentTime = moment(time).format('mm:ss');
    // console.log(currentTime);

    // 处理播放时间跳转时歌词位置的校准
    if (this.data.lyrics.length > 1) {
      this.getCurrentLyricsIndex(time / 1000);
    }

    this.setData({
      currentTime,
      currentWidth: progress * 100,
    })

    await backgroundAudioManager.play()

  },

  // 获取歌词项位置信息（用于滚动时精确计算中间行）
  _updateLyricRects() {
    const query = wx.createSelectorQuery().in(this);
    query.select('.lyrics').boundingClientRect();
    query.selectAll('.lyricsItem').boundingClientRect();
    query.exec((res) => {
      if (!res[0] || !res[1] || !res[1].length) return;
      const viewRect = res[0];
      const itemRects = res[1];
      this._viewHeight = viewRect.height;
      this._lyricRects = itemRects.map((rect, index) => {
        const absTop = rect.top - viewRect.top + (this._lastScrollTop || 0);
        return {
          index,
          center: absTop + rect.height / 2
        };
      });
    });
  },

  // 用户开始触摸歌词区域
  onLyricTouchStart() {
    // 立即以当前播放歌词作为 fallback 显示蒙版，无需等第一次 scroll
    const fallbackIndex = this.data.lyrics && this.data.lyrics.length > 0
      ? Math.max(0, this.data.lyricsIndex - 1)
      : -1;
    this.setData({
      isUserScrolling: true,
      userScrolled: true,
      activeScrollIndex: fallbackIndex
    });
    if (this._scrollResumeTimer) {
      clearTimeout(this._scrollResumeTimer);
      this._scrollResumeTimer = null;
    }
    this._updateLyricRects();
  },

  // 歌词区域滚动时计算中间行（仅在用户手动滑动时执行）
  onLyricScroll(e) {
    this._lastScrollTop = e.detail.scrollTop;

    // 非用户手动滑动时直接忽略（避免自动跳回滚动触发蒙版）
    if (!this.data.isUserScrolling) return;

    // 如果位置信息还没准备好，保持 fallback 值不变
    if (!this._lyricRects || !this._viewHeight) return;

    const scrollMiddle = e.detail.scrollTop + this._viewHeight / 2;
    let closestIndex = 0;
    let minDiff = Infinity;

    this._lyricRects.forEach(item => {
      const diff = Math.abs(item.center - scrollMiddle);
      if (diff < minDiff) {
        minDiff = diff;
        closestIndex = item.index;
      }
    });

    if (closestIndex !== this.data.activeScrollIndex) {
      this.setData({ activeScrollIndex: closestIndex });
    }
  },

  // 用户松开手指，等待滚动停止后3秒去掉蒙版并自动跳回当前播放的歌词位置
  onLyricTouchEnd() {
    // 清除之前的定时器
    if (this._scrollResumeTimer) {
      clearTimeout(this._scrollResumeTimer);
      this._scrollResumeTimer = null;
    }
    if (this._scrollStopTimer) {
      clearTimeout(this._scrollStopTimer);
      this._scrollStopTimer = null;
    }

    // 等待滚动真正停止（150ms内没有新的scroll事件）
    this._scrollStopTimer = setTimeout(() => {
      // 滚动停止后，再等3秒去掉蒙版
      this._scrollResumeTimer = setTimeout(() => {
        // 先跳回当前播放位置
        const currentIndex = this.data.lyricsIndex;
        this.setData({ lyricsIndex: -1 });
        setTimeout(() => {
          this.setData({ lyricsIndex: currentIndex });
        }, 50);
        // 然后去掉蒙版
        this.setData({
          isUserScrolling: false,
          activeScrollIndex: -1,
          userScrolled: false,
        });
      }, 3000);
    }, 150);
  },

  // 点击歌词右侧时间/播放按钮跳转进度
  async seekToLyric(e) {
    let time = parseFloat(e.currentTarget.dataset.time);
    if (isNaN(time)) return;

    await backgroundAudioManager.pause();

    let timeMs = time * 1000;
    let progress = timeMs / dt;

    // 试听歌曲限制拖动范围
    if (this.data.isVipSong && !this.data.isVipUser && this.data.trialEnd > 0) {
      const trialEndMs = this.data.trialEnd * 1000;
      if (timeMs > trialEndMs) {
        timeMs = trialEndMs;
        time = trialEndMs / 1000;
        progress = trialEndMs / dt;
      }
    }

    backgroundAudioManager.seek(time);
    let currentTime = moment(timeMs).format('mm:ss');

    // 计算跳转后的歌词索引，和蒙版状态一起一次性 setData，避免视觉闪烁
    let lyricsIndex = this.data.lyricsIndex;
    if (this.data.lyrics.length > 1) {
      if (time >= this.data.lyrics[this.data.lyrics.length - 1][0]) {
        lyricsIndex = this.data.lyrics.length;
      } else {
        lyricsIndex = this.data.lyrics.findIndex(item => time <= item[0]);
      }
    }

    this.setData({
      currentTime,
      currentWidth: progress * 100,
      lyricsIndex,
      isUserScrolling: false,
      activeScrollIndex: -1,
      userScrolled: false,
    });

    await backgroundAudioManager.play();
  },

  // 处理播放时间跳转时歌词位置的校准
  getCurrentLyricsIndex(time) {
    if (time >= this.data.lyrics[this.data.lyrics.length - 1][0]) {
      // 如果时间超过或等于最后一句歌词时间，把索引设为歌词数组长度
      // 这样 lyricsIndex - 1 就是最后一句歌词的索引，保持高亮
      this.setData({
        lyricsIndex: this.data.lyrics.length
      })
      return;
    }
    let lyricsIndex = this.data.lyrics.findIndex(item => {
      return time <= item[0]
    })
    this.setData({
      lyricsIndex,
    })
  },

  // 获取当前播放歌曲在歌单中的索引
  getPlayingMusicIndex(musicId) {
    playingMusicIndex = playingMusicList.findIndex(item => {
      return item.id == musicId
    })
  },

  // 显示歌单列表
  async showMusicList() {
    this.controlDisplayList()
    this.setData({
      showList: 0
    })
  },

  // 点击遮罩层 隐藏歌单列表
  hideMusicList() {
    this.setData({
      showList: 58,
      displayMusicList: [],
    })
  },

  // 删除播放列表中的歌曲
  deleteMusic(event) {
    const musicId = event.currentTarget.dataset.musicid;
    const currentIndex = playingMusicList.findIndex(item => item.id == musicId);
    
    // 不能删除当前正在播放的歌曲
    if (currentIndex === playingMusicIndex) {
      wx.showToast({
        title: '不能删除正在播放的歌曲',
        icon: 'none'
      });
      return;
    }

    // 从播放列表中删除
    playingMusicList.splice(currentIndex, 1);
    
    // 如果删除的是当前播放歌曲之前的歌曲，需要调整索引
    if (currentIndex < playingMusicIndex) {
      playingMusicIndex = playingMusicIndex - 1;
    }

    // 更新本地存储
    wx.setStorageSync('playingMusicList', playingMusicList);
    wx.setStorageSync('playingMusicIndex', playingMusicIndex);

    // 更新显示列表
    let displayMusicList = this.data.displayMusicList.filter(item => item.id != musicId);
    
    this.setData({
      displayMusicList
    });

    wx.showToast({
      title: '已删除',
      icon: 'success',
      duration: 1000
    });
  },

  //切换歌词和转盘显示
  async switchShow() {
    let isLyricsShow = !this.data.isLyricsShow
    // 先显示默认的正在加载歌词，提升用户体验
    this.setData({
      isLyricsShow,
      userScrolled: false,
      isUserScrolling: false,
      activeScrollIndex: -1,
    })
    if (this._scrollResumeTimer) {
      clearTimeout(this._scrollResumeTimer);
      this._scrollResumeTimer = null;
    }

    if (isLyricsShow == true && this.data.lyrics.length <= 1) {
      // 获取歌词
      let lyrics = await request('/lyric', {
        id: this.data.musicInfo.id
      })
      // console.log(lyrics);
      // 对获取的歌词数据进行处理
      lyrics = lyrics.lrc.lyric;
      let arr = lyrics.split("\n")
      let array = [];
      // let obj = {};
      let time = '';
      let value = '';
      let result = [];

      //去除空行
      arr.forEach(item => {
        if (item != '') {
          array.push(item)
        }
      })

      arr = array

      arr.forEach(item => {
        time = item.split(']')[0]
        value = item.split(']')[1]
        //去掉时间里的中括号得到xx:xx.xx
        var t = time.slice(1).split(':');
        var timeSec = parseInt(t[0], 10) * 60 + parseFloat(t[1]);
        var timeStr = time.slice(1);
        var timeFriendly = timeStr.split('.')[0]; // mm:ss
        //将结果压入最终数组：[秒数, 歌词, 原始时间, 友好时间]
        result.push([timeSec, value, timeStr, timeFriendly]);
      });

      // console.log(result);
      this.setData({
        lyrics: result
      })

      // 解决在获取歌词之前跳转导致歌词索引不再是0的问题
      if (isLyricsShow == true) {
        this.getCurrentLyricsIndex(originCurrentTime)
      }

    }


    // 为了解决从碟子界面切换到歌词时歌词scroll-view没有立即滑动到对应位置，
    // 在切换时重新赋值一次lyricsIndex
    if (isLyricsShow == true) {
      this.setData({
        lyricsIndex: this.data.lyricsIndex
      })

    }
  },

  // 控制可显示的列表数据，不超过50条
  async controlDisplayList(song) {
    let songId = musicId;
    if (songId == '') {
      songId = song
    }
    // 找到当前索引
    let idx = playingMusicList.findIndex(item => item.id == songId)
    // console.log('idx', idx);
    let pre = 0;
    let next = 0;
    if (idx > 20) {
      pre = 20
    } else {
      pre = idx
    }
    if (playingMusicList.length - 1 - idx > 20) {
      next = 20
    } else {
      next = playingMusicList.length - 1 - idx
    }
    // console.log(pre, next);
    // console.log(playingMusicList);
    let displayMusicList = playingMusicList.slice(idx - pre, idx + next + 1);
    
    // 为每首歌添加 artistNames 字段
    displayMusicList = displayMusicList.map(song => {
      if (song.ar && !song.artistNames) {
        let artistNames = song.ar.map(ar => ar.name).join('/');
        return {
          ...song,
          artistNames
        };
      }
      return song;
    });
    
    // console.log(idx);
    // console.log(playingMusicList);
    await this.setData({
      displayMusicList,
    })
    // 和上面列表放在一起可能会在渲染好列表前就设置了位置，导致不滚动
    this.setData({
      scrollPosition: pre
    })
    // console.log(pre);
  },

  // 滑动列表到顶或者到底
  addTopDisplayList() {
    if (this.data.displayMusicList[0]) {
      let idx = playingMusicList.findIndex(item => item.id == this.data.displayMusicList[0].id)
      if (idx > 0) {
        let addData = [];
        let displayMusicList = this.data.displayMusicList;
        if (idx > 20) {
          addData = playingMusicList.slice(idx - 20, idx - 1);
        } else {
          addData = playingMusicList.slice(0, idx - 1);
        }
        // 为添加的数据添加 artistNames 字段
        addData = addData.map(song => {
          if (song.ar && !song.artistNames) {
            let artistNames = song.ar.map(ar => ar.name).join('/');
            return {
              ...song,
              artistNames
            };
          }
          return song;
        });
        displayMusicList.unshift(...addData);
        this.setData({
          displayMusicList,
          scrollPosition: idx,
        })
      }
    }
  },
  addBottomDisplayList() {
    let idx = playingMusicList.findIndex(item => item.id == this.data.displayMusicList[this.data.displayMusicList.length - 1].id)
    if (idx < playingMusicList.length - 1) {
      let addData = [];
      let displayMusicList = this.data.displayMusicList;
      if (playingMusicList.length - 1 - idx > 20) {
        addData = playingMusicList.slice(idx + 1, idx + 20);
      } else {
        addData = playingMusicList.slice(idx + 1, playingMusicList.length);
      }
      // 为添加的数据添加 artistNames 字段
      addData = addData.map(song => {
        if (song.ar && !song.artistNames) {
          let artistNames = song.ar.map(ar => ar.name).join('/');
          return {
            ...song,
            artistNames
          };
        }
        return song;
      });
      displayMusicList.push(...addData);
      this.setData({
        displayMusicList
      })
    }
  },

  // 喜欢或取消喜欢该音乐
  async like() {
    let targetLike = !this.data.isLike;
    try {
      let result = await request('/like', {
        id: musicId,
        like: targetLike
      });

      // 兼容不同接口的返回结构
      let code = result.code || (result.data && result.data.code);

      if (code === 200) {
        this.setData({
          isLike: targetLike
        });
        // 修改 likeList：从喜欢列表中添加或删除当前 id
        if (targetLike) {
          likeList.push(musicId);
        } else {
          let index = likeList.findIndex(item => item == musicId);
          if (index !== -1) {
            likeList.splice(index, 1);
          }
        }
        // 存入全局变量
        app.globalData.likeList = likeList;

        // 本地乐观更新：如果当前播放的是"我喜欢的音乐"歌单，直接修改本地缓存
        const favoritePlaylistId = wx.getStorageSync('favoritePlaylistId');
        const currentMusicListId = wx.getStorageSync('musicListId');
        if (favoritePlaylistId && currentMusicListId == favoritePlaylistId) {
          if (targetLike) {
            // 喜欢：添加到 playingMusicList 开头
            const exists = playingMusicList.some(item => item.id == musicId);
            if (!exists) {
              const song = this.data.musicInfo;
              let artistNames = '';
              if (song.ar && song.ar.length > 0) {
                artistNames = song.ar.map(ar => ar.name).join('/');
              }
              let nameWithAlias = song.name;
              let alias = '';
              if (song.alia && song.alia.length > 0) {
                alias = '（' + song.alia.join(' / ') + '）';
                nameWithAlias += alias;
              } else if (song.tns && song.tns.length > 0) {
                alias = '（' + song.tns.join(' / ') + '）';
                nameWithAlias += alias;
              }
              playingMusicList.unshift({
                ...song,
                artistNames,
                nameWithAlias,
                alias
              });
            }
          } else {
            // 取消喜欢：从 playingMusicList 中移除
            const index = playingMusicList.findIndex(item => item.id == musicId);
            if (index !== -1) {
              playingMusicList.splice(index, 1);
            }
          }
          wx.setStorageSync('playingMusicList', playingMusicList);
        }

        // 标记喜欢列表有变更，musicList 页面检测到后会自动刷新
        wx.setStorageSync('favoriteListChanged', true);
        wx.showToast({
          title: targetLike ? '已添加到喜欢' : '已取消喜欢',
          icon: 'none'
        });
        // 重新获取喜欢数量
        this.getSongCounts(musicId);
      } else if (code === 301) {
        wx.showToast({
          title: '请先登录',
          icon: 'none'
        });
      } else {
        wx.showToast({
          title: '操作失败，请重试',
          icon: 'none'
        });
      }
    } catch (err) {
      wx.showToast({
        title: '网络异常，请重试',
        icon: 'none'
      });
    }
  },

  // 获取用户喜欢的音乐的列表
  // 短时间多次请求会引起服务器缓存，请求后数据在本地操作以解决
  // 注意：手机如果喜欢功能不正常，可以试一下重新登录，可能是因为存在本地的userId丢了
  async getLikeList() {
    let userId = wx.getStorageSync('userId')
    // 兼容旧用户：未单独存储 userId 时从 userInfo 解析
    if (!userId) {
      try {
        const userInfo = JSON.parse(wx.getStorageSync('userInfo') || '{}')
        userId = userInfo.userId
      } catch (e) {}
    }
    let result;
    if (app.globalData.likeList.length == 0) {
      result = await request('/likelist', {
        uid: userId
      })
      // console.log(result);
      likeList = result.ids || [];
      // 存入全局变量
      app.globalData.likeList = likeList;
    } else {
      return;
    }
    // console.log('执行了getlikelist');
  },

  // 判断登录用户是否喜欢该音乐
  async getIsLike() {
    let userId = wx.getStorageSync('userId')
    if (!userId) {
      try {
        const userInfo = JSON.parse(wx.getStorageSync('userInfo') || '{}')
        userId = userInfo.userId
      } catch (e) {}
    }
    if (userId) {
      try {
        if (app.globalData.likeList.length == 0) {
          await this.getLikeList()
        }
        likeList = app.globalData.likeList;
        let flag = likeList.find(item => item == musicId)
        this.setData({
          isLike: flag !== undefined
        })
      } catch (err) {
        this.setData({
          isLike: false
        });
        wx.showToast({
          title: '获取喜欢状态失败',
          icon: 'none'
        });
      }
    } else {
      this.setData({
        isLike: false
      });
    }
  },

  // 格式化数量显示（对齐网易云 App 规则）
  formatCount(num) {
    if (!num && num !== 0) return '';
    const n = Number(num);
    if (isNaN(n) || n < 0) return '';
    if (n < 1000) return String(n);
    if (n < 10000) return Math.floor(n / 1000) + 'k+';
    if (n < 100000) return Math.floor(n / 10000) + 'w+';
    // >= 10w：按 5w 粒度取整（576w -> 550w+）
    return Math.floor(n / 50000) * 5 + 'w+';
  },

  // 获取歌曲喜欢数量和评论数量
  async getSongCounts(id) {
    try {
      // 获取喜欢数量
      const likeRes = await request('/song/red/count', { id });
      const likeCount = likeRes && likeRes.data && likeRes.data.count !== undefined
        ? likeRes.data.count
        : (likeRes && likeRes.count !== undefined ? likeRes.count : '');

      // 获取评论数量（只取总数，limit=1 减少请求开销）
      const commentRes = await request('/comment/music', { id, limit: 1, offset: 0 });
      const commentCount = commentRes && commentRes.total !== undefined ? commentRes.total : '';

      this.setData({
        likeCount: this.formatCount(likeCount),
        commentCount: this.formatCount(commentCount)
      });
    } catch (err) {
      // 静默失败，不显示数字
      this.setData({
        likeCount: '',
        commentCount: ''
      });
    }
  },

  // 进入评论页面
  toComments() {
    wx.navigateTo({
      url: '/pages/comment/comment?musicid=' + musicId
    })
  },

  /**
   * 生命周期函数--监听页面初次渲染完成
   */
  onReady: async function () {},

  /**
   * 生命周期函数--监听页面显示
   */
  onShow: function () {
    // 同步一下播放状态
    this.setData({
      isPlay: app.globalData.isPlay,
      isNeedlePlay: app.globalData.isPlay,
    })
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
    // 标记 songDetail 页面已关闭，让 bottomControl 的 onEnded 接管播放结束处理
    app.globalData.isSongDetailActive = false

    // app.getExitInfo();
    // 退出改页面时，保存该页面的播放信息：当前播放歌单id、是否播放、当前播放歌曲在歌单中的索引、当前歌单的信息数组
    app.globalData.musicListId = musicListId
    app.globalData.isPlay = this.data.isPlay
    // 重置bottomCibtrol存在storage中的playingMusicCurrent和displayMusicList，让他获取最新的数据
    wx.setStorageSync('playingMusicCurrent', 0);
    wx.setStorageSync('displayMusicList', [])
  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh: function () {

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