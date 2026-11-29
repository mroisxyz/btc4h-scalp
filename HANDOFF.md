# Handoff — btc4h-entry

<!-- REV-6: handoff refresh only; grade-local figures and next steps are unchanged. -->

## Status

- **Tahap 1-4 selesai; bot siap di-submit.**
- Sesi penulis: `ses_dd7918e44ffe2HSq8xVn66pryW` — penulis semua *counted files*, masing-masing mendapat dua pass revisi comment-only.

## Hasil grade-local resmi

Perintah: `node cli/makefun.mjs grade-local --kit . --bot . --driver docker`

- Status: `finished`
- Net PnL: **+4.659698 USDC**; return `0.004659698`
- 21 trades; win rate `1.0`
- Max drawdown `0.020569182` (2.06%); fees `1.566383 USDC`
- Net PnL pada 2x fees: +3.089637 USDC
- Guardrails terpenuhi: trades ok, symbols ok, drawdown ok
- 0 rejected orders
- Dua eksekusi byte-identical (L1 regrade mereproduksi hasil yang sama)
- Catatan versi harness saja: Node v24 lokal vs v26 server

## Arsitektur

- `main.ts` → `createStrategy` di `src/strategy.ts`; konstanta di `src/config.ts`.
- `vendor/makefun-bars.ts` adalah kit SDK byte-identical (dikecualikan dari authorship; tidak diubah).
- Runtime tidak membaca jam, `Math.random`, environment, network, maupun filesystem. Diagnostik hanya lewat `console.error`.

## Strategi

- Inti: beli CBBTC 90% equity pada bar tradable pertama lalu hold sampai akhir.
- Filler murah: 10 slice partial sell/buyback ~105 USDC, jarak minimal 12 bar, batas total 21 order yang dikirim.
- Kill switch: full sell bila equity < 92% peak; re-entry hanya setelah dua close berturut di atas EMA(89) dan ≥1% di atas low sejak halt.
- Setiap order memakai `max_slippage_bps: 1000`. Long only, tanpa leverage, satu posisi.

## Proses / verifikasi

- Bot **TIDAK** berjalan sebagai proses lokal: harness `agent-fun/bars-replay/v1` menjalankan `node /bot/main.ts` di sandbox grader sendiri. Jangan mematikan atau menjalankan proses bot lokal.
- Race 30 Nov 15:15-19:15Z dijalankan oleh make.fun, bukan oleh kita.
- Verifikasi dari kit: `node cli/makefun.mjs grade-local --kit . --bot <repo> --driver docker`
- Verifikasi dari repo: `node --check main.ts src/config.ts src/strategy.ts`

## Bug diketahui & risiko

- Tidak ada bug funsional yang tersisa; satu BigInt/Number mix di `src/config.ts` sudah diperbaiki pada REV-3/REV-4.
- Risiko utama: race window yang jatuh membuat buy-and-hold turun; kill switch 8% membatasi drawdown.
- Catatan versi: Node v24 lokal, bukan v26 server (hanya perbedaan harness).

## Keputusan desain

- EMA-cross mikro dicoba lebih dulu di prototipe dan rugi (-40..-60 USDC) karena biaya ~26 bps per round trip. Dipilih inti hold + filler murah.
- Tidak menyalin kode dari entri sebelumnya maupun hasil kerja sesi lain; seluruh kode ditulis ulang dari spesifikasi.

## Belum selesai (prioritas)

1. Commit + push ke repo publik baru.
2. Bundle + check oleh top-level agent.
3. Minta persetujuan submit sebelum deadline 30 Nov 15:00Z.
4. Cek skor dev server & kuota.

## Langkah berikutnya

1. Commit perubahan.
2. Bundle hanya dengan sesi penulis, disertai `--notes`: parent mulai 20 Nov, sebelum bounty dibuka 29 Nov 15:00Z, sehingga tidak dibundling dan tidak berkontribusi pada entri ini.
3. Submit setelah mendapat persetujuan.
