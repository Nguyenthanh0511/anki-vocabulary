// Minimal AnkiConnect client (API version 6).

// Set on errors where AnkiConnect could not be reached at all (Anki closed / not installed),
// so callers can queue the card instead of failing.
const ANKI_UNREACHABLE = "ANKI_UNREACHABLE";

async function ankiInvoke(ankiUrl, action, params = {}) {
  let res;
  try {
    res = await fetch(ankiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, version: 6, params })
    });
  } catch (e) {
    const err = new Error(
      "Không kết nối được AnkiConnect. Anki đã mở chưa? Đã cài add-on AnkiConnect (2055492159) chưa?"
    );
    err.code = ANKI_UNREACHABLE;
    throw err;
  }
  if (res.status === 403) {
    throw new Error(
      "AnkiConnect trả HTTP 403: chưa thêm origin của extension vào webCorsOriginList. Xem trang Options."
    );
  }
  if (!res.ok) throw new Error(`AnkiConnect lỗi HTTP ${res.status}`);
  const data = await res.json();
  if (data.error) throw new Error(`AnkiConnect: ${data.error}`);
  return data.result;
}
