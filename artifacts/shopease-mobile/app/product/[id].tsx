import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useAuth } from "@clerk/expo";
import { useGetProduct, useAddToCart } from "@workspace/api-client-react";

import { useColors } from "@/hooks/useColors";
import { useCart } from "@/contexts/CartContext";

export default function ProductDetailScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const productId = Number(id);
  const { isSignedIn } = useAuth();
  const { bumpCount } = useCart();

  const productQuery = useGetProduct(productId);
  const addToCart = useAddToCart();
  const [qty, setQty] = useState(1);

  const product = productQuery.data;

  const onAdd = async () => {
    if (!isSignedIn) {
      Alert.alert("Sign in required", "Please sign in to add items to your cart.", [
        { text: "Cancel", style: "cancel" },
        { text: "Sign in", onPress: () => router.push("/(auth)/sign-in") },
      ]);
      return;
    }
    if (!product) return;
    try {
      await addToCart.mutateAsync({ data: { productId, quantity: qty } });
      bumpCount(qty);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Added to cart", `${qty} × ${product.name}`);
    } catch (e: unknown) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      const message =
        e instanceof Error ? e.message : "Please try again.";
      Alert.alert("Couldn't add to cart", message);
    }
  };

  if (productQuery.isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (productQuery.isError || !product) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Feather name="alert-circle" size={32} color={colors.mutedForeground} />
        <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
          Product not found
        </Text>
      </View>
    );
  }

  const inStock = (product.stockQuantity ?? 0) > 0;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 120 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.imageWrap, { backgroundColor: colors.muted }]}>
          {product.imageUrl ? (
            <Image
              source={{ uri: product.imageUrl }}
              style={styles.image}
              resizeMode="cover"
            />
          ) : (
            <Feather name="image" size={48} color={colors.mutedForeground} />
          )}
          <Pressable
            onPress={() => router.back()}
            style={[
              styles.backBtn,
              { top: insets.top + 8, backgroundColor: colors.card },
            ]}
          >
            <Feather name="arrow-left" size={20} color={colors.foreground} />
          </Pressable>
        </View>

        <View style={styles.body}>
          {product.categoryName ? (
            <Text style={[styles.category, { color: colors.primary }]}>
              {product.categoryName.toUpperCase()}
            </Text>
          ) : null}
          <Text style={[styles.name, { color: colors.foreground }]}>
            {product.name}
          </Text>

          <View style={styles.metaRow}>
            <Text style={[styles.price, { color: colors.foreground }]}>
              ${Number(product.price).toFixed(2)}
            </Text>
            {product.reviewCount > 0 ? (
              <View style={styles.rating}>
                <Feather name="star" size={14} color={colors.primary} />
                <Text style={[styles.ratingText, { color: colors.foreground }]}>
                  {Number(product.averageRating).toFixed(1)}
                </Text>
                <Text
                  style={[
                    styles.ratingCount,
                    { color: colors.mutedForeground },
                  ]}
                >
                  ({product.reviewCount})
                </Text>
              </View>
            ) : null}
          </View>

          <View
            style={[
              styles.stockBadge,
              {
                backgroundColor: inStock ? colors.accent : colors.muted,
                borderColor: inStock ? colors.primary : colors.border,
              },
            ]}
          >
            <View
              style={[
                styles.stockDot,
                {
                  backgroundColor: inStock
                    ? colors.primary
                    : colors.mutedForeground,
                },
              ]}
            />
            <Text
              style={[
                styles.stockText,
                {
                  color: inStock ? colors.primary : colors.mutedForeground,
                },
              ]}
            >
              {inStock ? `${product.stockQuantity} in stock` : "Out of stock"}
            </Text>
          </View>

          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Description
          </Text>
          <Text style={[styles.description, { color: colors.mutedForeground }]}>
            {product.description}
          </Text>

          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Quantity
          </Text>
          <View style={styles.qtyRow}>
            <Pressable
              onPress={() => setQty((q) => Math.max(1, q - 1))}
              style={[
                styles.qtyBtn,
                { borderColor: colors.border, backgroundColor: colors.card },
              ]}
            >
              <Feather name="minus" size={16} color={colors.foreground} />
            </Pressable>
            <Text style={[styles.qtyText, { color: colors.foreground }]}>
              {qty}
            </Text>
            <Pressable
              onPress={() =>
                setQty((q) =>
                  Math.min(product.stockQuantity || 99, q + 1),
                )
              }
              style={[
                styles.qtyBtn,
                { borderColor: colors.border, backgroundColor: colors.card },
              ]}
            >
              <Feather name="plus" size={16} color={colors.foreground} />
            </Pressable>
          </View>

          {product.sellerName ? (
            <Text
              style={[styles.seller, { color: colors.mutedForeground }]}
            >
              Sold by {product.sellerName}
            </Text>
          ) : null}
        </View>
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            backgroundColor: colors.background,
            borderTopColor: colors.border,
            paddingBottom: insets.bottom + 12,
          },
        ]}
      >
        <View style={{ flex: 1 }}>
          <Text style={[styles.footerLabel, { color: colors.mutedForeground }]}>
            Total
          </Text>
          <Text style={[styles.footerTotal, { color: colors.foreground }]}>
            ${(Number(product.price) * qty).toFixed(2)}
          </Text>
        </View>
        <Pressable
          onPress={onAdd}
          disabled={!inStock || addToCart.isPending}
          style={({ pressed }) => [
            styles.addBtn,
            {
              backgroundColor: colors.primary,
              opacity:
                !inStock || addToCart.isPending ? 0.5 : pressed ? 0.85 : 1,
            },
          ]}
        >
          {addToCart.isPending ? (
            <ActivityIndicator color={colors.primaryForeground} />
          ) : (
            <>
              <Feather
                name="shopping-bag"
                size={18}
                color={colors.primaryForeground}
              />
              <Text
                style={[styles.addBtnText, { color: colors.primaryForeground }]}
              >
                Add to cart
              </Text>
            </>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  emptyText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  imageWrap: {
    width: "100%",
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  image: { width: "100%", height: "100%" },
  backBtn: {
    position: "absolute",
    left: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  body: { padding: 20, gap: 10 },
  category: {
    fontSize: 11,
    fontFamily: "Inter_700Bold",
    letterSpacing: 1,
  },
  name: { fontSize: 24, fontFamily: "Inter_700Bold", lineHeight: 30 },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
  },
  price: { fontSize: 22, fontFamily: "Inter_700Bold" },
  rating: { flexDirection: "row", alignItems: "center", gap: 4 },
  ratingText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  ratingCount: { fontSize: 13, fontFamily: "Inter_400Regular" },
  stockBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    marginTop: 4,
  },
  stockDot: { width: 6, height: 6, borderRadius: 3 },
  stockText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  sectionTitle: {
    fontSize: 14,
    fontFamily: "Inter_700Bold",
    marginTop: 16,
    marginBottom: 4,
  },
  description: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 21 },
  qtyRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  qtyBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  qtyText: { fontSize: 18, fontFamily: "Inter_700Bold", minWidth: 24, textAlign: "center" },
  seller: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    marginTop: 16,
    fontStyle: "italic",
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  footerLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  footerTotal: { fontSize: 20, fontFamily: "Inter_700Bold" },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
  },
  addBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
});
