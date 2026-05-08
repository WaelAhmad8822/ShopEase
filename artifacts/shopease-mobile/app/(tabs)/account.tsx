import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useAuth, useUser, useClerk } from "@clerk/expo";
import { useRouter } from "expo-router";

import { useColors } from "@/hooks/useColors";
import { useCart } from "@/contexts/CartContext";

export default function AccountScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isSignedIn } = useAuth();
  const { user } = useUser();
  const { signOut } = useClerk();
  const { itemCount, setCount } = useCart();

  const handleSignOut = async () => {
    await signOut();
    setCount(0);
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 100 },
      ]}
    >
      <Text style={[styles.title, { color: colors.foreground }]}>Account</Text>

      {isSignedIn ? (
        <>
          <View
            style={[
              styles.profileCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={[styles.avatar, { backgroundColor: colors.accent }]}>
              <Text style={[styles.avatarText, { color: colors.primary }]}>
                {(user?.firstName?.[0] ||
                  user?.primaryEmailAddress?.emailAddress?.[0] ||
                  "?").toUpperCase()}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.name, { color: colors.foreground }]}>
                {user?.fullName ||
                  user?.firstName ||
                  user?.primaryEmailAddress?.emailAddress ||
                  "Welcome"}
              </Text>
              {user?.primaryEmailAddress?.emailAddress ? (
                <Text style={[styles.email, { color: colors.mutedForeground }]}>
                  {user.primaryEmailAddress.emailAddress}
                </Text>
              ) : null}
            </View>
          </View>

          <View
            style={[
              styles.statsCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Feather name="shopping-cart" size={20} color={colors.primary} />
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>
              Items in cart
            </Text>
            <Text style={[styles.statValue, { color: colors.foreground }]}>
              {itemCount}
            </Text>
          </View>

          <Pressable
            onPress={handleSignOut}
            style={({ pressed }) => [
              styles.dangerButton,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Feather name="log-out" size={18} color={colors.destructive} />
            <Text style={[styles.dangerText, { color: colors.destructive }]}>
              Sign out
            </Text>
          </Pressable>
        </>
      ) : (
        <View
          style={[
            styles.signedOutCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={[styles.iconCircle, { backgroundColor: colors.accent }]}>
            <Feather name="user" size={28} color={colors.primary} />
          </View>
          <Text style={[styles.welcome, { color: colors.foreground }]}>
            Welcome to ShopEase
          </Text>
          <Text style={[styles.welcomeSub, { color: colors.mutedForeground }]}>
            Sign in to add items to your cart and track your orders.
          </Text>

          <Pressable
            onPress={() => router.push("/(auth)/sign-in")}
            style={({ pressed }) => [
              styles.primaryButton,
              {
                backgroundColor: colors.primary,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Text
              style={[
                styles.primaryButtonText,
                { color: colors.primaryForeground },
              ]}
            >
              Sign in
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.push("/(auth)/sign-up")}
            style={({ pressed }) => [
              styles.secondaryButton,
              {
                borderColor: colors.border,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Text style={[styles.secondaryButtonText, { color: colors.foreground }]}>
              Create an account
            </Text>
          </Pressable>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, gap: 16 },
  title: { fontSize: 26, fontFamily: "Inter_700Bold" },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 22, fontFamily: "Inter_700Bold" },
  name: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  email: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  statsCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  statLabel: { flex: 1, fontSize: 14, fontFamily: "Inter_500Medium" },
  statValue: { fontSize: 18, fontFamily: "Inter_700Bold" },
  dangerButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  dangerText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  signedOutCard: {
    padding: 24,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: "center",
    gap: 10,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  welcome: { fontSize: 20, fontFamily: "Inter_700Bold" },
  welcomeSub: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    marginBottom: 8,
  },
  primaryButton: {
    width: "100%",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  primaryButtonText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  secondaryButton: {
    width: "100%",
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
  },
  secondaryButtonText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
});
