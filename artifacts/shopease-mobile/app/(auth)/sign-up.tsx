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
import { useAuth, useSignUp } from "@clerk/expo";

import { useColors } from "@/hooks/useColors";

export default function SignUpScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isSignedIn } = useAuth();
  const { signUp, errors, fetchStatus } = useSignUp();

  const [emailAddress, setEmailAddress] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");

  React.useEffect(() => {
    if (isSignedIn) {
      router.canGoBack() ? router.back() : router.replace("/(tabs)");
    }
  }, [isSignedIn, router]);

  const handleSubmit = async () => {
    const { error } = await signUp.password({ emailAddress, password });
    if (error) return;
    await signUp.verifications.sendEmailCode();
  };

  const handleVerify = async () => {
    await signUp.verifications.verifyEmailCode({ code });
    if (signUp.status === "complete") {
      await signUp.finalize({
        navigate: () => {
          router.canGoBack() ? router.back() : router.replace("/(tabs)");
        },
      });
    }
  };

  const verifying =
    signUp.status === "missing_requirements" &&
    signUp.unverifiedFields?.includes("email_address") &&
    (signUp.missingFields?.length ?? 0) === 0;

  const formError =
    errors?.fields?.emailAddress?.message ||
    errors?.fields?.password?.message ||
    errors?.fields?.code?.message ||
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
          <Feather name="user-plus" size={26} color={colors.primary} />
        </View>
        <Text style={[styles.brand, { color: colors.primary }]}>SHOPEASE</Text>
        <Text style={[styles.title, { color: colors.foreground }]}>
          {verifying ? "Verify your email" : "Create your account"}
        </Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          {verifying
            ? "Enter the code we sent to your inbox."
            : "Start shopping with ShopEase."}
        </Text>

        <View style={styles.form}>
          {verifying ? (
            <>
              <Text style={[styles.label, { color: colors.foreground }]}>
                Verification code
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
                value={code}
                onChangeText={setCode}
                placeholder="123456"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="number-pad"
              />

              {formError ? (
                <Text style={[styles.error, { color: colors.destructive }]}>
                  {formError}
                </Text>
              ) : null}

              <Pressable
                onPress={handleVerify}
                disabled={!code || fetchStatus === "fetching"}
                style={({ pressed }) => [
                  styles.button,
                  {
                    backgroundColor: colors.primary,
                    opacity:
                      !code || fetchStatus === "fetching"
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
                    style={[
                      styles.buttonText,
                      { color: colors.primaryForeground },
                    ]}
                  >
                    Verify
                  </Text>
                )}
              </Pressable>

              <Pressable
                onPress={() => signUp.verifications.sendEmailCode()}
                style={styles.linkRow}
              >
                <Text style={[styles.link, { color: colors.primary }]}>
                  Resend code
                </Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text style={[styles.label, { color: colors.foreground }]}>
                Email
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
                placeholder="At least 8 characters"
                placeholderTextColor={colors.mutedForeground}
                secureTextEntry
                autoComplete="password-new"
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
                    style={[
                      styles.buttonText,
                      { color: colors.primaryForeground },
                    ]}
                  >
                    Create account
                  </Text>
                )}
              </Pressable>

              <View style={styles.linkRow}>
                <Text style={{ color: colors.mutedForeground }}>
                  Already have an account?{" "}
                </Text>
                <Pressable onPress={() => router.replace("/(auth)/sign-in")}>
                  <Text style={[styles.link, { color: colors.primary }]}>
                    Sign in
                  </Text>
                </Pressable>
              </View>

              <View nativeID="clerk-captcha" />
            </>
          )}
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
  title: { fontSize: 26, fontFamily: "Inter_700Bold", marginTop: 6, textAlign: "center" },
  subtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    marginTop: 6,
    marginBottom: 24,
    textAlign: "center",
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
