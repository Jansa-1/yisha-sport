Page({
  onLoad: function () {
    wx.showModal({
      title: '隐私保护指引',
      content: '本小程序严格保护您的个人信息。健康数据默认存储在设备本地，仅在登录后通过微信云开发加密同步。数据不会与第三方共享或用于商业目的。',
      confirmText: '我知道了',
      showCancel: false,
    });
  },
});
