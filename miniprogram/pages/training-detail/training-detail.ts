import { getTrainingRecordsForDate, getTrainingRecordById } from '../../utils/storage';
import type { TrainingRecord } from '../../utils/mock-data';

Component({
  properties: {
    date: { type: String, value: '' },
    recordId: { type: String, value: '' },
  },

  data: {
    loading: true,
    records: [] as TrainingRecord[],
    displayDate: '',
    hasError: false,
  },

  lifetimes: {
    attached() {
      this.loadData();
    },
  },

  methods: {
    onShow() {
      // Reload when returning to this page (e.g., after back navigation)
      if (!this.data.loading && this.data.records.length === 0) {
        this.loadData();
      }
    },

    loadData() {
      const { date, recordId } = this.properties;

      try {
        let records: TrainingRecord[] = [];
        let displayDate = date || '';

        if (recordId) {
          const record = getTrainingRecordById(recordId);
          if (record) records = [record];
          if (!displayDate && record) displayDate = record.date;
        } else if (date) {
          records = getTrainingRecordsForDate(date);
        }

        this.setData({ records, displayDate, loading: false, hasError: false });
      } catch (err) {
        console.error('[training-detail] loadData error:', err);
        this.setData({ loading: false, hasError: true });
      }
    },
  },
});
