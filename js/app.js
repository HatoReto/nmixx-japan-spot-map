// NMIXX JAPAN SPOT MAP メインアプリ処理
(function () {
  const { MEMBERS, CATEGORIES } = window.APP_CONFIG;

  const state = {
    spots: [],
    xPostUrl: "",
    currentView: "home",
    previousView: "home",
    mypageTab: "favorite",
    map: null,
    markersLayer: null,
    markersById: {},
    loading: false,
    errorMsg: ""
  };

  // XSS対策用エスケープ
  function esc(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getCategoryIcon(cat) {
    const found = CATEGORIES.find((c) => c.id === cat);
    return found ? found.icon : "📍";
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  // 画面切り替え
  function navigate(viewName) {
    if (state.currentView !== "detail" && viewName === "detail") {
      state.previousView = state.currentView;
    }
    state.currentView = viewName;

    document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
    const target = document.getElementById(`view-${viewName}`);
    if (target) target.classList.add("active");

    document.querySelectorAll(".bottom-nav .nav-item").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.nav === viewName);
    });

    window.scrollTo({ top: 0, behavior: "smooth" });

    if (viewName === "map") {
      setTimeout(() => {
        initMap();
        renderMap();
        if (state.map) state.map.invalidateSize();
      }, 60);
    } else if (viewName === "spots") {
      renderSpotsList();
    } else if (viewName === "mypage") {
      renderMypage();
    }
  }

  // 初期データ読み込み（data/spots.json から取得）
  async function loadInitialData() {
    state.loading = true;
    renderHomeNewSpots();

    const jsonPath = window.APP_CONFIG?.SPOTS_JSON_PATH || "data/spots.json";
    state.xPostUrl = (window.APP_CONFIG?.DEFAULT_X_POST_URL || "").trim();
    updateShareXButton();

    try {
      const res = await fetch(jsonPath, { cache: "no-store" });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const rawData = await res.json();
      if (!Array.isArray(rawData)) {
        throw new Error("JSON形式が配列ではありません");
      }

      state.errorMsg = "";
      state.spots = rawData.filter((s) => s && s.is_published !== false);
    } catch (err) {
      state.errorMsg = "聖地データの読み込みに失敗しました。時間をおいて再度お試しください。";
      state.spots = [];
    } finally {
      state.loading = false;
    }

    populatePrefectureSelects();
    renderHomeNewSpots();
    renderSpotsList();
    if (state.currentView === "map") renderMap();
    if (state.currentView === "mypage") renderMypage();
  }

  // X情報提供ボタン
  function updateShareXButton() {
    const btn = document.getElementById("btn-share-x");
    const note = document.getElementById("share-x-note");
    if (!btn || !note) return;

    if (state.xPostUrl) {
      note.textContent = "";
      btn.onclick = () => {
        window.open(state.xPostUrl, "_blank", "noopener,noreferrer");
      };
    } else {
      note.textContent = "※ 募集ポストのURLは準備中です。設定され次第ここから開けます。";
      btn.onclick = () => {
        showToast("Xの募集ポストURLは現在準備中です");
      };
    }
  }

  // メンバー入口の描画
  function renderMemberEntries() {
    const homeChips = document.getElementById("home-member-chips");
    const cardGrid = document.getElementById("member-card-grid");

    if (homeChips) {
      homeChips.innerHTML = [
        ...MEMBERS.map(
          (m) => `<button type="button" class="member-chip" data-select-member="${esc(m.id)}">${esc(m.emoji)} ${esc(m.name)}</button>`
        ),
        `<button type="button" class="member-chip" data-select-member="">🐳 全メンバー</button>`
      ].join("");
    }

    if (cardGrid) {
      cardGrid.innerHTML = [
        ...MEMBERS.map(
          (m) => `
          <button type="button" class="member-card" data-select-member="${esc(m.id)}">
            <div class="member-avatar" style="background:${esc(m.color)}">${esc(m.emoji)}</div>
            <strong>${esc(m.name)}</strong>
            <small>関連する聖地を見る</small>
          </button>`
        ),
        `
        <button type="button" class="member-card" data-select-member="">
          <div class="member-avatar">🐳</div>
          <strong>全メンバー</strong>
          <small>すべての聖地を見る</small>
        </button>`
      ].join("");
    }

    document.querySelectorAll("[data-select-member]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const member = btn.dataset.selectMember;
        const memberSelect = document.getElementById("filter-member");
        if (memberSelect) memberSelect.value = member;
        navigate("spots");
      });
    });
  }

  // 絞り込み用セレクトボックスの初期化
  function populateStaticSelects() {
    ["filter-member", "map-filter-member"].forEach((id) => {
      const sel = document.getElementById(id);
      if (!sel) return;
      sel.innerHTML = `<option value="">すべてのメンバー</option>` +
        MEMBERS.map((m) => `<option value="${esc(m.id)}">${esc(m.name)}</option>`).join("");
    });

    ["filter-category", "map-filter-category"].forEach((id) => {
      const sel = document.getElementById(id);
      if (!sel) return;
      sel.innerHTML = `<option value="">すべてのカテゴリー</option>` +
        CATEGORIES.map((c) => `<option value="${esc(c.id)}">${esc(c.icon)} ${esc(c.label)}</option>`).join("");
    });
  }

  function populatePrefectureSelects() {
    const prefs = [...new Set(state.spots.map((s) => s.prefecture).filter(Boolean))].sort();
    ["filter-pref", "map-filter-pref"].forEach((id) => {
      const sel = document.getElementById(id);
      if (!sel) return;
      const current = sel.value;
      sel.innerHTML = `<option value="">すべての都道府県</option>` +
        prefs.map((p) => `<option value="${esc(p)}">${esc(p)}</option>`).join("");
      sel.value = prefs.includes(current) ? current : "";
    });
  }

  // スポットカードHTML
  function buildSpotCard(spot) {
    const thumb = spot.image_url
      ? `<img src="${esc(spot.image_url)}" alt="${esc(spot.name)}" class="spot-thumb" loading="lazy">`
      : `<div class="spot-thumb" aria-hidden="true">${esc(getCategoryIcon(spot.category))}</div>`;

    const memberBadges = (spot.members || [])
      .map((m) => `<span class="badge badge-member">${esc(m)}</span>`)
      .join("");

    const statusBadge =
      spot.business_status && spot.business_status !== "営業中"
        ? `<span class="badge">${esc(spot.business_status)}</span>`
        : "";

    return `
      <article class="spot-card" data-spot-id="${esc(spot.id)}">
        ${thumb}
        <div class="spot-card-body">
          <div class="spot-meta">
            <span class="badge">${esc(getCategoryIcon(spot.category))} ${esc(spot.category)}</span>
            ${spot.prefecture ? `<span class="badge">${esc(spot.prefecture)}</span>` : ""}
            ${statusBadge}
            ${memberBadges}
          </div>
          <h3>${esc(spot.name)}</h3>
          <p>${esc(spot.reason || spot.description || "タップして詳細を見る")}</p>
        </div>
      </article>`;
  }

  function bindSpotCards(container) {
    container.querySelectorAll("[data-spot-id]").forEach((el) => {
      el.addEventListener("click", () => openDetail(Number(el.dataset.spotId)));
    });
  }

  // ホーム新着
  function renderHomeNewSpots() {
    const container = document.getElementById("home-new-spots");
    if (!container) return;

    if (state.loading) {
      container.innerHTML = `<div class="empty-state"><p class="empty-title">読み込み中です...</p></div>`;
      return;
    }

    if (state.errorMsg) {
      container.innerHTML = `<div class="empty-state"><p class="empty-title">${esc(state.errorMsg)}</p></div>`;
      return;
    }

    if (state.spots.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p class="empty-title">まだ聖地が登録されていません</p>
          <p class="empty-desc">新しい聖地情報をお待ちしています！</p>
        </div>`;
      return;
    }

    container.innerHTML = state.spots.slice(0, 4).map(buildSpotCard).join("");
    bindSpotCards(container);
  }

  // 聖地一覧の絞り込み・描画
  function getFilteredSpots() {
    const keyword = (document.getElementById("search-keyword")?.value || "").trim().toLowerCase();
    const member = document.getElementById("filter-member")?.value || "";
    const category = document.getElementById("filter-category")?.value || "";
    const pref = document.getElementById("filter-pref")?.value || "";

    return state.spots.filter((s) => {
      if (member && !(s.members || []).includes(member)) return false;
      if (category && s.category !== category) return false;
      if (pref && s.prefecture !== pref) return false;
      if (keyword) {
        const hay = `${s.name || ""} ${s.prefecture || ""} ${s.city || ""} ${s.address || ""} ${s.reason || ""}`.toLowerCase();
        if (!hay.includes(keyword)) return false;
      }
      return true;
    });
  }

  function renderSpotsList() {
    const list = document.getElementById("spots-list");
    const count = document.getElementById("spots-count");
    if (!list || !count) return;

    if (state.loading) {
      count.textContent = "読み込み中です...";
      list.innerHTML = "";
      return;
    }

    if (state.spots.length === 0) {
      count.textContent = "登録件数：0件";
      list.innerHTML = `
        <div class="empty-state">
          <p class="empty-title">まだ聖地が登録されていません</p>
          <p class="empty-desc">新しい聖地情報をお待ちしています！</p>
        </div>`;
      return;
    }

    const filtered = getFilteredSpots();
    count.textContent = `表示中：${filtered.length}件`;

    if (filtered.length === 0) {
      list.innerHTML = `
        <div class="empty-state">
          <p class="empty-title">条件に合う聖地が見つかりませんでした</p>
          <p class="empty-desc">検索条件を変更するか、「条件を解除」を押してお試しください。</p>
        </div>`;
      return;
    }

    list.innerHTML = filtered.map(buildSpotCard).join("");
    bindSpotCards(list);
  }

  // 地図（Leaflet.js）
  function initMap() {
    if (state.map || !window.L) return;
    state.map = L.map("japan-map").setView([36.2048, 138.2529], 5);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors"
    }).addTo(state.map);
    state.markersLayer = L.layerGroup().addTo(state.map);
  }

  function renderMap() {
    if (!state.map || !state.markersLayer) return;

    const member = document.getElementById("map-filter-member")?.value || "";
    const category = document.getElementById("map-filter-category")?.value || "";
    const pref = document.getElementById("map-filter-pref")?.value || "";

    const filtered = state.spots.filter((s) => {
      if (member && !(s.members || []).includes(member)) return false;
      if (category && s.category !== category) return false;
      if (pref && s.prefecture !== pref) return false;
      return true;
    });

    state.markersLayer.clearLayers();
    state.markersById = {};

    const withCoords = filtered.filter(
      (s) => typeof s.lat === "number" && typeof s.lng === "number" && !Number.isNaN(s.lat) && !Number.isNaN(s.lng)
    );

    const bounds = [];
    withCoords.forEach((spot) => {
      const marker = L.marker([spot.lat, spot.lng]).addTo(state.markersLayer);
      marker.bindPopup(`
        <div style="min-width:160px;">
          <strong>${esc(spot.name)}</strong><br>
          <small>${esc(getCategoryIcon(spot.category))} ${esc(spot.category)}</small><br>
          <button type="button" onclick="window.__openSpotDetail(${spot.id})" style="margin-top:6px;padding:4px 10px;border:none;border-radius:999px;background:#5bb5e0;color:#fff;cursor:pointer;font-weight:bold;">
            詳細を見る
          </button>
        </div>
      `);
      state.markersById[spot.id] = marker;
      bounds.push([spot.lat, spot.lng]);
    });

    if (bounds.length === 1) {
      state.map.setView(bounds[0], 14);
    } else if (bounds.length > 1) {
      state.map.fitBounds(bounds, { padding: [30, 30] });
    }

    const status = document.getElementById("map-status");
    if (status) {
      if (state.spots.length === 0) {
        status.textContent = "まだ聖地が登録されていません。";
      } else {
        status.textContent = `位置情報つきの聖地：${withCoords.length}件を表示中`;
      }
    }

    const compactList = document.getElementById("map-spot-list");
    if (compactList) {
      if (filtered.length === 0) {
        compactList.innerHTML = `<div class="empty-state"><p class="empty-title">表示できる聖地がありません</p></div>`;
      } else {
        compactList.innerHTML = filtered
          .map(
            (s) => `
            <div class="compact-item" data-map-focus="${esc(s.id)}">
              <div>
                <strong>${esc(s.name)}</strong>
                <div class="helper-text" style="margin:0;">${esc(s.prefecture || "")} ${esc(s.city || "")}</div>
              </div>
              <button type="button" class="btn btn-secondary btn-sm" data-open-detail="${esc(s.id)}">詳細</button>
            </div>`
          )
          .join("");

        compactList.querySelectorAll("[data-map-focus]").forEach((row) => {
          row.addEventListener("click", (e) => {
            if (e.target.dataset.openDetail) return;
            const id = Number(row.dataset.mapFocus);
            const marker = state.markersById[id];
            if (marker && state.map) {
              state.map.setView(marker.getLatLng(), 15);
              marker.openPopup();
            }
          });
        });

        compactList.querySelectorAll("[data-open-detail]").forEach((btn) => {
          btn.addEventListener("click", () => openDetail(Number(btn.dataset.openDetail)));
        });
      }
    }
  }

  // 詳細ページ
  function openDetail(spotId) {
    const spot = state.spots.find((s) => s.id === spotId);
    if (!spot) return;

    const rec = window.SpotStorage.getRecord(spot.id);
    const thumb = spot.image_url
      ? `<img src="${esc(spot.image_url)}" alt="${esc(spot.name)}" class="spot-thumb">`
      : `<div class="spot-thumb">${esc(getCategoryIcon(spot.category))}</div>`;

    const mapsQuery =
      spot.lat && spot.lng
        ? `${spot.lat},${spot.lng}`
        : `${spot.name} ${spot.address || spot.prefecture || ""}`.trim();
    const fallbackMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}`;
    const googleMapsUrl =
      spot.google_maps_url && /^https?:\/\//i.test(spot.google_maps_url.trim())
        ? spot.google_maps_url.trim()
        : fallbackMapsUrl;

    const memberBadges = (spot.members || [])
      .map((m) => `<span class="badge badge-member">${esc(m)}</span>`)
      .join("");

    const detail = document.getElementById("detail-content");
    if (!detail) return;

    detail.innerHTML = `
      <div class="detail-card">
        ${thumb}
        <div class="detail-body">
          <div class="spot-meta">
            <span class="badge">${esc(getCategoryIcon(spot.category))} ${esc(spot.category)}</span>
            ${spot.business_status ? `<span class="badge">${esc(spot.business_status)}</span>` : ""}
            ${memberBadges}
          </div>
          <h1>${esc(spot.name)}</h1>

          <div class="detail-info-list">
            ${spot.address ? `<div class="detail-info-row"><strong>住所</strong>${esc(spot.address)}</div>` : ""}
            ${spot.reason ? `<div class="detail-info-row"><strong>聖地になった理由</strong>${esc(spot.reason)}</div>` : ""}
            ${spot.description ? `<div class="detail-info-row"><strong>詳細説明</strong>${esc(spot.description)}</div>` : ""}
          </div>

          <div class="detail-actions">
            <a href="${esc(googleMapsUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">Google Mapsで開く</a>
            ${spot.source_url ? `<a href="${esc(spot.source_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">根拠リンクを開く</a>` : ""}
          </div>

          <div class="record-box">
            <h3>あなたの巡礼記録（このブラウザに保存）</h3>
            <div class="record-toggles">
              <button type="button" class="toggle-btn ${rec.favorite ? "active" : ""}" data-toggle="favorite">⭐ お気に入り</button>
              <button type="button" class="toggle-btn ${rec.want ? "active" : ""}" data-toggle="want">💭 行きたい</button>
              <button type="button" class="toggle-btn ${rec.visited ? "active" : ""}" data-toggle="visited">✅ 巡礼済み</button>
            </div>
            <div class="form-stack">
              <label>
                訪問日
                <input type="date" id="detail-visit-date" value="${esc(rec.visitDate || "")}">
              </label>
              <label>
                自分用メモ
                <textarea id="detail-memo" rows="2" placeholder="感想やメモを残せます">${esc(rec.memo || "")}</textarea>
              </label>
              <button type="button" id="btn-save-record" class="btn btn-secondary btn-sm">メモと訪問日を保存</button>
            </div>
          </div>
        </div>
      </div>`;

    detail.querySelectorAll("[data-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.toggle;
        const current = window.SpotStorage.getRecord(spot.id);
        const nextVal = !current[key];
        window.SpotStorage.saveRecord(spot.id, { [key]: nextVal });
        btn.classList.toggle("active", nextVal);
        showToast(nextVal ? "記録に追加しました" : "記録から外しました");
      });
    });

    detail.querySelector("#btn-save-record")?.addEventListener("click", () => {
      const visitDate = detail.querySelector("#detail-visit-date").value;
      const memo = detail.querySelector("#detail-memo").value;
      window.SpotStorage.saveRecord(spot.id, { visitDate, memo });
      showToast("訪問日とメモを保存しました");
    });

    navigate("detail");
  }

  window.__openSpotDetail = openDetail;

  // マイページ
  function renderMypage() {
    const container = document.getElementById("mypage-list");
    if (!container) return;

    const allRecords = window.SpotStorage.getAll();
    const matched = state.spots.filter((s) => {
      const rec = allRecords[s.id];
      return rec && rec[state.mypageTab];
    });

    if (matched.length === 0) {
      const label =
        state.mypageTab === "favorite"
          ? "お気に入り"
          : state.mypageTab === "want"
          ? "行きたい場所"
          : "巡礼済みの場所";
      container.innerHTML = `
        <div class="empty-state">
          <p class="empty-title">${label}はまだありません</p>
          <p class="empty-desc">聖地の詳細ページからボタン1つで登録できます。</p>
        </div>`;
      return;
    }

    container.innerHTML = matched.map(buildSpotCard).join("");
    bindSpotCards(container);
  }

  // イベント登録
  function bindEvents() {
    document.querySelectorAll("[data-nav]").forEach((btn) => {
      btn.addEventListener("click", () => navigate(btn.dataset.nav));
    });

    document.getElementById("btn-back-from-detail")?.addEventListener("click", () => {
      navigate(state.previousView || "spots");
    });

    ["search-keyword", "filter-member", "filter-category", "filter-pref"].forEach((id) => {
      document.getElementById(id)?.addEventListener("input", renderSpotsList);
 document.getElementById(id)?.addEventListener("change", renderSpotsList);
    });

    document.getElementById("filter-reset")?.addEventListener("click", () => {
      document.getElementById("search-keyword").value = "";
      document.getElementById("filter-member").value = "";
      document.getElementById("filter-category").value = "";
      document.getElementById("filter-pref").value = "";
      renderSpotsList();
    });

    ["map-filter-member", "map-filter-category", "map-filter-pref"].forEach((id) => {
      document.getElementById(id)?.addEventListener("change", renderMap);
    });

    document.getElementById("map-filter-reset")?.addEventListener("click", () => {
      document.getElementById("map-filter-member").value = "";
      document.getElementById("map-filter-category").value = "";
      document.getElementById("map-filter-pref").value = "";
      renderMap();
    });

    document.querySelectorAll("[data-mypage-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.mypageTab = btn.dataset.mypageTab;
        document.querySelectorAll("[data-mypage-tab]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        renderMypage();
      });
    });
  }

  // 起動
  populateStaticSelects();
  renderMemberEntries();
  bindEvents();
  loadInitialData();

  const X_SPOT_SUBMISSION_URL =
  "https://x.com/hatoreto/status/2135630061403508910";

function initShareXButton() {
  const button = document.getElementById("btn-share-x");
  const note = document.getElementById("share-x-note");
  if (!button) return;

  const isConfigured =
    X_SPOT_SUBMISSION_URL.startsWith("https://") &&
    !X_SPOT_SUBMISSION_URL.includes("ここに投稿IDを入れる");

  if (!isConfigured) {
    button.disabled = true;
    if (note) {
      note.textContent = "募集ポストのURLを設定すると利用できます。";
    }
    return;
  }

  button.addEventListener("click", () => {
    window.open(X_SPOT_SUBMISSION_URL, "_blank", "noopener,noreferrer");
  });

  if (note) {
    note.textContent = "別タブで募集ポストが開きます。";
  }
}

initShareXButton();
})();