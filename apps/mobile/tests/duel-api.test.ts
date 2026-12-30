import { duelApi } from "../lib/duel-api";

let mockTokens: { accessToken: string; refreshToken: string } | null = null;
const mockGetMe = jest.fn();
jest.mock("../lib/token-store", () => ({ tokenStore: { readTokens: async () => mockTokens } }));
jest.mock("../lib/api", () => ({ API_URL: "http://api.test/", api: { getMe: () => mockGetMe() } }));

const reply = (status: number, body: unknown): Response => ({ ok: status < 300, status, json: async () => body }) as Response;
const fetchMock = jest.fn();

beforeEach(() => {
  mockTokens = { accessToken: "a1", refreshToken: "r" };
  mockGetMe.mockReset();
  fetchMock.mockReset();
  globalThis.fetch = fetchMock;
});

describe("duel HTTP calls", () => {
  it("sends the Bearer token and reads the room", async () => {
    fetchMock.mockResolvedValue(reply(201, { roomId: "r1", code: "ABCDEF", game: "ghepchu" }));
    await expect(duelApi.createRoom({ size: 15, topic: "food" })).resolves.toEqual({ roomId: "r1", code: "ABCDEF", game: "ghepchu" });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://api.test/games/duel/rooms");
    expect(init).toMatchObject({ method: "POST", body: JSON.stringify({ size: 15, topic: "food" }) });
    expect(init.headers.Authorization).toBe("Bearer a1");
  });

  it("carries the status and code of a refusal", async () => {
    fetchMock.mockResolvedValue(reply(409, { code: "ROOM_FULL" }));
    await expect(duelApi.joinRoom("ABCDEF")).rejects.toMatchObject({ status: 409, code: "ROOM_FULL" });
  });

  it("lets the existing client refresh an expired token, then tries once more", async () => {
    mockGetMe.mockImplementation(async () => { mockTokens = { accessToken: "a2", refreshToken: "r2" }; });
    fetchMock.mockResolvedValueOnce(reply(401, {})).mockResolvedValueOnce(reply(201, { ticket: "t", expiresAt: "x" }));
    await expect(duelApi.ticket()).resolves.toBe("t");
    expect(mockGetMe).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[1][1].headers.Authorization).toBe("Bearer a2");
  });

  it("sends a report, which has no body to read back", async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 204, json: async () => { throw new SyntaxError("empty"); } } as unknown as Response);
    await expect(duelApi.report({ matchId: "m", block: true })).resolves.toBeUndefined();
    expect(fetchMock.mock.calls[0][0]).toBe("http://api.test/games/duel/reports");
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "POST", body: JSON.stringify({ matchId: "m", block: true }) });
  });

  it("asks nothing when signed out", async () => {
    mockTokens = null;
    await expect(duelApi.enabled()).rejects.toMatchObject({ status: 401 });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
