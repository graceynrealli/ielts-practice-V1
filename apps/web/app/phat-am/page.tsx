import { IpaChart } from "../../components/ipa/ipa-chart";
import "../../components/ipa/ipa.css";

export const metadata = { title: "Bảng IPA · IELTS Practice" };

const PronunciationPage = () => (
  <>
    <h1>Bảng IPA</h1>
    <p className="muted">41 âm của giọng Mỹ. Bấm một âm để nghe và xem lưỡi, môi, luồng hơi chuyển động. Tiếng do máy đọc; một số âm có kèm một nguyên âm ngắn để nghe được. Nghe thêm từ ví dụ để chắc.</p>
    <IpaChart />
  </>
);

export default PronunciationPage;
