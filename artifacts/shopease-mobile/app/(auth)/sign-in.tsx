import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useAuth, useSignIn } from "@clerk/expo";

import { useColors } from "@/hooks/useColors";

export default function SignInScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isSignedIn } = useAuth();
  const { signIn, errors, fetchStatus } = useSignIn();

  const [emailAddress, setEmailAddress] = useState("");
  const [password, setPassword] = useState("");

  React.useEffect(() => {
    if (isSignedIn) {
      router.canGoBack() ? router.back() : router.replace("/(tabs)");
    }
  }, [isSignedIn, router]);

  const handleSubmit = async () => {
    const { error } = await signIn.password({ emailAddress, password });
    if (error) return;

    if (signIn.status === "complete") {
      await signIn.finalize({
        navigate: () => {
          router.canGoBack() ? router.back() : router.replace("/(tabs)");
        },
      });
    }
  };

  const formError =
    errors?.fields?.identifier?.message ||
    errors?.fields?.password?.message ||
    null;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View
        style={[
          styles.container,
          { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 },
        ]}
      >
        <View style={[styles.iconCircle, { backgroundColor: colors.accent }]}>
          <Feather name="shopping-bag" size={26} color={colors.primary} />
        </View>
        <Text style={[styles.brand, { color: colors.primary }]}>SHOPEASE</Text>
        <Text style={[styles.title, { color: colors.foreground }]}>
          Welcome back
        </Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          Sign in to continue shopping.
        </Text>

        <View style={styles.form}>
          <Text style={[styles.label, { color: colors.foreground }]}>Email</Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                color: colors.foreground,
              },
            ]}
            value={emailAddress}
            onChangeText={setEmailAddress}
            placeholder="you@example.com"
            placeholderTextColor={colors.mutedForeground}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
          />

          <Text style={[styles.label, { color: colors.foreground }]}>
            Password
          </Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                color: colors.foreground,
              },
            ]}
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
            placeholderTextColor={colors.mutedForeground}
            secureTextEntry
            autoComplete="password"
          />

          {formError ? (
            <Text style={[styles.error, { color: colors.destructive }]}>
              {formError}
            </Text>
          ) : null}

          <Pressable
            onPress={handleSubmit}
            disabled={
              !emailAddress || !password || fetchStatus === "fetching"
            }
            style={({ pressed }) => [
              styles.button,
              {
                backgroundColor: colors.primary,
                opacity:
                  !emailAddress || !password || fetchStatus === "fetching"
                    ? 0.5
                    : pressed
                      ? 0.85
                      : 1,
              },
            ]}
          >
            {fetchStatus === "fetching" ? (
              <ActivityIndicator color={colors.primaryForeground} />
            ) : (
              <Text
                style={[styles.buttonText, { color: colors.primaryForeground }]}
              >
                Sign in
              </Text>
            )}
          </Pressable>

          <View style={styles.linkRow}>
            <Text style={{ color: colors.mutedForeground }}>
              Don't have an account?{" "}
            </Text>
            <Pressable onPress={() => router.replace("/(auth)/sign-up")}>
              <Text style={[styles.link, { color: colors.primary }]}>Sign up</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 24, alignItems: "center" },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  brand: {
    fontSize: 11,
    fontFamily: "Inter_700Bold",
    letterSpacing: 2,
  },
  title: { fontSize: 26, fontFamily: "Inter_700Bold", marginTop: 6 },
  subtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    marginTop: 6,
    marginBottom: 24,
  },
  form: { width: "100%", gap: 6 },
  label: { fontSize: 13, fontFamily: "Inter_600SemiBold", marginTop: 8 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontFamily: "Inter_500Medium",
  },
  error: { fontSize: 13, fontFamily: "Inter_500Medium", marginTop: 6 },
  button: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 18,
  },
  buttonText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  linkRow: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 18,
  },
  link: { fontFamily: "Inter_600SemiBold" },
});
