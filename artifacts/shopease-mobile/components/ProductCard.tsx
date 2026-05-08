import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import type { Product } from "@workspace/api-client-react";

import { useColors } from "@/hooks/useColors";

export function ProductCard({ product }: { product: Product }) {
  const colors = useColors();
  const router = useRouter();

  return (
    <Pressable
      onPress={() => router.push({ pathname: "/product/[id]", params: { id: String(product.id) } })}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <View style={[styles.imageWrap, { backgroundColor: colors.muted }]}>
        {product.imageUrl ? (
          <Image
            source={{ uri: product.imageUrl }}
            style={styles.image}
            resizeMode="cover"
          />
        ) : (
          <Feather name="image" size={28} color={colors.mutedForeground} />
        )}
      </View>
      <View style={styles.info}>
        {product.categoryName ? (
          <Text
            style={[styles.category, { color: colors.mutedForeground }]}
            numberOfLines={1}
          >
            {product.categoryName}
          </Text>
        ) : null}
        <Text
          style={[styles.name, { color: colors.foreground }]}
          numberOfLines={2}
        >
          {product.name}
        </Text>
        <View style={styles.row}>
          <Text style={[styles.price, { color: colors.primary }]}>
            ${Number(product.price).toFixed(2)}
          </Text>
          {product.reviewCount > 0 ? (
            <View style={styles.rating}>
              <Feather name="star" size={11} color={colors.primary} />
              <Text
                style={[styles.ratingText, { color: colors.mutedForeground }]}
              >
                {Number(product.averageRating).toFixed(1)}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden",
  },
  imageWrap: {
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  image: { width: "100%", height: "100%" },
  info: { padding: 10, gap: 4 },
  category: { fontSize: 11, fontFamily: "Inter_500Medium", letterSpacing: 0.3, textTransform: "uppercase" },
  name: { fontSize: 14, fontFamily: "Inter_600SemiBold", lineHeight: 18 },
  row: {
    marginTop: 4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  price: { fontSize: 15, fontFamily: "Inter_700Bold" },
  rating: { flexDirection: "row", alignItems: "center", gap: 3 },
  ratingText: { fontSize: 12, fontFamily: "Inter_500Medium" },
});
