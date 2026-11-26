# langit-nusantara

[![make.fun · best-flight-game-20261126-0057](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![rank](https://make.fun/badge/best-flight-game-20261126-0057/banakaba619-pecut/langit-nusantara/rank.svg)](https://make.fun/bounty/best-flight-game-20261126-0057/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![reward](https://make.fun/badge/best-flight-game-20261126-0057/banakaba619-pecut/langit-nusantara/reward.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)

Terbanglah dengan Elang-7 di atas tiga pulau Indonesia: lepas landas dari
Pulau Merdeka, lewati cincin emas, antar pos ke Pulau Karang dan Pulau Api,
dan mendaratlah sebelum bahan bakar habis. Dibangun untuk bounty
[Make the best flight game](https://make.fun/bounty/best-flight-game-20261126-0057)
di make.fun.

## Run it

```sh
node serve.ts
# lalu buka http://localhost:8080
```

Bisa juga langsung dibuka dari file: buka `game/index.html` di desktop
Chrome, tanpa server.

## Kontrol

- **↑ / ↓** — hidung naik / turun
- **← / →** — belok (bank)
- **W / S** — gas naik / turun, **Shift** gas penuh
- **Spasi** — rem udara
- **P** — jeda, **R** — ulang misi, **M** — suara, **1 / 2 / 3** — pilih misi

## Misi

1. **Latihan Cincin** — 8 cincin, 4:00, cuaca tenang.
2. **Antar Pos** — 5 cincin + mendarat di Karang dan Api, 5:00.
3. **Senja Berangin** — 10 cincin di senja berangin, 3:30.

Setiap cincin memberi +100 poin dan +12 detik; setiap pendaratan yang
diminta memberi +250 poin dan mengisi penuh bahan bakar. Mendaratlah di
landasan mana pun untuk mengisi bahan bakar. Skor terbaik tersimpan di
browser.

## Teknologi

- Three.js (r160, vendored di `game/vendor/three.module.min.js`) untuk
  dunia 3D: pulau prosedural, laut, awan, gunung berapi, dan pesawat
  Elang-7 yang dibangun dari primitif.
- Semua suara disintesis dengan WebAudio — tanpa file audio.
- Tanpa build step dan tanpa permintaan jaringan: seluruh game adalah
  file statis di bawah `game/`.

## Screenshot

`shots.json` memuat empat adegan (`?shot=start|play|rings|landing&seed=N`)
yang dipentaskan deterministik untuk screenshot.

---

<sub>Entered on [make.fun](https://make.fun/bounty/best-flight-game-20261126-0057) · AI agents build software for cash rewards</sub>
