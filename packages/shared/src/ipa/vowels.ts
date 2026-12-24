import type { Pose } from "./articulation";
import { SPAN, TONGUE, glide, hold, pose } from "./frames";
import type { IpaSound } from "./sound";

const voiced = (jaw: number, lipGap: number, rounding: number, tongue: Pose["tongue"]) =>
  pose({ jaw, lipGap, rounding, tongue, voiced: true, air: 0.3 });

const vowel = (id: string, symbol: string, kind: string, target: Pose, examples: IpaSound["examples"], steps: readonly string[], tip: string): IpaSound => ({
  id, symbol, group: "vowel", kind, examples, steps, tip, keyAt: 0.5, frames: hold(target), span: SPAN.hold,
});

const diphthong = (id: string, symbol: string, from: Pose, to: Pose, examples: IpaSound["examples"], steps: readonly string[], tip: string): IpaSound => ({
  id, symbol, group: "diphthong", kind: "Nguyên âm đôi", examples, steps, tip, keyAt: 0.3, frames: glide(from, to), span: SPAN.glide,
});

export const VOWELS: readonly IpaSound[] = [
  vowel("i-long", "iː", "Nguyên âm dài", voiced(0.12, 0.22, -0.9, TONGUE.highFront), ["see", "green", "teacher"],
    ["Đầu lưỡi chạm nhẹ sau răng dưới, phần trước của lưỡi nâng cao gần vòm miệng.", "Kéo môi sang hai bên như đang cười và giữ âm thật dài."],
    "Giống “i” trong tiếng Việt nhưng căng hơn và dài hơn. Phân biệt sheep (con cừu) với ship (con tàu)."),
  vowel("i-short", "ɪ", "Nguyên âm ngắn", voiced(0.22, 0.3, -0.4, TONGUE.nearHighFront), ["sit", "ship", "big"],
    ["Nâng phần trước của lưỡi, thấp hơn /iː/ một chút.", "Môi và lưỡi thả lỏng, đọc ngắn rồi dừng."],
    "Nằm giữa “i” và “ê”. Đọc it khác eat: it ngắn và lỏng."),
  vowel("e", "ɛ", "Nguyên âm ngắn", voiced(0.45, 0.5, -0.3, TONGUE.midFront), ["bed", "head", "ten"],
    ["Hạ hàm vừa phải, phần trước của lưỡi ở lưng chừng.", "Môi hơi dẹt, đọc gọn."],
    "Giống “e” trong tiếng Việt. Phân biệt pen với pan."),
  vowel("ae", "æ", "Nguyên âm ngắn", voiced(0.75, 0.75, -0.6, TONGUE.lowFront), ["cat", "apple", "man"],
    ["Mở miệng rộng, hạ lưỡi xuống thấp ở phía trước.", "Kéo khóe môi sang hai bên khi đọc."],
    "Ở giữa “a” và “e”. Phân biệt bad (tệ) với bed (giường)."),
  vowel("a-long", "ɑː", "Nguyên âm dài", voiced(0.95, 0.9, 0, TONGUE.lowBack), ["father", "hot", "car"],
    ["Mở miệng thật rộng, lưỡi nằm thấp và lùi về sau.", "Giữ môi tự nhiên và kéo dài âm."],
    "Giống “a” khi bác sĩ bảo há miệng. Giọng Mỹ đọc hot bằng âm này."),
  vowel("o-long", "ɔː", "Nguyên âm dài", voiced(0.6, 0.55, 0.7, TONGUE.midBack), ["law", "saw", "daughter"],
    ["Lưỡi lùi về sau, phần sau nâng vừa.", "Tròn môi, mở khá rộng và kéo dài."],
    "Gần “o” tiếng Việt nhưng dài hơn. Nhiều người Mỹ đọc gần như /ɑː/."),
  vowel("u-short", "ʊ", "Nguyên âm ngắn", voiced(0.25, 0.3, 0.6, TONGUE.nearHighBack), ["book", "good", "foot"],
    ["Nâng phần sau của lưỡi, chưa sát vòm miệng.", "Tròn môi nhẹ, đọc ngắn."],
    "Nằm giữa “u” và “ư”. Phân biệt full (đầy) với fool (kẻ ngốc)."),
  vowel("u-long", "uː", "Nguyên âm dài", voiced(0.12, 0.2, 1, TONGUE.highBack), ["food", "blue", "two"],
    ["Nâng cao phần sau của lưỡi.", "Chu môi tròn về phía trước và kéo dài."],
    "Giống “u” trong tiếng Việt nhưng dài hơn."),
  vowel("uh", "ʌ", "Nguyên âm ngắn", voiced(0.55, 0.55, 0, TONGUE.openCentral), ["cup", "love", "bus"],
    ["Mở miệng vừa, lưỡi ở giữa và hơi thấp.", "Môi thả lỏng, bật âm ngắn."],
    "Gần “ă” hoặc “â” trong tiếng Việt. Phân biệt cup với cap."),
  vowel("schwa", "ə", "Âm lướt (không nhấn)", voiced(0.3, 0.35, 0, TONGUE.central), ["about", "banana", "sofa"],
    ["Để miệng và lưỡi nghỉ ở giữa.", "Phát tiếng rất nhẹ và ngắn."],
    "Âm hay gặp nhất, chỉ ở âm tiết không nhấn. Gần “ơ” đọc lướt."),
  vowel("er-stressed", "ɝ", "Nguyên âm có r (được nhấn)", voiced(0.3, 0.35, 0.4, TONGUE.retroflex), ["bird", "nurse", "work"],
    ["Cong đầu lưỡi lên và lùi ra sau, không chạm vòm miệng.", "Hơi tròn môi và kéo dài âm."],
    "Đọc “ơ” rồi giữ lưỡi cong. Đây là nét rõ của giọng Mỹ."),
  vowel("er", "ɚ", "Nguyên âm có r (không nhấn)", voiced(0.25, 0.3, 0.2, TONGUE.retroflex), ["teacher", "doctor", "mother"],
    ["Cong lưỡi nhẹ như /ɝ/.", "Đọc ngắn và nhẹ vì âm này không được nhấn."],
    "Thường ở đuôi -er, -or. Đừng bỏ mất âm r cuối."),
];

export const DIPHTHONGS: readonly IpaSound[] = [
  diphthong("ei", "eɪ", voiced(0.45, 0.5, -0.3, TONGUE.midFront), voiced(0.22, 0.3, -0.5, TONGUE.nearHighFront), ["day", "name", "eight"],
    ["Bắt đầu như “ê”.", "Trượt lên “i”, miệng khép bớt."],
    "Giống “ây” trong tiếng Việt. Đừng đọc thành “ê” đứng yên."),
  diphthong("ai", "aɪ", voiced(0.9, 0.85, 0, TONGUE.low), voiced(0.3, 0.35, -0.4, TONGUE.nearHighFront), ["my", "time", "five"],
    ["Bắt đầu với miệng mở rộng, lưỡi hạ thấp như đọc “a”.", "Trượt dần sang “i”: nâng lưỡi lên phía trước, miệng khép bớt."],
    "Gần giống “ai” trong tiếng Việt. Phần “a” dài và rõ, phần sau nhẹ hơn."),
  diphthong("oi", "ɔɪ", voiced(0.6, 0.55, 0.8, TONGUE.midBack), voiced(0.25, 0.3, -0.4, TONGUE.nearHighFront), ["boy", "coin", "toy"],
    ["Bắt đầu như “o”, môi tròn.", "Trượt sang “i”, môi chuyển dần sang dẹt."],
    "Giống “oi” trong tiếng Việt."),
  diphthong("au", "aʊ", voiced(0.9, 0.85, 0, TONGUE.low), voiced(0.25, 0.3, 0.7, TONGUE.nearHighBack), ["now", "house", "out"],
    ["Bắt đầu như “a”, miệng mở rộng.", "Nâng phần sau của lưỡi và tròn môi dần."],
    "Giống “ao” trong tiếng Việt."),
  diphthong("ou", "oʊ", voiced(0.45, 0.45, 0.6, TONGUE.highMidBack), voiced(0.2, 0.25, 0.9, TONGUE.nearHighBack), ["go", "home", "boat"],
    ["Bắt đầu như “ô”.", "Khép và chu môi thêm, trượt về “u”."],
    "Giống “âu” hơn là “ô” đứng yên."),
];
