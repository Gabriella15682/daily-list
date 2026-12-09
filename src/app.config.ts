export default defineAppConfig({
  pages: [
    'pages/index/index',
    'pages/stats/index',
    'pages/me/index'
  ],
  window: {
    backgroundTextStyle: 'light',
    backgroundColor: '#F7F8FA',
    navigationBarBackgroundColor: '#F7F8FA',
    navigationBarTitleText: '每日清单',
    navigationBarTextStyle: 'black'
  },
  tabBar: {
    color: '#8F959E',
    selectedColor: '#4772FA',
    backgroundColor: '#FFFFFF',
    borderStyle: 'white',
    list: [
      {
        pagePath: 'pages/index/index',
        text: '今日',
        iconPath: 'assets/tabbar/today.svg',
        selectedIconPath: 'assets/tabbar/today-active.svg'
      },
      {
        pagePath: 'pages/stats/index',
        text: '统计',
        iconPath: 'assets/tabbar/stats.svg',
        selectedIconPath: 'assets/tabbar/stats-active.svg'
      },
      {
        pagePath: 'pages/me/index',
        text: '我的',
        iconPath: 'assets/tabbar/me.svg',
        selectedIconPath: 'assets/tabbar/me-active.svg'
      }
    ]
  }
})
