// マイページ用 localStorage 管理
window.SpotStorage = {
  KEY: "nmixx_japan_spot_map_records_v1",

  getAll() {
    try {
      const raw = localStorage.getItem(this.KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  },

  getRecord(spotId) {
    const all = this.getAll();
    return all[spotId] || {
      favorite: false,
      want: false,
      visited: false,
      visitDate: "",
      memo: ""
    };
  },

  saveRecord(spotId, partial) {
    const all = this.getAll();
    all[spotId] = {
      ...this.getRecord(spotId),
      ...partial
    };
    localStorage.setItem(this.KEY, JSON.stringify(all));
    return all[spotId];
  }
};
