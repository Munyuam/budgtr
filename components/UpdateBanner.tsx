import { Body, Heading } from "@/components/Text";
import { Colors, Spacing } from "@/constants/theme";
import { styles } from "@/styles/update-banner.styles";
import * as Updates from "expo-updates";
import { useEffect, useRef, useState } from "react";
import { TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function UpdateBanner() {
  const insets = useSafeAreaInsets();
  const checkedRef = useRef(false);
  const [restarting, setRestarting] = useState(false);
  const {
    isUpdateAvailable,
    isUpdatePending,
    isChecking,
    isDownloading,
    isRestarting,
    isStartupProcedureRunning,
    checkError,
    downloadError,
  } = Updates.useUpdates();

  useEffect(() => {
    if (checkedRef.current) return;
    checkedRef.current = true;
    if (__DEV__ || !Updates.isEnabled) return;
    if (
      isStartupProcedureRunning ||
      isChecking ||
      isDownloading ||
      isUpdateAvailable ||
      isUpdatePending
    ) {
      return;
    }
    Updates.checkForUpdateAsync().catch(() => {});
  }, [
    isChecking,
    isDownloading,
    isStartupProcedureRunning,
    isUpdateAvailable,
    isUpdatePending,
  ]);

  useEffect(() => {
    if (__DEV__ || !Updates.isEnabled) return;
    if (
      !isUpdateAvailable ||
      isUpdatePending ||
      isDownloading ||
      isRestarting
    ) {
      return;
    }
    Updates.fetchUpdateAsync().catch(() => {});
  }, [isDownloading, isRestarting, isUpdateAvailable, isUpdatePending]);

  const error = checkError ?? downloadError;
  const busy = restarting || isRestarting || isDownloading;
  const visible =
    !__DEV__ &&
    Updates.isEnabled &&
    (isUpdateAvailable || isUpdatePending || isDownloading || !!error);

  if (!visible) return null;

  const title = error ? "Update problem" : "New update found";
  const message = error
    ? "Check your internet, then tap Retry."
    : isUpdatePending
      ? "Restart the app to use the new version."
      : isDownloading
        ? "Downloading the new version..."
        : "Getting the new version ready.";

  const handleRestart = async () => {
    if (busy) return;
    setRestarting(true);
    try {
      if (!isUpdatePending && isUpdateAvailable) {
        const result = await Updates.fetchUpdateAsync();
        if (!result.isNew) {
          setRestarting(false);
          return;
        }
      }
      await Updates.reloadAsync();
    } catch {
      setRestarting(false);
    }
  };

  const handleRetry = async () => {
    if (busy) return;
    setRestarting(true);
    try {
      await Updates.checkForUpdateAsync();
    } catch {
    } finally {
      setRestarting(false);
    }
  };

  const showAction = !isDownloading || !!error;
  const actionLabel = error ? "Retry" : "Restart app";
  const onAction = error ? handleRetry : handleRestart;

  return (
    <View style={[styles.container, { top: insets.top + Spacing.sm }]}>
      <View style={styles.textGroup}>
        <Heading size="sm" weight="semibold" style={styles.title}>
          {title}
        </Heading>
        <Body size="sm" style={styles.message}>
          {message}
        </Body>
      </View>
      {showAction && (
        <TouchableOpacity
          style={[styles.button, busy && styles.buttonDisabled]}
          onPress={onAction}
          disabled={busy}
          accessibilityLabel={actionLabel}
        >
          <Body size="sm" weight="semibold" color={Colors.text.inverse}>
            {busy ? "Working..." : actionLabel}
          </Body>
        </TouchableOpacity>
      )}
    </View>
  );
}
