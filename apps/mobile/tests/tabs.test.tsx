import { fireEvent, render, screen } from "@testing-library/react-native";
import RoadmapScreen from "../app/(tabs)/index";
import MeScreen from "../app/(tabs)/me";

describe("tabs", () => {
  it("shows the Vietnamese title on the Của tôi screen", async () => {
    await render(<MeScreen />);
    expect(screen.getByText("Của tôi")).toBeTruthy();
  });

  it("grades an answer on the Lộ trình screen via @ielts/shared", async () => {
    await render(<RoadmapScreen />);
    await fireEvent.changeText(screen.getByLabelText("Ô nhập câu trả lời"), "This book is mine.");
    await fireEvent.press(screen.getByLabelText("Kiểm tra"));
    expect(screen.getByText("Đúng rồi")).toBeTruthy();
  });
});
