import { getHealthProfile, setHealthProfile, getLatestWeight, getWeightGoal, setWeightGoal, getUserProfile, setUserProfile, setIsLoggedIn } from '../../utils/storage';
import { uploadAllToCloud } from '../../utils/cloud-sync';
import type { HealthProfile, WeightGoal } from '../../utils/mock-data';

Component({
  data: {
    // WeChat Login
    isLoggedIn: false,
    avatarUrl: '',
    nickName: '',

    // Nickname editing
    showNicknameEdit: false,
    editNickname: '',

    // Health Profile
    healthProfile: null as HealthProfile | null,
    latestWeight: null as number | null,
    showProfileEdit: false,
    editHeight: '',
    editAge: '',
    editGender: 'male',

    // Weight Goal
    weightGoal: null as WeightGoal | null,
    goalProgress: 0,
    weightRemaining: 0,
    weightGoalDaysRemaining: 0,
    weightLost: 0,
    showGoalEdit: false,
    editGoalWeight: '',
    editGoalDate: '',

    // Date picker overlay (picker-view scroll wheels)
    showDateOverlay: false,
    dateOverlayField: '',
    dateYears: [] as number[],
    dateMonths: [] as number[],
    dateDays: [] as number[],
    datePickerValue: [0, 0, 0] as number[],
  },

  lifetimes: {
    attached() {
      // Init picker-view column data
      const years: number[] = [];
      for (let y = 2020; y <= 2035; y++) years.push(y);
      const months: number[] = [];
      for (let m = 1; m <= 12; m++) months.push(m);
      const days: number[] = [];
      for (let d = 1; d <= 31; d++) days.push(d);
      const app = getApp<any>();
      this.setData({ dateYears: years, dateMonths: months, dateDays: days, isLoggedIn: app.globalData.isLoggedIn });
      this.loadData();
    },
  },

  pageLifetimes: {
    show() {
      const app = getApp<any>();
      this.setData({ isLoggedIn: app.globalData.isLoggedIn });
      this.loadData();
    },
  },

  methods: {
    loadData() {
      const userProfile = getUserProfile();
      const healthProfile = getHealthProfile();
      const latestWeight = getLatestWeight();
      const weightGoal = getWeightGoal();
      const today = new Date();

      let goalProgress = 0;
      let weightRemaining = 0;
      let weightGoalDaysRemaining = 0;
      let weightLost = 0;

      if (weightGoal && latestWeight) {
        const totalDiff = Math.abs(weightGoal.startWeight - weightGoal.targetWeight);
        const achieved = Math.abs(weightGoal.startWeight - latestWeight);
        goalProgress = totalDiff > 0 ? Math.round((achieved / totalDiff) * 100) : 100;
        weightRemaining = Math.max(0, Math.abs(latestWeight - weightGoal.targetWeight));
        weightLost = Math.max(0, weightGoal.startWeight - latestWeight);
        const targetDate = new Date(weightGoal.targetDate);
        weightGoalDaysRemaining = Math.max(0, Math.ceil((targetDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)));
      }

      this.setData({
        avatarUrl: userProfile?.avatarUrl || '',
        nickName: userProfile?.nickName || '',
        healthProfile,
        latestWeight,
        showProfileEdit: false,
        editHeight: healthProfile ? String(healthProfile.height) : '',
        editAge: healthProfile ? String(healthProfile.age) : '',
        editGender: healthProfile?.gender || 'male',
        weightGoal,
        goalProgress,
        weightRemaining: Math.round(weightRemaining * 10) / 10,
        weightGoalDaysRemaining,
        weightLost: Math.round(weightLost * 10) / 10,
      });
    },

    // ---- Privacy ----
    onShowPrivacy() {
      wx.showModal({
        title: '隐私保护指引',
        content: '本小程序严格保护您的个人信息。\n\n1.收集的信息：您主动填写的健康数据（身高、体重、体脂等）、运动记录、饮食记录、微信头像昵称。\n\n2.存储方式：数据优先存储于设备本地，登录后通过微信云开发加密同步至您的个人云端空间。\n\n3.AI识别：拍照识食功能仅传输食物图片至阿里云API，不含个人身份信息。\n\n4.数据不会与第三方共享或用于商业目的。',
        confirmText: '我知道了',
        showCancel: false,
      });
    },

    // ---- WeChat Login ----
    onGetUserInfo(e: any) {
      const userInfo = e.detail.userInfo;
      if (!userInfo) return;

      const existing = getUserProfile();
      const app = getApp<any>();
      app.globalData.isLoggedIn = true;
      setIsLoggedIn(true);

      this.setData({
        isLoggedIn: true,
        avatarUrl: (existing && existing.avatarUrl) || userInfo.avatarUrl || '',
        nickName: (existing && existing.nickName) || userInfo.nickName || '',
      });
      wx.showToast({ title: '登录成功', icon: 'success' });

      const saveFallbackProfile = () => {
        if (!getUserProfile()) {
          setUserProfile({ avatarUrl: userInfo.avatarUrl, nickName: userInfo.nickName });
        }
      };

      if (app.globalData.syncAfterLogin) {
        wx.showLoading({ title: '同步云端数据...', mask: true });
        app.globalData.syncAfterLogin().then(() => {
          wx.hideLoading();
          saveFallbackProfile();
          this.loadData();
        }).catch((err: any) => {
          wx.hideLoading();
          wx.showToast({ title: '云端暂不可用，数据已本地保存', icon: 'none', duration: 2000 });
          saveFallbackProfile();
          this.loadData();
        });
      } else {
        saveFallbackProfile();
        this.loadData();
      }
    },

    onLogout() {
      wx.showModal({
        title: '提示',
        content: '确定要退出登录吗？',
        success: (res) => {
          if (res.confirm) {
            // Upload all local data to cloud before logout
            uploadAllToCloud().catch(() => {});
            // IMPORTANT: Do NOT clear storage data on logout.
            // Logout is a session-state change, not a data deletion.
            // All profile/health/goal data remains in local storage + cloud
            // so it's available on next login.
            setIsLoggedIn(false);
            const app = getApp<any>();
            app.globalData.isLoggedIn = false;
            // Only clear the DISPLAY — storage data is preserved
            this.setData({
              isLoggedIn: false,
              avatarUrl: '',
              nickName: '',
              healthProfile: null,
              latestWeight: null,
              weightGoal: null,
              goalProgress: 0,
              weightRemaining: 0,
              weightGoalDaysRemaining: 0,
              weightLost: 0,
            });
          }
        },
      });
    },

    // ---- Avatar & Nickname Editing ----
    onEditAvatar() {
      const that = this;
      wx.chooseMedia({
        count: 1,
        mediaType: ['image'],
        sizeType: ['compressed'],
        success(res: any) {
          const tempFilePath = res.tempFiles[0].tempFilePath;
          const profile = getUserProfile();
          if (profile) {
            // Preserve existing nickName — only update avatarUrl
            profile.avatarUrl = tempFilePath;
            setUserProfile(profile);
            that.setData({ avatarUrl: tempFilePath });
            wx.showToast({ title: '头像已更新', icon: 'success' });
          } else {
            // No profile yet (shouldn't happen when logged in)
            setUserProfile({ avatarUrl: tempFilePath, nickName: that.data.nickName || '' });
            that.setData({ avatarUrl: tempFilePath });
            wx.showToast({ title: '头像已更新', icon: 'success' });
          }
        },
      });
    },

    onToggleNicknameEdit() {
      const editing = !this.data.showNicknameEdit;
      if (editing) {
        this.setData({ editNickname: this.data.nickName, showNicknameEdit: true });
      } else {
        this.setData({ showNicknameEdit: false });
      }
    },

    onNicknameInput(e: any) {
      this.setData({ editNickname: e.detail.value });
    },

    onSaveNickname() {
      const name = this.data.editNickname.trim();
      if (!name) {
        wx.showToast({ title: '昵称不能为空', icon: 'none' });
        return;
      }
      const profile = getUserProfile();
      if (profile) {
        profile.nickName = name;
        setUserProfile(profile);
      }
      this.setData({ nickName: name, showNicknameEdit: false });
      wx.showToast({ title: '昵称已更新', icon: 'success' });
    },

    // ---- Health Profile Editing ----
    onToggleProfileEdit() {
      const editing = !this.data.showProfileEdit;
      if (editing && this.data.healthProfile) {
        this.setData({
          editHeight: String(this.data.healthProfile.height),
          editAge: String(this.data.healthProfile.age),
          editGender: this.data.healthProfile.gender,
        });
      }
      this.setData({ showProfileEdit: editing });
    },

    onGenderTap(e: any) {
      this.setData({ editGender: e.currentTarget.dataset.gender });
    },

    onAgeInput(e: any) {
      this.setData({ editAge: e.detail.value });
    },

    onHeightInput(e: any) {
      this.setData({ editHeight: e.detail.value });
    },

    onSaveProfile() {
      const height = parseInt(this.data.editHeight) || 0;
      const age = parseInt(this.data.editAge) || 0;
      if (height < 100 || height > 250) {
        wx.showToast({ title: '请输入有效身高(100-250cm)', icon: 'none' });
        return;
      }
      if (age < 10 || age > 120) {
        wx.showToast({ title: '请输入有效年龄(10-120)', icon: 'none' });
        return;
      }
      const profile: HealthProfile = {
        height,
        age,
        gender: this.data.editGender as 'male' | 'female',
      };
      setHealthProfile(profile);
      this.setData({
        healthProfile: profile,
        showProfileEdit: false,
      });
      wx.showToast({ title: '保存成功', icon: 'success' });
    },

    // ---- Weight Goal Editing ----
    onToggleGoalEdit() {
      const editing = !this.data.showGoalEdit;
      if (editing && this.data.weightGoal) {
        this.setData({
          editGoalWeight: String(this.data.weightGoal.targetWeight),
          editGoalDate: this.data.weightGoal.targetDate,
        });
      }
      this.setData({ showGoalEdit: editing });
    },

    onGoalWeightInput(e: any) {
      this.setData({ editGoalWeight: e.detail.value });
    },

    // ---- Date Picker Overlay (picker-view) ----
    onTapDatePicker(e: any) {
      const field = e.currentTarget.dataset.field;
      const currentVal = (this.data as any)[field] || '';
      let yi = 0, mi = 0, di = 0;
      if (currentVal) {
        const parts = currentVal.split('-');
        yi = this.data.dateYears.indexOf(parseInt(parts[0], 10));
        mi = this.data.dateMonths.indexOf(parseInt(parts[1], 10));
        di = this.data.dateDays.indexOf(parseInt(parts[2], 10));
        if (yi < 0) yi = 0; if (mi < 0) mi = 0; if (di < 0) di = 0;
      } else {
        // Default to today
        const today = new Date();
        yi = this.data.dateYears.indexOf(today.getFullYear());
        mi = this.data.dateMonths.indexOf(today.getMonth() + 1);
        di = this.data.dateDays.indexOf(today.getDate());
        if (yi < 0) yi = 0; if (mi < 0) mi = 0; if (di < 0) di = 0;
      }
      this.setData({
        showDateOverlay: true,
        dateOverlayField: field,
        datePickerValue: [yi, mi, di],
      });
    },

    onPickerViewChange(e: any) {
      this.setData({ datePickerValue: e.detail.value });
    },

    onConfirmDatePicker() {
      const [yi, mi, di] = this.data.datePickerValue;
      const year = this.data.dateYears[yi] || 2025;
      const month = this.data.dateMonths[mi] || 1;
      const maxDay = new Date(year, month, 0).getDate();
      const day = Math.min((di + 1), maxDay);
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const field = this.data.dateOverlayField;
      if (field && dateStr) {
        this.setData({ [field]: dateStr });
      }
      this.setData({ showDateOverlay: false, dateOverlayField: '' });
    },

    onCancelDatePicker() {
      this.setData({ showDateOverlay: false, dateOverlayField: '' });
    },

    onSaveGoal() {
      const targetWeight = parseFloat(this.data.editGoalWeight);
      const targetDate = this.data.editGoalDate;
      if (!targetWeight || targetWeight <= 0) {
        wx.showToast({ title: '请输入有效目标体重', icon: 'none' });
        return;
      }
      if (!targetDate) {
        wx.showToast({ title: '请选择目标日期', icon: 'none' });
        return;
      }
      const latestWeight = this.data.latestWeight || targetWeight;
      setWeightGoal({
        targetWeight,
        startWeight: latestWeight,
        startDate: new Date().toISOString().slice(0, 10),
        targetDate,
      });
      this.setData({ showGoalEdit: false });
      this.loadData();
      wx.showToast({ title: '目标已更新', icon: 'success' });
    },

    noop() {},

    // ---- Navigation ----
    onNavToBody() {
      wx.switchTab({ url: '/pages/body/body' });
    },

    onNavToFitness() {
      wx.switchTab({ url: '/pages/fitness/fitness' });
    },

    onNavToDiet() {
      wx.switchTab({ url: '/pages/diet/diet' });
    },
  },
});
