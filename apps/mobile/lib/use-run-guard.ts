import { useEffect, useRef } from "react";
import { Alert, BackHandler } from "react-native";

/**
 * While a run is going on: the Android back button (or gesture) does `onBack` instead of leaving, and the route is
 * told so it can switch the iOS swipe-back off. `onRunningChange` must be stable (a state setter).
 */
export const useRunGuard = (active: boolean, onBack: () => void, onRunningChange?: (running: boolean) => void): void => {
  const back = useRef(onBack);
  back.current = onBack;
  useEffect(() => {
    if (!active) return;
    onRunningChange?.(true);
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      back.current();
      return true;
    });
    return () => {
      subscription.remove();
      onRunningChange?.(false);
    };
  }, [active, onRunningChange]);
};

/** "Leave this run?": nothing of an unfinished run is saved. */
export const confirmLeave = (onLeave: () => void, onStay: () => void = () => {}): void => {
  Alert.alert("Thoát giữa chừng?", "Kết quả lượt này sẽ không được lưu.", [
    { text: "Làm tiếp", style: "cancel", onPress: onStay },
    { text: "Thoát", style: "destructive", onPress: onLeave },
  ], { cancelable: true, onDismiss: onStay });
};
