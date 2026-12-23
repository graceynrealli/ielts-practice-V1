# Việc: Lật thẻ nhiều chặng

Một nhánh `feature/feat-019-latthe-stages`, mỗi việc một commit.

- LT01 shared: luật ván (chặng, giờ, điểm, sao, XP) và engine, có test.
- LT02 api: chia nhiều bàn, nhận số cặp, tính XP; test e2e.
- LT03 web: màn chơi mới theo mock, âm thanh, rung.
- LT04 mobile: tab Game, màn Lật thẻ, gọi API.
- LT05 kiểu bàn: `MemoryStyle` (shared), bảng `game_config` (migration `0009_game_config`), quyền `game.manage`, `GET/PUT /admin/game-config/memory`, trang `/admin/games`, bốn kiểu trên web và app.
