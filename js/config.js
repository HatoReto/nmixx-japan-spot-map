// NMIXX JAPAN SPOT MAP 設定ファイル
// ※ 秘密情報・トークン・APIキーは絶対に記載しないでください。

window.APP_CONFIG = {
  // 公開する聖地データのJSONファイルパス（GitHub Pagesの相対パス）
  SPOTS_JSON_PATH: "data/spots.json",

  // X（旧Twitter）の聖地情報募集ポストURL（未設定の場合は空欄のままにします）
  DEFAULT_X_POST_URL: "https://x.com/HatoReto/status/1234567890123456789",

  MEMBERS: [
    { id: "LILY", name: "LILY", color: "#E8F4FA", emoji: "🐨" },
    { id: "HAEWON", name: "HAEWON", color: "#F2F8FD", emoji: "🐻‍❄️" },
    { id: "SULLYOON", name: "SULLYOON", color: "#FBEAF2", emoji: "🐰" },
    { id: "BAE", name: "BAE", color: "#FFF5DB", emoji: "🐥" },
    { id: "JIWOO", name: "JIWOO", color: "#FCECEF", emoji: "🐶" },
    { id: "KYUJIN", name: "KYUJIN", color: "#EFEAFD", emoji: "🐱" }
  ],

  CATEGORIES: [
    { id: "カフェ", label: "カフェ", icon: "☕" },
    { id: "飲食店", label: "飲食店", icon: "🍽️" },
    { id: "ショップ", label: "ショップ", icon: "🛍️" },
    { id: "撮影スポット", label: "撮影スポット", icon: "📸" },
    { id: "ミュージックビデオ関連", label: "ミュージックビデオ関連", icon: "🎬" },
    { id: "イベント関連", label: "イベント関連", icon: "✨" },
    { id: "ライブ会場", label: "ライブ会場", icon: "🎤" },
    { id: "雑誌・撮影関連", label: "雑誌・撮影関連", icon: "📖" },
    { id: "その他", label: "その他", icon: "📍" }
  ]
};
