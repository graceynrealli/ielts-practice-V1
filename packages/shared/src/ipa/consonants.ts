import type { Frame, Pose } from "./articulation";
import { SPAN, TONGUE, glide, hold, pose, stop } from "./frames";
import type { IpaSound } from "./sound";

const consonant = (id: string, symbol: string, frames: Frame[], keyAt: number, span: keyof typeof SPAN, examples: IpaSound["examples"], steps: readonly string[], tip: string): IpaSound => ({
  id, symbol, group: "consonant", kind: frames.some((f) => f.pose.voiced) ? "Phụ âm hữu thanh" : "Phụ âm vô thanh", examples, steps, tip, keyAt, frames, span: SPAN[span],
});

/** A stop: closed with no air, then released. `voiced` covers both moments. */
const plosive = (closed: Partial<Pose>, released: Partial<Pose>, voiced: boolean) =>
  stop(pose({ jaw: 0.1, ...closed, voiced, air: 0 }), pose({ jaw: 0.35, lipGap: 0.45, ...released, voiced, air: voiced ? 0.45 : 1 }));

const LIPS_SHUT = { lipGap: 0 };
const TIP_UP = { tongue: TONGUE.alveolar, lipGap: 0.3 };
const BACK_UP = { tongue: TONGUE.velar, lipGap: 0.35 };
const PALATE_SHUT = { tongue: TONGUE.postAlveolarClosed, lipGap: 0.3, rounding: 0.6 };

const friction = (change: Partial<Pose>, voiced: boolean) => pose({ jaw: 0.12, lipGap: 0.3, ...change, voiced, air: voiced ? 0.55 : 0.85 });
const TEETH_LIP = { lipGap: 0.35, lipTuck: 1, jaw: 0.18 };
const TEETH_TONGUE = { tongue: TONGUE.betweenTeeth, jaw: 0.2 };
const HISS = { tongue: TONGUE.nearAlveolar, rounding: -0.5 };
const HUSH = { tongue: TONGUE.postAlveolar, rounding: 0.7 };

const affricate = (voiced: boolean): Frame[] => [
  { at: 0, pose: pose({}) },
  { at: 0.2, pose: pose({ jaw: 0.1, ...PALATE_SHUT, voiced }) },
  { at: 0.45, pose: pose({ jaw: 0.1, ...PALATE_SHUT, voiced }) },
  { at: 0.58, pose: friction(HUSH, voiced) },
  { at: 0.82, pose: friction(HUSH, voiced) },
  { at: 1, pose: pose({}) },
];

const nasal = (change: Partial<Pose>) => hold(pose({ jaw: 0.15, ...change, velum: 1, voiced: true, air: 0.7 }));

export const CONSONANTS: readonly IpaSound[] = [
  consonant("p", "p", plosive(LIPS_SHUT, { lipGap: 0.5 }, false), 0.35, "stop", ["pen", "happy", "stop"],
    ["Mím hai môi lại để giữ hơi.", "Bật môi mở ra, một luồng hơi mạnh thoát ra. Cổ họng không rung."],
    "Để tờ giấy trước miệng: đọc pen đúng thì tờ giấy bay. Âm “p” tiếng Việt không bật hơi như vậy."),
  consonant("b", "b", plosive(LIPS_SHUT, { lipGap: 0.5 }, true), 0.35, "stop", ["bad", "baby", "job"],
    ["Mím hai môi, cổ họng bắt đầu rung.", "Mở môi nhẹ, không bật hơi mạnh."],
    "Gần “b” tiếng Việt. Ở cuối từ (job) vẫn phải khép môi."),
  consonant("t", "t", plosive(TIP_UP, {}, false), 0.35, "stop", ["tea", "ten", "cat"],
    ["Đặt đầu lưỡi lên lợi sau răng trên, không chạm vào răng.", "Bật lưỡi xuống và đẩy hơi ra."],
    "Khác “t” tiếng Việt ở chỗ có bật hơi, gần với “th” hơn."),
  consonant("d", "d", plosive(TIP_UP, {}, true), 0.35, "stop", ["day", "door", "red"],
    ["Đặt đầu lưỡi lên lợi sau răng trên.", "Rung cổ họng rồi hạ lưỡi xuống."],
    "Giống “đ” tiếng Việt, không phải “d” đọc như “z”."),
  consonant("k", "k", plosive(BACK_UP, {}, false), 0.35, "stop", ["key", "car", "book"],
    ["Nâng phần sau của lưỡi chạm ngạc mềm.", "Hạ lưỡi và bật hơi ra."],
    "Giống “k” tiếng Việt nhưng có bật hơi. Ở cuối từ đừng nuốt mất."),
  consonant("g", "ɡ", plosive(BACK_UP, {}, true), 0.35, "stop", ["go", "get", "big"],
    ["Nâng phần sau của lưỡi chạm ngạc mềm.", "Rung cổ họng rồi nhả lưỡi ra."],
    "Gần “g” trong “ga” nhưng chặn hẳn hơi trước khi nhả."),
  consonant("ch", "tʃ", affricate(false), 0.35, "affricate", ["chair", "teacher", "watch"],
    ["Ép phần trước của lưỡi vào sau lợi trên, môi hơi chu.", "Nhả ra thành tiếng xát, không rung cổ họng."],
    "Mạnh hơn “ch” tiếng Việt, môi chu ra."),
  consonant("j", "dʒ", affricate(true), 0.35, "affricate", ["job", "orange", "bridge"],
    ["Đặt lưỡi và môi như /tʃ/.", "Rung cổ họng khi nhả ra."],
    "Là /tʃ/ có rung. Phân biệt cheap với jeep."),
  consonant("f", "f", hold(friction(TEETH_LIP, false)), 0.5, "hold", ["fish", "coffee", "leaf"],
    ["Đặt môi dưới chạm nhẹ răng trên.", "Thổi hơi qua khe, không rung cổ họng."],
    "Giống “ph” tiếng Việt. Ở cuối từ vẫn phải thổi hơi."),
  consonant("v", "v", hold(friction(TEETH_LIP, true)), 0.5, "hold", ["very", "seven", "five"],
    ["Đặt môi dưới chạm nhẹ răng trên.", "Đẩy hơi qua và rung cổ họng."],
    "Giống “v” tiếng Việt. Đừng bỏ âm v ở cuối five."),
  consonant("th", "θ", hold(friction(TEETH_TONGUE, false)), 0.5, "hold", ["think", "thank", "three"],
    ["Đặt đầu lưỡi nhẹ giữa hai hàm răng.", "Thổi hơi qua khe giữa lưỡi và răng trên. Cổ họng không rung."],
    "Tiếng Việt không có âm này. Đừng đọc thành “th” hay “t”: think khác tink."),
  consonant("dh", "ð", hold(friction(TEETH_TONGUE, true)), 0.5, "hold", ["this", "they", "mother"],
    ["Đặt đầu lưỡi giữa hai hàm răng như /θ/.", "Đẩy hơi nhẹ và rung cổ họng."],
    "Đừng đọc this thành “dít”: lưỡi phải ra giữa hai răng."),
  consonant("s", "s", hold(friction(HISS, false)), 0.5, "hold", ["see", "sister", "bus"],
    ["Đưa đầu lưỡi sát lợi trên, chừa một khe hẹp.", "Thổi hơi thành tiếng “xì”, không rung."],
    "Giống “x” tiếng Việt. Nhớ đọc âm s cuối từ."),
  consonant("z", "z", hold(friction(HISS, true)), 0.5, "hold", ["music", "easy", "bees"],
    ["Đặt lưỡi như /s/.", "Rung cổ họng, nghe như tiếng ong."],
    "Gần “d” giọng miền Bắc. Đuôi -s sau âm rung thường đọc là /z/."),
  consonant("sh", "ʃ", hold(friction(HUSH, false)), 0.5, "hold", ["she", "ship", "fish"],
    ["Nâng phần trước của lưỡi ra sau lợi một chút.", "Chu môi tròn và thổi hơi."],
    "Giống tiếng “suỵt” khi bảo người khác im lặng. Khác /s/: see và she."),
  consonant("zh", "ʒ", hold(friction(HUSH, true)), 0.5, "hold", ["vision", "television", "usually"],
    ["Đặt lưỡi và môi như /ʃ/.", "Rung cổ họng khi thổi."],
    "Gần “gi” đọc cong lưỡi và chu môi. Ít khi đứng đầu từ."),
  consonant("h", "h", hold(pose({ jaw: 0.5, lipGap: 0.55, tongue: TONGUE.central, air: 0.8 })), 0.5, "hold", ["hot", "house", "behind"],
    ["Mở miệng tự nhiên, lưỡi để yên.", "Thở ra nhẹ từ cổ họng, không rung."],
    "Giống “h” tiếng Việt."),
  consonant("m", "m", nasal({ lipGap: 0 }), 0.5, "hold", ["man", "summer", "home"],
    ["Mím hai môi lại.", "Rung cổ họng, để hơi đi ra đằng mũi."],
    "Giống “m” tiếng Việt. Cuối từ phải khép môi hẳn."),
  consonant("n", "n", nasal(TIP_UP), 0.5, "hold", ["no", "dinner", "ten"],
    ["Đặt đầu lưỡi lên lợi sau răng trên.", "Rung cổ họng, hơi đi ra đằng mũi."],
    "Giống “n” tiếng Việt. Đừng đổi n cuối thành “ng”."),
  consonant("ng", "ŋ", nasal({ ...BACK_UP, tongue: TONGUE.velarNasal }), 0.5, "hold", ["sing", "long", "morning"],
    ["Nâng phần sau của lưỡi chạm ngạc mềm.", "Rung cổ họng, hơi đi ra đằng mũi."],
    "Giống “ng” tiếng Việt. Không bật thêm âm “g” ở cuối sing."),
  consonant("l", "l", hold(pose({ jaw: 0.3, lipGap: 0.4, tongue: TONGUE.alveolar, voiced: true, air: 0.35 })), 0.5, "hold", ["leg", "yellow", "ball"],
    ["Đặt đầu lưỡi lên lợi sau răng trên và giữ yên.", "Rung cổ họng, để hơi thoát ra hai bên lưỡi."],
    "Ở cuối từ (ball) lưỡi vẫn nâng, đừng đọc thành “bôn”."),
  consonant("r", "r", hold(pose({ jaw: 0.2, lipGap: 0.3, rounding: 0.5, tongue: TONGUE.retroflex, voiced: true, air: 0.3 })), 0.5, "hold", ["red", "right", "sorry"],
    ["Cong đầu lưỡi lên và lùi lại, không chạm vòm miệng.", "Hơi tròn môi và rung cổ họng."],
    "Không rung lưỡi như “r” tiếng Việt. Phân biệt right với light."),
  consonant("w", "w",
    glide(pose({ jaw: 0.1, lipGap: 0.15, rounding: 1, tongue: TONGUE.highBack, voiced: true, air: 0.2 }), pose({ jaw: 0.35, lipGap: 0.4, tongue: TONGUE.central, voiced: true, air: 0.3 })),
    0.3, "glide", ["we", "water", "window"],
    ["Chu môi tròn nhỏ, nâng phần sau của lưỡi.", "Mở môi nhanh sang nguyên âm đứng sau."],
    "Giống âm đệm “o”, “u” trong “oa”, “uy”."),
  consonant("y", "j",
    glide(pose({ jaw: 0.1, lipGap: 0.2, rounding: -0.6, tongue: TONGUE.highFront, voiced: true, air: 0.2 }), pose({ jaw: 0.35, lipGap: 0.4, tongue: TONGUE.central, voiced: true, air: 0.3 })),
    0.3, "glide", ["yes", "you", "yellow"],
    ["Nâng phần trước của lưỡi sát vòm miệng như đọc “i”.", "Trượt nhanh sang nguyên âm đứng sau."],
    "Gần “d” giọng miền Nam. Đừng đọc yes thành “dét” kiểu miền Bắc."),
];
