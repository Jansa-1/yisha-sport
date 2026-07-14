import { seedReferenceData, getIsLoggedIn } from './utils/storage';
import { downloadAllFromCloud, uploadAllToCloud } from './utils/cloud-sync';

function syncCloudData(): Promise<void> {
  if (!wx.cloud) {
    console.warn('[cloud] wx.cloud not available, skip sync');
    return Promise.resolve();
  }
  // Upload local data FIRST (push any offline changes),
  // THEN download (get cloud data from other devices)
  return uploadAllToCloud().then(() => {
    return downloadAllFromCloud();
  }).then(() => {
    (getApp() as any).globalData.cloudReady = true;
  }).catch((err: any) => {
    console.warn('[cloud] Sync failed:', err.message || err);
    throw err;
  });
}

App<IAppOption>({
  globalData: {
    currentDietDate: '',
    cloudReady: false,
    syncAfterLogin: syncCloudData,
    isLoggedIn: false,
  } as any,
  onLaunch() {
    // Init WeChat Cloud Base FIRST — must be ready before any data writes
    if (wx.cloud) {
      wx.cloud.init({
        env: 'jansa-1-d7g9h5tff85ca24e4',
        traceUser: true,
      });
    }

    // Seed reference data AFTER cloud is initialized (writes trigger uploads)
    seedReferenceData();

    // Only sync cloud data if user was logged in (separate from profile existence)
    if (getIsLoggedIn()) {
      (this as any).globalData.isLoggedIn = true;
      syncCloudData();
    }

    wx.login();
  },
  onHide() {
    if (wx.cloud && (getApp() as any).globalData.isLoggedIn) {
      uploadAllToCloud().catch(() => {});
    }
  },

  onError(err: string) {
    console.error('[app] Unhandled error:', err);
  },

  onPageNotFound() {
    wx.redirectTo({ url: '/pages/index/index' });
  },
});