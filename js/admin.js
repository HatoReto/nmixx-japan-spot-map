// NMIXX JAPAN SPOT MAP 管理者画面処理（JSON編集・書き出し専用 / HatoReto）
(function () {
  const { MEMBERS, CATEGORIES } = window.APP_CONFIG;

  const state = {
    spots: [],
    editingId: null
  };

  function esc(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function setMsg(id, text, isError = false) {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = text;
    el.style.color = isError ? "#b91c1c" : "#2f89b8";
  }

  function isSafeHttpUrl(url) {
    if (!url) return true;
    return /^https?:\/\//i.test(url.trim());
  }

  function initFormControls() {
    const catSelect = document.getElementById("spot-category");
    if (catSelect) {
      catSelect.innerHTML = CATEGORIES.map(
        (c) => `<option value="${esc(c.id)}">${esc(c.icon)} ${esc(c.label)}</option>`
      ).join("");
    }

    const memberBox = document.getElementById("spot-members-checkboxes");
    if (memberBox) {
      memberBox.innerHTML = MEMBERS.map(
        (m) => `
        <label class="checkbox-inline">
          <input type="checkbox" name="spotMember" value="${esc(m.id)}">
          ${esc(m.emoji)} ${esc(m.name)}
        </label>`
      ).join("");
    }
  }

  function getSelectedMembers() {
    return [...document.querySelectorAll('input[name="spotMember"]:checked')].map((el) => el.value);
  }

  function setSelectedMembers(members) {
    const set = new Set(members || []);
    document.querySelectorAll('input[name="spotMember"]').forEach((el) => {
      el.checked = set.has(el.value);
    });
  }

  function readFormPayload() {
    const latRaw = document.getElementById("spot-lat").value.trim();
    const lngRaw = document.getElementById("spot-lng").value.trim();
    const lat = latRaw === "" ? null : Number(latRaw);
    const lng = lngRaw === "" ? null : Number(lngRaw);

    const existing = state.editingId ? state.spots.find((s) => s.id === state.editingId) : null;
    const nowIso = new Date().toISOString();

    return {
      id: existing ? existing.id : Date.now(),
      name: document.getElementById("spot-name").value.trim(),
      category: document.getElementById("spot-category").value,
      business_status: document.getElementById("spot-status").value,
      prefecture: document.getElementById("spot-pref").value.trim() || null,
      city: document.getElementById("spot-city").value.trim() || null,
      address: document.getElementById("spot-address").value.trim() || null,
      lat: latRaw === "" || Number.isNaN(lat) ? null : lat,
      lng: lngRaw === "" || Number.isNaN(lng) ? null : lng,
      members: getSelectedMembers(),
      reason: document.getElementById("spot-reason").value.trim() || null,
      description: document.getElementById("spot-description").value.trim() || null,
      source_url: document.getElementById("spot-source-url").value.trim() || null,
      google_maps_url: document.getElementById("spot-maps-url").value.trim() || null,
      image_url: document.getElementById("spot-image-url").value.trim() || null,
      is_published: document.getElementById("spot-published").checked,
      created_at: existing?.created_at || nowIso,
      updated_at: nowIso
    };
  }

  function renderPreview() {
    const box = document.getElementById("spot-preview");
    if (!box) return;

    const p = readFormPayload();
    const membersText = (p.members || []).length ? p.members.join(" / ") : "未選択";
    const locText = [p.prefecture, p.city, p.address].filter(Boolean).join(" ") || "未設定";

    box.innerHTML = `
      <div class="preview-card">
        <div class="spot-meta">
          <span class="badge">${esc(p.category)}</span>
          <span class="badge">${esc(p.business_status)}</span>
          <span class="badge">${p.is_published ? "公開対象" : "非公開"}</span>
        </div>
        <h3>${esc(p.name || "（スポット名未入力）")}</h3>
        <p><strong>関連メンバー：</strong>${esc(membersText)}</p>
        <p><strong>場所：</strong>${esc(locText)}</p>
        ${p.reason ? `<p><strong>理由：</strong>${esc(p.reason)}</p>` : ""}
        ${p.source_url ? `<p><strong>根拠URL：</strong>${esc(p.source_url)}</p>` : ""}
        ${p.google_maps_url ? `<p><strong>Google Maps URL：</strong>${esc(p.google_maps_url)}</p>` : ""}
      </div>`;
  }

  function resetSpotForm() {
    state.editingId = null;
    document.getElementById("spot-form").reset();
    document.getElementById("spot-id").value = "";
    document.getElementById("spot-published").checked = true;
    document.getElementById("form-heading").textContent = "新しい聖地を追加";
    document.getElementById("btn-save-spot").textContent = "入力内容を確認して反映";
    document.getElementById("btn-cancel-edit").classList.add("hidden");
    renderPreview();
  }

  function fillSpotForm(spot) {
    state.editingId = spot.id;
    document.getElementById("spot-id").value = spot.id;
    document.getElementById("spot-name").value = spot.name || "";
    document.getElementById("spot-category").value = spot.category || CATEGORIES[0].id;
    document.getElementById("spot-status").value = spot.business_status || "営業中";
    document.getElementById("spot-pref").value = spot.prefecture || "";
    document.getElementById("spot-city").value = spot.city || "";
    document.getElementById("spot-address").value = spot.address || "";
    document.getElementById("spot-lat").value = spot.lat ?? "";
    document.getElementById("spot-lng").value = spot.lng ?? "";
    setSelectedMembers(spot.members || []);
    document.getElementById("spot-reason").value = spot.reason || "";
    document.getElementById("spot-description").value = spot.description || "";
    document.getElementById("spot-source-url").value = spot.source_url || "";
    document.getElementById("spot-maps-url").value = spot.google_maps_url || "";
    document.getElementById("spot-image-url").value = spot.image_url || "";
    document.getElementById("spot-published").checked = spot.is_published !== false;

    document.getElementById("form-heading").textContent = `聖地を編集：${spot.name}`;
    document.getElementById("btn-save-spot").textContent = "変更内容を確認して反映";
    document.getElementById("btn-cancel-edit").classList.remove("hidden");
    renderPreview();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderAdminSpots() {
    const list = document.getElementById("admin-spots-list");
    const countEl = document.getElementById("admin-spots-count");
    if (countEl) countEl.textContent = String(state.spots.length);
    if (!list) return;

    if (state.spots.length === 0) {
      list.innerHTML = `<div class="empty-state"><p class="empty-title">まだ聖地が登録されていません</p></div>`;
      return;
    }

    list.innerHTML = state.spots
      .map(
        (spot) => `
        <div class="admin-spot-item">
          <div>
            <strong>${esc(spot.name)}</strong>
            <div class="helper-text" style="margin:2px 0 0;">
              ${esc(spot.category)} / ${esc(spot.prefecture || "都道府県未設定")} /
              ${spot.is_published !== false ? "公開対象" : "非公開"}
            </div>
          </div>
          <div style="display:flex;gap:6px;">
            <button type="button" class="btn btn-secondary btn-sm" data-edit-id="${esc(spot.id)}">編集</button>
            <button type="button" class="btn btn-danger btn-sm" data-del-id="${esc(spot.id)}">削除</button>
          </div>
        </div>`
      )
      .join("");

    list.querySelectorAll("[data-edit-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = Number(btn.dataset.editId);
        const target = state.spots.find((s) => Number(s.id) === id);
        if (target) fillSpotForm(target);
      });
    });

    list.querySelectorAll("[data-del-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = Number(btn.dataset.delId);
        const target = state.spots.find((s) => Number(s.id) === id);
        const name = target ? target.name : "この聖地";
        if (!window.confirm(`「${name}」を編集中のリストから削除しますか？`)) return;

        state.spots = state.spots.filter((s) => Number(s.id) !== id);
        if (Number(state.editingId) === id) resetSpotForm();
        renderAdminSpots();
        setMsg("spot-form-message", `「${name}」を削除しました。反映するには spots.json をダウンロードしてください。`);
      });
    });
  }

  // JSON形式チェック（不正な場合は上書きしない）
  function validateAndApplyJsonText(rawText, sourceLabel) {
    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      setMsg("json-io-message", `${sourceLabel}のJSON形式が正しくないため、現在のデータは上書きされませんでした。`, true);
      return;
    }

        if (!Array.isArray(parsed)) {
      setMsg("json-io-message", `${sourceLabel}は配列（[]）形式ではないため、現在のデータは上書きされませんでした。`, true);
      return;
    }

    const valid = parsed.every((item) => item && typeof item === "object" && typeof item.name === "string");
    if (!valid) {
      setMsg("json-io-message", `${sourceLabel}に必要な項目（nameなど）が不足しているため、上書きを中止しました。`, true);
      return;
    }

    state.spots = parsed;
    resetSpotForm();
    renderAdminSpots();
    setMsg("json-io-message", `${sourceLabel}を読み込みました（${parsed.length}件）。`);
  }

  async function loadRemoteJson() {
    const path = window.APP_CONFIG?.SPOTS_JSON_PATH || "data/spots.json";
    setMsg("json-io-message", "現在の data/spots.json を読み込み中...");
    try {
      const res = await fetch(path, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      validateAndApplyJsonText(text, "現在の data/spots.json");
    } catch {
      setMsg("json-io-message", "data/spots.json の読み込みに失敗しました。ローカル開きの場合は「JSONファイルを選択」をお試しください。", true);
    }
  }

  function downloadJson() {
    const jsonText = JSON.stringify(state.spots, null, 2);
    const blob = new Blob([jsonText], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "spots.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setMsg("json-io-message", `spots.json（${state.spots.length}件）をダウンロードしました。GitHubの data/spots.json にアップロードしてください。`);
  }

  function bindEvents() {
    document.getElementById("btn-load-remote-json")?.addEventListener("click", loadRemoteJson);
    document.getElementById("btn-download-json")?.addEventListener("click", downloadJson);
    document.getElementById("btn-download-json-sub")?.addEventListener("click", downloadJson);

    document.getElementById("input-json-file")?.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        validateAndApplyJsonText(String(reader.result || ""), file.name);
        e.target.value = "";
      };
      reader.onerror = () => {
        setMsg("json-io-message", "ファイルの読み込みに失敗しました。", true);
        e.target.value = "";
      };
      reader.readAsText(file, "utf-8");
    });

    document.getElementById("spot-form")?.addEventListener("input", renderPreview);
    document.getElementById("spot-form")?.addEventListener("change", renderPreview);

    document.getElementById("spot-form")?.addEventListener("submit", (e) => {
      e.preventDefault();

      const latRaw = document.getElementById("spot-lat").value.trim();
      const lngRaw = document.getElementById("spot-lng").value.trim();
      if ((latRaw !== "" && Number.isNaN(Number(latRaw))) || (lngRaw !== "" && Number.isNaN(Number(lngRaw)))) {
        setMsg("spot-form-message", "緯度・経度は正しい数値で入力してください。", true);
        return;
      }

      const payload = readFormPayload();
      if (!payload.name) {
        setMsg("spot-form-message", "スポット名を入力してください。", true);
        return;
      }

      if (!isSafeHttpUrl(payload.source_url) || !isSafeHttpUrl(payload.google_maps_url) || !isSafeHttpUrl(payload.image_url)) {
        setMsg("spot-form-message", "URLは http:// または https:// から始まる形式で入力してください。", true);
        return;
      }

      const actionLabel = state.editingId ? "更新" : "追加";
      const confirmMsg =
        `以下の内容で聖地を${actionLabel}しますか？\n\n` +
        `・スポット名：${payload.name}\n` +
        `・カテゴリー：${payload.category}\n` +
        `・場所：${[payload.prefecture, payload.city, payload.address].filter(Boolean).join(" ") || "未設定"}\n` +
        `・関連メンバー：${(payload.members || []).join(", ") || "未選択"}`;

      if (!window.confirm(confirmMsg)) return;

      if (state.editingId) {
        state.spots = state.spots.map((s) => (Number(s.id) === Number(state.editingId) ? payload : s));
        setMsg("spot-form-message", "編集内容を反映しました。公開するには spots.json をダウンロードしてください。");
      } else {
        state.spots = [payload, ...state.spots];
        setMsg("spot-form-message", "新しい聖地を追加しました。公開するには spots.json をダウンロードしてください。");
      }

      resetSpotForm();
      renderAdminSpots();
    });

    document.getElementById("btn-cancel-edit")?.addEventListener("click", () => {
      resetSpotForm();
      setMsg("spot-form-message", "編集をキャンセルしました。");
    });
  }

  initFormControls();
  bindEvents();
  renderAdminSpots();
  renderPreview();
  loadRemoteJson();
})();
