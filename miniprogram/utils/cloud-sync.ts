/**
 * Cloud sync: dual-write to wx.setStorageSync + Cloud Database.
 *
 * - Every save writes to LOCAL first (instant), then to CLOUD (fire-and-forget).
 * - On app launch, all cloud data is downloaded → written to local storage.
 * - Cloud DB auto-scopes by _openid — each user only sees their own data.
 */

const COLLECTION = 'userData'; // single collection for all user data

// All storage keys that should sync to cloud
const SYNC_KEYS = [
  'sport_profile',
  'sport_weightRecords',
  'sport_bodyMetrics',
  'sport_dietLogs',
  'sport_workoutPlans',
  'sport_trainingRecords',
  'sport_weightGoal',
  'sport_userProfile',
  'sport_todayPlanConfig',
  'sport_exerciseSummaries',
  'sport_exercises',
];

function getDb() {
  const db = wx.cloud.database();
  return db.collection(COLLECTION);
}

/**
 * Upload one key's value to cloud (non-blocking).
 * Called after every local write.
 */
export function uploadToCloud(key: string): void {
  if (!wx.cloud) return;
  try {
    const raw = wx.getStorageSync(key);
    if (raw === '' || raw === undefined || raw === null) return;

    const value = typeof raw === 'string' ? JSON.parse(raw) : raw;
    // Don't upload null/empty values — would overwrite cloud data
    if (value === null || value === undefined) return;

    // Try to get existing doc, then set (replace) or add
    getDb().where({ key }).get({
      success(res: any) {
        if (res.data && res.data.length > 0) {
          // Use SET (full replace) not UPDATE (merge) —
          // UPDATE fails with "Cannot create field in element {value: null}"
          // when the existing document has value:null
          getDb().doc(res.data[0]._id).set({
            data: { key, value, updatedAt: new Date() },
            success() {},
            fail(err: any) {
              console.warn(`[cloud] Set failed for ${key}:`, err.errMsg);
            },
          });
        } else {
          // Add new
          getDb().add({
            data: { key, value, updatedAt: new Date() },
            success() {},
            fail(err: any) {
              console.warn(`[cloud] Add failed for ${key}:`, err.errMsg);
            },
          });
        }
      },
      fail(err: any) {
        // Collection might not exist yet — user needs to create it in console
        console.warn(`[cloud] Query failed for ${key}:`, err.errMsg);
      },
    });
  } catch (e) {
    // Silently ignore — cloud sync is best-effort
  }
}

/**
 * Download all user data from cloud → write to local storage.
 * Called once on app launch.
 */
export function downloadAllFromCloud(): Promise<void> {
  if (!wx.cloud) return Promise.resolve();

  return new Promise((resolve, reject) => {
    getDb().get({
      success(res: any) {
        let count = 0;
        if (res.data && res.data.length > 0) {
          for (const doc of res.data) {
            try {
              // Skip null/undefined cloud values
              if (doc.value === null || doc.value === undefined) continue;
              const val = typeof doc.value === 'string' ? doc.value : JSON.stringify(doc.value);
              if (val === 'null' || val === '' || val === undefined) continue;

              // If local already has valid data, keep it (local is source of truth)
              // BUT re-upload it to fix stale cloud data
              const localRaw = wx.getStorageSync(doc.key);
              if (localRaw && localRaw !== '' && localRaw !== 'null') {
                try {
                  const localParsed = JSON.parse(localRaw);
                  if (localParsed !== null && localParsed !== undefined) {
                    // Local has valid data — keep it, but fix cloud if it's stale
                    const cloudVal = typeof doc.value === 'string' ? JSON.parse(doc.value) : doc.value;
                    if (JSON.stringify(localParsed) !== JSON.stringify(cloudVal)) {
                      // Cloud is stale — re-upload local data to fix it
                      uploadToCloud(doc.key);
                    }
                    continue;
                  }
                } catch (e) {
                  // Local data is corrupt — allow cloud to overwrite
                }
              }

              // Local is empty/null/corrupt — restore from cloud
              wx.setStorageSync(doc.key, val);
              count++;
            } catch (e) {
              console.warn(`[cloud] Failed to restore ${doc.key}:`, e);
            }
          }
        }
        resolve();
      },
      fail(err: any) {
        console.warn('[cloud] Download failed:', err.errMsg);
        reject(new Error(err.errMsg));
      },
    });
  });
}

/**
 * Upload all local data to cloud (bidirectional sync).
 * Called after login to push any data that was saved before cloud was ready.
 */
export function uploadAllToCloud(): Promise<void> {
  if (!wx.cloud) return Promise.resolve();

  const promises = SYNC_KEYS.map(key => {
    return new Promise<void>(resolve => {
      try {
        const raw = wx.getStorageSync(key);
        if (raw === '' || raw === undefined || raw === null) { resolve(); return; }
        const value = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (value === null || value === undefined) { resolve(); return; }

        getDb().where({ key }).get({
          success(res: any) {
            if (res.data && res.data.length > 0) {
              // Use SET (full replace) not UPDATE — avoids "Cannot create field in element {value: null}"
              getDb().doc(res.data[0]._id).set({
                data: { key, value, updatedAt: new Date() },
                success() { resolve(); },
                fail(err: any) {
                  console.warn(`[cloud] Upload set failed for ${key}:`, err.errMsg);
                  resolve();
                },
              });
            } else {
              getDb().add({
                data: { key, value, updatedAt: new Date() },
                success() { resolve(); },
                fail(err: any) {
                  console.warn(`[cloud] Upload add failed for ${key}:`, err.errMsg);
                  resolve();
                },
              });
            }
          },
          fail(err: any) {
            console.warn(`[cloud] Upload query failed for ${key}:`, err.errMsg);
            resolve();
          },
        });
      } catch (e) {
        resolve();
      }
    });
  });

  return Promise.all(promises).then(() => {});
}
