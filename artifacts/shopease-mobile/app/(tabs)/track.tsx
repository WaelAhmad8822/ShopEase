import React, { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import {
  useTrackOrder,
  getTrackOrderQueryKey,
  type OrderStatusHistory,
} from "@workspace/api-client-react";

import { useColors } from "@/hooks/useColors";

const STATUS_STEPS = [
  { key: "pending", label: "Pending" },
  { key: "confirmed", label: "Confirmed" },
  { key: "processing", label: "Processing" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
];

export default function TrackScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [input, setInput] = useState("");
  const [orderNumber, setOrderNumber] = useState<string | null>(null);

  const trackQuery = useTrackOrder(orderNumber ?? "", {
    query: {
      enabled: !!orderNumber,
      queryKey: getTrackOrderQueryKey(orderNumber ?? ""),
    },
  });

  const onSubmit = () => {
    const trimmed = input.trim();
    if (!trimmed) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setOrderNumber(trimmed);
  };

  const data = trackQuery.data;
  const currentIndex = data
    ? STATUS_STEPS.findIndex((s) => s.key === data.status)
    : -1;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 100 },
      ]}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[styles.title, { color: colors.foreground }]}>
        Track your order
      </Text>
      <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
        Enter your order number to see its current status.
      </Text>

      <View
        style={[
          styles.inputRow,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <Feather name="hash" size={18} color={colors.mutedForeground} />
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder="Order number"
          placeholderTextColor={colors.mutedForeground}
          autoCapitalize="characters"
          autoCorrect={false}
          returnKeyType="search"
          onSubmitEditing={onSubmit}
          style={[styles.input, { color: colors.foreground }]}
        />
      </View>

      <Pressable
        onPress={onSubmit}
        disabled={!input.trim() || trackQuery.isFetching}
        style={({ pressed }) => [
          styles.button,
          {
            backgroundColor: colors.primary,
            opacity: !input.trim() || trackQuery.isFetching ? 0.5 : pressed ? 0.85 : 1,
          },
        ]}
      >
        {trackQuery.isFetching ? (
          <ActivityIndicator color={colors.primaryForeground} />
        ) : (
          <Text style={[styles.buttonText, { color: colors.primaryForeground }]}>
            Track order
          </Text>
        )}
      </Pressable>

      {trackQuery.isError && orderNumber ? (
        <View
          style={[
            styles.errorCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Feather name="alert-circle" size={20} color={colors.destructive} />
          <Text style={[styles.errorText, { color: colors.foreground }]}>
            We couldn't find an order with that number.
          </Text>
        </View>
      ) : null}

      {data ? (
        <View
          style={[
            styles.resultCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.resultLabel, { color: colors.mutedForeground }]}>
            Order
          </Text>
          <Text style={[styles.orderNum, { color: colors.foreground }]}>
            {data.orderNumber}
          </Text>
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: colors.accent, borderColor: colors.primary },
            ]}
          >
            <View
              style={[styles.statusDot, { backgroundColor: colors.primary }]}
            />
            <Text style={[styles.statusText, { color: colors.primary }]}>
              {String(data.status).toUpperCase()}
            </Text>
          </View>

          <View style={styles.timeline}>
            {STATUS_STEPS.map((step, i) => {
              const reached = i <= currentIndex;
              return (
                <View key={step.key} style={styles.timelineRow}>
                  <View style={styles.timelineLeft}>
                    <View
                      style={[
                        styles.dot,
                        {
                          backgroundColor: reached
                            ? colors.primary
                            : colors.muted,
                          borderColor: reached
                            ? colors.primary
                            : colors.border,
                        },
                      ]}
                    >
                      {reached ? (
                        <Feather
                          name="check"
                          size={11}
                          color={colors.primaryForeground}
                        />
                      ) : null}
                    </View>
                    {i < STATUS_STEPS.length - 1 ? (
                      <View
                        style={[
                          styles.line,
                          {
                            backgroundColor:
                              i < currentIndex ? colors.primary : colors.border,
                          },
                        ]}
                      />
                    ) : null}
                  </View>
                  <Text
                    style={[
                      styles.stepLabel,
                      {
                        color: reached
                          ? colors.foreground
                          : colors.mutedForeground,
                      },
                    ]}
                  >
                    {step.label}
                  </Text>
                </View>
              );
            })}
          </View>

          {data.statusHistory && data.statusHistory.length > 0 ? (
            <View style={styles.history}>
              <Text
                style={[styles.historyTitle, { color: colors.mutedForeground }]}
              >
                History
              </Text>
              {data.statusHistory.map((h: OrderStatusHistory, idx: number) => (
                <View
                  key={idx}
                  style={[styles.historyItem, { borderTopColor: colors.border }]}
                >
                  <Text
                    style={[styles.historyStatus, { color: colors.foreground }]}
                  >
                    {h.status}
                  </Text>
                  <Text
                    style={[
                      styles.historyDate,
                      { color: colors.mutedForeground },
                    ]}
                  >
                    {new Date(h.createdAt).toLocaleString()}
                  </Text>
                  {h.note ? (
                    <Text
                      style={[styles.historyNote, { color: colors.mutedForeground }]}
                    >
                      {h.note}
                    </Text>
                  ) : null}
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, gap: 16 },
  title: { fontSize: 26, fontFamily: "Inter_700Bold" },
  subtitle: { fontSize: 14, fontFamily: "Inter_400Regular", marginBottom: 8 },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  input: { flex: 1, fontSize: 16, fontFamily: "Inter_500Medium" },
  button: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  errorCard: {
    flexDirection: "row",
    gap: 10,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
  },
  errorText: { flex: 1, fontSize: 14, fontFamily: "Inter_500Medium" },
  resultCard: {
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
  },
  resultLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  orderNum: { fontSize: 22, fontFamily: "Inter_700Bold" },
  statusBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 11, fontFamily: "Inter_700Bold", letterSpacing: 0.8 },
  timeline: { marginTop: 12, gap: 0 },
  timelineRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  timelineLeft: { alignItems: "center" },
  dot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  line: { width: 2, flex: 1, minHeight: 24, marginVertical: 2 },
  stepLabel: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    paddingVertical: 2,
    paddingBottom: 26,
  },
  history: { marginTop: 8, gap: 4 },
  historyTitle: {
    fontSize: 11,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.8,
    textTransform: "uppercase",
    marginBottom: 4,
  },
  historyItem: { paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth },
  historyStatus: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  historyDate: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  historyNote: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 4 },
});
