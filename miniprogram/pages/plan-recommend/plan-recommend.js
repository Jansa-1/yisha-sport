var getRecommendPlans = require('../../utils/mock-data').getRecommendPlans;
var getHealthProfile = require('../../utils/storage').getHealthProfile;

var categoryLabels = {
  strength: '力量', cardio: '有氧', flexibility: '柔韧', hiit: 'HIIT',
};

var difficultyLabels = {
  beginner: '入门', intermediate: '进阶', advanced: '提升',
};

Component({
  data: {
    genderFilter: 'male',
    activeLevel: 'all',
    objectiveFilter: '',

    levels: [
      { key: 'all', label: '全部', icon: '' },
      { key: 'beginner', label: '入门', icon: '🌱' },
      { key: 'intermediate', label: '进阶', icon: '🔥' },
      { key: 'advanced', label: '提升', icon: '💎' },
    ],

    objectives: [
      { key: '', label: '全部', icon: '' },
      { key: 'fatloss', label: '减脂', icon: '🔥' },
      { key: 'muscle', label: '增肌', icon: '💪' },
      { key: 'shape', label: '塑形', icon: '✨' },
      { key: 'endurance', label: '体能', icon: '🏃' },
    ],

    allRecommendPlans: [],
    filteredPlans: [],
    beginnerPlans: [],
    intermediatePlans: [],
    advancedPlans: [],
    categoryLabels: categoryLabels,
    difficultyLabels: difficultyLabels,
    hasResults: true,
  },

  lifetimes: {
    attached: function () {
      var profile = getHealthProfile();
      var genderFilter = (profile && profile.gender) || 'unisex';
      var allRecommendPlans = getRecommendPlans();
      this.setData({ genderFilter: genderFilter, allRecommendPlans: allRecommendPlans });
      this.filterPlans();
    },
  },

  methods: {
    onShow: function () {
      var profile = getHealthProfile();
      if (profile && profile.gender && profile.gender !== this.data.genderFilter) {
        this.setData({ genderFilter: profile.gender });
      }
      this.filterPlans();
    },

    onGenderTap: function (e) {
      var gender = e.currentTarget.dataset.gender;
      if (gender === this.data.genderFilter) return;
      this.setData({ genderFilter: gender });
      this.filterPlans();
    },

    onLevelTap: function (e) {
      var level = e.currentTarget.dataset.level;
      if (level === this.data.activeLevel) return;
      this.setData({ activeLevel: level });
      this.filterPlans();
    },

    onObjectiveTap: function (e) {
      var obj = e.currentTarget.dataset.key;
      if (obj === this.data.objectiveFilter) return;
      this.setData({ objectiveFilter: obj });
      this.filterPlans();
    },

    filterPlans: function () {
      var allRecommendPlans = this.data.allRecommendPlans;
      var genderFilter = this.data.genderFilter;
      var activeLevel = this.data.activeLevel;
      var objectiveFilter = this.data.objectiveFilter;

      var plans = [].concat(allRecommendPlans);

      // 1. Gender filter
      plans = plans.filter(function (p) {
        return !p.gender || p.gender === 'unisex' || p.gender === genderFilter;
      });

      // 2. Difficulty filter
      if (activeLevel !== 'all') {
        plans = plans.filter(function (p) {
          return p.difficulty === activeLevel;
        });
      }

      // 3. Objective filter
      if (objectiveFilter) {
        plans = plans.filter(function (p) {
          switch (objectiveFilter) {
            case 'fatloss':
              return p.category === 'cardio' || p.category === 'hiit';
            case 'muscle':
              return p.category === 'strength';
            case 'shape':
              return p.category === 'strength' || p.category === 'flexibility';
            case 'endurance':
              return p.category === 'cardio' || p.category === 'hiit';
            default:
              return true;
          }
        });
      }

      var beginnerPlans = plans.filter(function (p) { return p.difficulty === 'beginner'; });
      var intermediatePlans = plans.filter(function (p) { return p.difficulty === 'intermediate'; });
      var advancedPlans = plans.filter(function (p) { return p.difficulty === 'advanced'; });

      this.setData({
        filteredPlans: plans,
        beginnerPlans: beginnerPlans,
        intermediatePlans: intermediatePlans,
        advancedPlans: advancedPlans,
        hasResults: plans.length > 0,
      });
    },

    onSelectPlan: function (e) {
      var id = e.currentTarget.dataset.id;
      wx.navigateTo({ url: '/pages/workout-detail/workout-detail?id=' + id + '&selectable=true' });
    },
  },
});
