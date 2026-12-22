export function hasValidCoords(spot) {
  return (
    typeof spot.lat === "number" &&
    typeof spot.lng === "number" &&
    Number.isFinite(spot.lat) &&
    Number.isFinite(spot.lng)
  );
}

export function getSpotBadge(spot) {
  if (spot.category === "ライブ会場" || spot.spot_type === "ライブ・コンサート会場") {
    return "🎤";
  }
  if (spot.category === "イベント関連" || spot.spot_type === "リリースイベント会場") {
    return "🎪";
  }
  if (spot.category === "撮影スポット" || spot.spot_type === "撮影・写真スポット") {
    return "📸";
  }
  if (spot.category === "ミュージックビデオ関連") {
    return "🎬";
  }
  if (spot.category === "カフェ") {
    return "☕";
  }
  if (spot.category === "飲食店") {
    return "🍽️";
  }
  if (spot.category === "ショップ") {
    return "🛍️";
  }
  return "📍";
}

export function renderMapPins(map, spots, onSelectSpot) {
  const markers = [];
  spots
    .filter((spot) => spot.is_published !== false && hasValidCoords(spot))
    .forEach((spot) => {
      const marker = L.marker([spot.lat, spot.lng]).addTo(map);
      marker.bindPopup(
        `<strong>${getSpotBadge(spot)} ${spot.name}</strong><br><span>${spot.category}</span>`
      );
      marker.on("click", () => onSelectSpot?.(spot));
      markers.push(marker);
    });
  return markers;
}

export function buildDetailMeta(spot) {
  const mapsHref =
    spot.google_maps_url ||
    (hasValidCoords(spot)
      ? `https://www.google.com/maps/search/?api=1&query=${spot.lat},${spot.lng}`
      : null);

  return {
    badge: getSpotBadge(spot),
    statusLabel: spot.verification_status || (spot.is_published ? "確認済み" : "要確認"),
    spotTypeLabel: spot.spot_type || spot.category,
    sourceHref: spot.source_url || null,
    sourceTimestamp: spot.source_timestamp || null,
    mapsHref
  };
}