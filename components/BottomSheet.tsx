import { Spacing } from "@/constants/theme";
import { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  ModalProps,
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  animationType?: ModalProps["animationType"];
  overlayStyle?: StyleProp<ViewStyle>;
  sheetStyle?: StyleProp<ViewStyle>;
  disableKeyboardAvoiding?: boolean;
}

export function BottomSheet({
  visible,
  onClose,
  children,
  animationType = "slide",
  overlayStyle,
  sheetStyle,
  disableKeyboardAvoiding = false,
}: BottomSheetProps) {
  const insets = useSafeAreaInsets();

  const content = (
    <Pressable style={[styles.overlay, overlayStyle]} onPress={onClose}>
      <Pressable
        style={[
          styles.sheet,
          sheetStyle,
          { paddingBottom: Spacing["3xl"] + insets.bottom },
        ]}
        onPress={() => {}}
      >
        {children}
      </Pressable>
    </Pressable>
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType={animationType}
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      {disableKeyboardAvoiding ? (
        content
      ) : (
        <KeyboardAvoidingView
          style={styles.keyboardView}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          {content}
        </KeyboardAvoidingView>
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  keyboardView: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: "transparent",
  },
});
