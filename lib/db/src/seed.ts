import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import {
  usersTable,
  categoriesTable,
  productsTable,
  ordersTable,
  orderItemsTable,
  orderStatusHistoryTable,
  reviewsTable,
} from "./schema/index.js";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL must be set");
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool);

async function seed() {
  console.log("🌱 Seeding database...");

  // ── Reset ───────────────────────────────────────────────────────────────
  console.log("  → clearing existing data");
  await db.execute(
    `TRUNCATE TABLE
       reviews,
       order_status_history,
       order_items,
       orders,
       cart_items,
       carts,
       products,
       categories,
       users
     RESTART IDENTITY CASCADE`,
  );

  // ── Categories ──────────────────────────────────────────────────────────
  console.log("  → categories");
  const [catHandicrafts, catTextiles, catFood, catJewelry, catCeramics, catSpices] =
    await db
      .insert(categoriesTable)
      .values([
        {
          name: "Handicrafts",
          slug: "handicrafts",
          imageUrl: "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=400",
        },
        {
          name: "Textiles & Fabrics",
          slug: "textiles",
          imageUrl: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400",
        },
        {
          name: "Food & Delicacies",
          slug: "food",
          imageUrl: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400",
        },
        {
          name: "Jewelry & Accessories",
          slug: "jewelry",
          imageUrl: "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=400",
        },
        {
          name: "Pottery & Ceramics",
          slug: "ceramics",
          imageUrl: "https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=400",
        },
        {
          name: "Spices & Herbs",
          slug: "spices",
          imageUrl: "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400",
        },
      ])
      .returning();

  // ── Users ────────────────────────────────────────────────────────────────
  console.log("  → users");
  const [seller1, seller2, customer1, customer2, admin1] = await db
    .insert(usersTable)
    .values([
      {
        id: "seed_seller_001",
        clerkId: "seed_seller_001",
        email: "ahmed.crafts@shopease.eg",
        fullName: "Ahmed Al-Masry",
        phone: "+20 10 1234 5678",
        role: "seller",
        avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=ahmed",
      },
      {
        id: "seed_seller_002",
        clerkId: "seed_seller_002",
        email: "fatma.textiles@shopease.eg",
        fullName: "Fatma Ibrahim",
        phone: "+20 11 9876 5432",
        role: "seller",
        avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=fatma",
      },
      {
        id: "seed_customer_001",
        clerkId: "seed_customer_001",
        email: "omar.hassan@gmail.com",
        fullName: "Omar Hassan",
        phone: "+20 12 5555 1234",
        role: "customer",
        avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=omar",
      },
      {
        id: "seed_customer_002",
        clerkId: "seed_customer_002",
        email: "nour.ali@gmail.com",
        fullName: "Nour Ali",
        phone: "+20 10 7777 8888",
        role: "customer",
        avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=nour",
      },
      {
        id: "seed_admin_001",
        clerkId: "seed_admin_001",
        email: "admin@shopease.eg",
        fullName: "ShopEase Admin",
        role: "admin",
        avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=admin",
      },
    ])
    .returning();

  // ── Products ─────────────────────────────────────────────────────────────
  console.log("  → products");
  const products = await db
    .insert(productsTable)
    .values([
      // Handicrafts
      {
        name: "Hand-Carved Wooden Box",
        description:
          "Beautifully crafted wooden box with intricate Arabic geometric patterns. Perfect for storing jewelry or as a decorative piece. Made from high-quality Egyptian cedarwood by skilled artisans in Aswan.",
        price: "450.00",
        stockQuantity: 15,
        categoryId: catHandicrafts.id,
        sellerId: seller1.id,
        imageUrl: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600",
        images: [
          "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600",
          "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=600",
        ],
        averageRating: "4.80",
        reviewCount: 12,
        isActive: true,
      },
      {
        name: "Papyrus Painting – Nile Scene",
        description:
          "Authentic hand-painted papyrus artwork depicting a traditional Nile river scene with boats and palm trees. Each piece is unique, signed by the artist. Comes with a certificate of authenticity.",
        price: "320.00",
        stockQuantity: 8,
        categoryId: catHandicrafts.id,
        sellerId: seller1.id,
        imageUrl: "https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=600",
        images: ["https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=600"],
        averageRating: "4.60",
        reviewCount: 9,
        isActive: true,
      },
      {
        name: "Copper Lantern – Traditional Design",
        description:
          "Hand-hammered copper lantern with intricate star-and-crescent cutouts that cast beautiful patterns of light. Can be used as a hanging lantern or table centrepiece. Height: 35 cm.",
        price: "275.00",
        stockQuantity: 20,
        categoryId: catHandicrafts.id,
        sellerId: seller1.id,
        imageUrl: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600",
        images: ["https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600"],
        averageRating: "4.90",
        reviewCount: 21,
        isActive: true,
      },
      // Textiles
      {
        name: "Handwoven Assiut Shawl",
        description:
          "Elegant shawl woven using the ancient Assiut technique – silver metallic thread hand-stitched onto fine black cotton to create dazzling geometric motifs. One size fits all.",
        price: "680.00",
        stockQuantity: 6,
        categoryId: catTextiles.id,
        sellerId: seller2.id,
        imageUrl: "https://images.unsplash.com/photo-1601924994987-69e26d50dc26?w=600",
        images: ["https://images.unsplash.com/photo-1601924994987-69e26d50dc26?w=600"],
        averageRating: "4.70",
        reviewCount: 14,
        isActive: true,
      },
      {
        name: "Galabiya – Embroidered Cotton",
        description:
          "Traditional Egyptian galabiya in breathable cotton with colourful hand-embroidered details along the neckline and cuffs. Available in sizes S–XL. Perfect for home wear or festive occasions.",
        price: "390.00",
        stockQuantity: 30,
        categoryId: catTextiles.id,
        sellerId: seller2.id,
        imageUrl: "https://images.unsplash.com/photo-1506629082955-511b1aa562c8?w=600",
        images: ["https://images.unsplash.com/photo-1506629082955-511b1aa562c8?w=600"],
        averageRating: "4.50",
        reviewCount: 18,
        isActive: true,
      },
      // Food
      {
        name: "Medjool Dates – Premium Box (1 kg)",
        description:
          "Premium Medjool dates sourced directly from the Siwa Oasis. Plump, soft and naturally sweet. Packed in a beautiful gift box, ideal for Ramadan or as a thoughtful present.",
        price: "180.00",
        stockQuantity: 50,
        categoryId: catFood.id,
        sellerId: seller1.id,
        imageUrl: "https://images.unsplash.com/photo-1509358271058-acd22cc93898?w=600",
        images: ["https://images.unsplash.com/photo-1509358271058-acd22cc93898?w=600"],
        averageRating: "4.95",
        reviewCount: 47,
        isActive: true,
      },
      {
        name: "Egyptian Honey – Sidr (500 g)",
        description:
          "Raw, unfiltered Sidr honey from beehives in the Egyptian desert. Rich, dark and intensely flavoured. Known for its medicinal properties. Cold-extracted to preserve all natural enzymes.",
        price: "220.00",
        stockQuantity: 25,
        categoryId: catFood.id,
        sellerId: seller2.id,
        imageUrl: "https://images.unsplash.com/photo-1558642452-9d2a7deb7f62?w=600",
        images: ["https://images.unsplash.com/photo-1558642452-9d2a7deb7f62?w=600"],
        averageRating: "4.80",
        reviewCount: 33,
        isActive: true,
      },
      // Jewelry
      {
        name: "Silver Cartouche Necklace",
        description:
          "Personalised sterling silver cartouche pendant engraved with your name in hieroglyphics. Comes on a 50 cm silver chain. Choose from oval or rectangular cartouche shape. Allow 3–5 days for engraving.",
        price: "560.00",
        stockQuantity: 12,
        categoryId: catJewelry.id,
        sellerId: seller1.id,
        imageUrl: "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=600",
        images: ["https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=600"],
        averageRating: "4.85",
        reviewCount: 28,
        isActive: true,
      },
      {
        name: "Lapis Lazuli Ankh Earrings",
        description:
          "Handcrafted ankh-symbol earrings set with genuine lapis lazuli stones from Alexandria. Gold-plated brass base. Total drop length: 4 cm. Hypoallergenic hooks.",
        price: "340.00",
        stockQuantity: 18,
        categoryId: catJewelry.id,
        sellerId: seller2.id,
        imageUrl: "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=600",
        images: ["https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=600"],
        averageRating: "4.65",
        reviewCount: 16,
        isActive: true,
      },
      // Ceramics
      {
        name: "Hand-Painted Ceramic Bowl – Blue Nile",
        description:
          "Large serving bowl hand-painted with the iconic Blue Nile motif by artisans in Fayoum. Food-safe glaze. Diameter 28 cm. Microwave and dishwasher safe.",
        price: "195.00",
        stockQuantity: 22,
        categoryId: catCeramics.id,
        sellerId: seller1.id,
        imageUrl: "https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=600",
        images: ["https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=600"],
        averageRating: "4.75",
        reviewCount: 11,
        isActive: true,
      },
      {
        name: "Ceramic Tagine Pot (2-Person)",
        description:
          "Authentic hand-made Egyptian tagine pot for slow cooking. Glazed interior for easy cleaning. Perfect for preparing traditional dishes. Suitable for gas and electric cooktops.",
        price: "350.00",
        stockQuantity: 10,
        categoryId: catCeramics.id,
        sellerId: seller2.id,
        imageUrl: "https://images.unsplash.com/photo-1611143669185-af224c5e3252?w=600",
        images: ["https://images.unsplash.com/photo-1611143669185-af224c5e3252?w=600"],
        averageRating: "4.90",
        reviewCount: 19,
        isActive: true,
      },
      // Spices
      {
        name: "Egyptian Spice Mix – Dukkah (250 g)",
        description:
          "Traditional dukkah blend of roasted hazelnuts, sesame seeds, coriander and cumin. Perfect as a dip with olive oil and bread, or as a crust for meats. Made to a family recipe from Alexandria.",
        price: "85.00",
        stockQuantity: 60,
        categoryId: catSpices.id,
        sellerId: seller2.id,
        imageUrl: "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=600",
        images: ["https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=600"],
        averageRating: "4.70",
        reviewCount: 38,
        isActive: true,
      },
      {
        name: "Dried Hibiscus Flowers – Karkade (200 g)",
        description:
          "Sun-dried hibiscus flowers from Upper Egypt. Brew as a hot or cold tea – naturally caffeine-free, packed with antioxidants. Also used in jams and syrups.",
        price: "55.00",
        stockQuantity: 80,
        categoryId: catSpices.id,
        sellerId: seller1.id,
        imageUrl: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600",
        images: ["https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600"],
        averageRating: "4.85",
        reviewCount: 52,
        isActive: true,
      },
      // ── More Handicrafts ─────────────────────────────────────────────────
      {
        name: "Mother-of-Pearl Inlay Chess Set",
        description:
          "Exquisite handcrafted chess board with mother-of-pearl and camel-bone inlay in classic Damascene style. Pieces hand-turned from rosewood and boxwood. Board folds into a storage case. 40 × 40 cm.",
        price: "1850.00",
        stockQuantity: 4,
        categoryId: catHandicrafts.id,
        sellerId: seller2.id,
        imageUrl: "https://images.unsplash.com/photo-1586165368502-1bad197a6461?w=600",
        images: ["https://images.unsplash.com/photo-1586165368502-1bad197a6461?w=600"],
        averageRating: "4.95",
        reviewCount: 7,
        isActive: true,
      },
      {
        name: "Khayamiya Appliqué Wall Hanging",
        description:
          "Traditional Khayamiya tent-maker appliqué from the historic Street of the Tentmakers in Cairo. Hand-stitched coloured cotton on heavy canvas, depicting a lotus medallion. 90 × 90 cm.",
        price: "720.00",
        stockQuantity: 9,
        categoryId: catHandicrafts.id,
        sellerId: seller2.id,
        imageUrl: "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=600",
        images: ["https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=600"],
        averageRating: "4.75",
        reviewCount: 11,
        isActive: true,
      },
      {
        name: "Alabaster Pyramid Set (3 pcs)",
        description:
          "Set of three hand-carved alabaster pyramids in graduated sizes (5 cm, 8 cm, 12 cm), polished to a soft glow. Quarried and shaped in Luxor. A timeless desk or shelf accent.",
        price: "240.00",
        stockQuantity: 35,
        categoryId: catHandicrafts.id,
        sellerId: seller1.id,
        imageUrl: "https://images.unsplash.com/photo-1531913764164-f85c52e6e654?w=600",
        images: ["https://images.unsplash.com/photo-1531913764164-f85c52e6e654?w=600"],
        averageRating: "4.40",
        reviewCount: 26,
        isActive: true,
      },

      // ── More Textiles ────────────────────────────────────────────────────
      {
        name: "Egyptian Cotton Bath Towel Set",
        description:
          "Set of four ultra-soft towels woven from long-staple Giza cotton – the finest in the world. Highly absorbent and grows softer with each wash. Includes 2 bath, 1 hand and 1 face towel. Ivory.",
        price: "520.00",
        stockQuantity: 40,
        categoryId: catTextiles.id,
        sellerId: seller1.id,
        imageUrl: "https://images.unsplash.com/photo-1600369671236-e74521d4b6ad?w=600",
        images: ["https://images.unsplash.com/photo-1600369671236-e74521d4b6ad?w=600"],
        averageRating: "4.85",
        reviewCount: 64,
        isActive: true,
      },
      {
        name: "Bedouin Wool Rug – Sinai Pattern",
        description:
          "Hand-knotted wool rug woven by Bedouin women in South Sinai, featuring traditional geometric motifs in earthy reds and creams. 120 × 180 cm. Each rug is a one-of-a-kind piece.",
        price: "1450.00",
        stockQuantity: 5,
        categoryId: catTextiles.id,
        sellerId: seller2.id,
        imageUrl: "https://images.unsplash.com/photo-1600166898405-da9535204843?w=600",
        images: ["https://images.unsplash.com/photo-1600166898405-da9535204843?w=600"],
        averageRating: "4.90",
        reviewCount: 8,
        isActive: true,
      },
      {
        name: "Linen Throw Pillow Cover (Pair)",
        description:
          "Pair of stonewashed pure-linen pillow covers with hand-block-printed Nile lotus motif in indigo. Hidden zip closure. Fits 45 × 45 cm inserts (sold separately).",
        price: "210.00",
        stockQuantity: 28,
        categoryId: catTextiles.id,
        sellerId: seller1.id,
        imageUrl: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=600",
        images: ["https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=600"],
        averageRating: "4.55",
        reviewCount: 22,
        isActive: true,
      },
      {
        name: "Silk Scarf – Pharaonic Print",
        description:
          "Lightweight 100% silk scarf featuring a hand-printed motif inspired by tomb murals of Queen Nefertari. 90 × 90 cm. Hand-rolled hem. Comes in a gift box.",
        price: "380.00",
        stockQuantity: 16,
        categoryId: catTextiles.id,
        sellerId: seller2.id,
        imageUrl: "https://images.unsplash.com/photo-1601762603339-fd61e28b698a?w=600",
        images: ["https://images.unsplash.com/photo-1601762603339-fd61e28b698a?w=600"],
        averageRating: "4.65",
        reviewCount: 19,
        isActive: true,
      },

      // ── More Food ────────────────────────────────────────────────────────
      {
        name: "Egyptian Olive Oil – Extra Virgin (1 L)",
        description:
          "Cold-pressed extra virgin olive oil from groves in Siwa Oasis. Fruity and peppery with a low acidity of 0.3%. In a UV-protective dark glass bottle. Harvest 2025.",
        price: "260.00",
        stockQuantity: 45,
        categoryId: catFood.id,
        sellerId: seller1.id,
        imageUrl: "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=600",
        images: ["https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=600"],
        averageRating: "4.85",
        reviewCount: 41,
        isActive: true,
      },
      {
        name: "Tahini – Stone-Ground (450 g)",
        description:
          "Silky, stone-ground tahini made from 100% roasted Egyptian sesame seeds. No additives. Perfect for hummus, baba ghanouj, dressings or drizzling on baked sweet potato.",
        price: "75.00",
        stockQuantity: 70,
        categoryId: catFood.id,
        sellerId: seller2.id,
        imageUrl: "https://images.unsplash.com/photo-1612257999444-c2c4f1ddc6e5?w=600",
        images: ["https://images.unsplash.com/photo-1612257999444-c2c4f1ddc6e5?w=600"],
        averageRating: "4.70",
        reviewCount: 29,
        isActive: true,
      },
      {
        name: "Halawa with Pistachios (400 g)",
        description:
          "Traditional sesame halawa studded with whole Egyptian pistachios. Made in small batches to a 70-year-old Alexandria recipe. Naturally vegan, gluten-free. Resealable tin.",
        price: "120.00",
        stockQuantity: 35,
        categoryId: catFood.id,
        sellerId: seller1.id,
        imageUrl: "https://images.unsplash.com/photo-1599785209707-a456fc1337bb?w=600",
        images: ["https://images.unsplash.com/photo-1599785209707-a456fc1337bb?w=600"],
        averageRating: "4.80",
        reviewCount: 37,
        isActive: true,
      },
      {
        name: "Egyptian Coffee Beans – Dark Roast (250 g)",
        description:
          "Robusta-Arabica blend roasted dark and ground fine in the traditional Cairo coffee-house style, with a hint of cardamom. Resealable foil pouch with one-way valve.",
        price: "95.00",
        stockQuantity: 55,
        categoryId: catFood.id,
        sellerId: seller2.id,
        imageUrl: "https://images.unsplash.com/photo-1559525839-d9acfd027ed1?w=600",
        images: ["https://images.unsplash.com/photo-1559525839-d9acfd027ed1?w=600"],
        averageRating: "4.60",
        reviewCount: 24,
        isActive: true,
      },

      // ── More Jewelry ─────────────────────────────────────────────────────
      {
        name: "Gold-Plated Scarab Bracelet",
        description:
          "Adjustable bangle featuring a hand-engraved scarab beetle – the Pharaonic symbol of rebirth. 18k gold-plated brass with hieroglyphic detailing on the underside. Fits 6–8 inch wrists.",
        price: "490.00",
        stockQuantity: 14,
        categoryId: catJewelry.id,
        sellerId: seller1.id,
        imageUrl: "https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=600",
        images: ["https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=600"],
        averageRating: "4.70",
        reviewCount: 17,
        isActive: true,
      },
      {
        name: "Silver Filigree Eye-of-Horus Pendant",
        description:
          "Delicate sterling silver Eye-of-Horus pendant in hand-worked filigree, on a 45 cm box chain. A protective talisman crafted by Khan El-Khalili silversmiths.",
        price: "295.00",
        stockQuantity: 22,
        categoryId: catJewelry.id,
        sellerId: seller2.id,
        imageUrl: "https://images.unsplash.com/photo-1599643477877-530eb83abc8e?w=600",
        images: ["https://images.unsplash.com/photo-1599643477877-530eb83abc8e?w=600"],
        averageRating: "4.80",
        reviewCount: 31,
        isActive: true,
      },
      {
        name: "Turquoise Bedouin Tribal Ring",
        description:
          "Statement ring with a large polished Sinai turquoise cabochon set in a hand-stamped silver bezel. Adjustable band fits sizes 6–9. Each stone unique.",
        price: "410.00",
        stockQuantity: 11,
        categoryId: catJewelry.id,
        sellerId: seller1.id,
        imageUrl: "https://images.unsplash.com/photo-1603561596112-db026e1e1d18?w=600",
        images: ["https://images.unsplash.com/photo-1603561596112-db026e1e1d18?w=600"],
        averageRating: "4.55",
        reviewCount: 13,
        isActive: true,
      },

      // ── More Ceramics ────────────────────────────────────────────────────
      {
        name: "Hand-Thrown Stoneware Mug Set (4)",
        description:
          "Set of four chunky stoneware mugs in muted desert tones – sand, terracotta, olive and slate. Each thrown and glazed by hand in a Fayoum studio. 350 ml. Dishwasher safe.",
        price: "320.00",
        stockQuantity: 18,
        categoryId: catCeramics.id,
        sellerId: seller1.id,
        imageUrl: "https://images.unsplash.com/photo-1514228742587-6b1558fcf93a?w=600",
        images: ["https://images.unsplash.com/photo-1514228742587-6b1558fcf93a?w=600"],
        averageRating: "4.80",
        reviewCount: 23,
        isActive: true,
      },
      {
        name: "Decorative Ceramic Vase – Cobalt Glaze",
        description:
          "Tall slip-cast vase with hand-applied cobalt-blue drip glaze over a creamy base. 32 cm high. Watertight – suitable for fresh flowers or as a sculptural piece.",
        price: "275.00",
        stockQuantity: 12,
        categoryId: catCeramics.id,
        sellerId: seller2.id,
        imageUrl: "https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?w=600",
        images: ["https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?w=600"],
        averageRating: "4.65",
        reviewCount: 14,
        isActive: true,
      },
      {
        name: "Terracotta Olive Bowl Set (6)",
        description:
          "Six small unglazed terracotta bowls perfect for olives, dips, nuts or spices. Rustic, hand-pinched edges. 8 cm diameter. Stack neatly when not in use.",
        price: "150.00",
        stockQuantity: 30,
        categoryId: catCeramics.id,
        sellerId: seller1.id,
        imageUrl: "https://images.unsplash.com/photo-1610701596007-11502861dcfa?w=600",
        images: ["https://images.unsplash.com/photo-1610701596007-11502861dcfa?w=600"],
        averageRating: "4.45",
        reviewCount: 20,
        isActive: true,
      },

      // ── More Spices ──────────────────────────────────────────────────────
      {
        name: "Ras El Hanout Spice Blend (150 g)",
        description:
          "Aromatic North African spice blend of over 20 spices – including cumin, coriander, cinnamon, cardamom and rose petals. The 'top of the shop' mix for tagines, couscous and grilled meats.",
        price: "70.00",
        stockQuantity: 65,
        categoryId: catSpices.id,
        sellerId: seller2.id,
        imageUrl: "https://images.unsplash.com/photo-1532336414038-cf19250c5757?w=600",
        images: ["https://images.unsplash.com/photo-1532336414038-cf19250c5757?w=600"],
        averageRating: "4.75",
        reviewCount: 33,
        isActive: true,
      },
      {
        name: "Saffron Threads – Premium Grade (2 g)",
        description:
          "Hand-picked, deep-red saffron threads with a high crocin content for intense colour and flavour. Vacuum-sealed in a glass vial. A little goes a long way in rice and seafood dishes.",
        price: "180.00",
        stockQuantity: 25,
        categoryId: catSpices.id,
        sellerId: seller1.id,
        imageUrl: "https://images.unsplash.com/photo-1599909533835-fe33dc8e3b97?w=600",
        images: ["https://images.unsplash.com/photo-1599909533835-fe33dc8e3b97?w=600"],
        averageRating: "4.90",
        reviewCount: 18,
        isActive: true,
      },
      {
        name: "Black Seed Oil – Cold Pressed (250 ml)",
        description:
          "Pure cold-pressed Nigella sativa (habba souda) oil, prized in traditional Egyptian medicine. Unrefined, with a peppery aroma. In a dark glass bottle with dropper.",
        price: "140.00",
        stockQuantity: 40,
        categoryId: catSpices.id,
        sellerId: seller2.id,
        imageUrl: "https://images.unsplash.com/photo-1556228720-195a672e8a03?w=600",
        images: ["https://images.unsplash.com/photo-1556228720-195a672e8a03?w=600"],
        averageRating: "4.65",
        reviewCount: 27,
        isActive: true,
      },
      {
        name: "Whole Cumin Seeds – Egyptian (200 g)",
        description:
          "Sun-dried whole cumin seeds from the Nile delta – noticeably more fragrant than supermarket varieties. Toast and grind for the freshest flavour. Resealable kraft pouch.",
        price: "45.00",
        stockQuantity: 90,
        categoryId: catSpices.id,
        sellerId: seller1.id,
        imageUrl: "https://images.unsplash.com/photo-1599909366516-6c1d5b1d2c66?w=600",
        images: ["https://images.unsplash.com/photo-1599909366516-6c1d5b1d2c66?w=600"],
        averageRating: "4.50",
        reviewCount: 31,
        isActive: true,
      },
    ])
    .returning();

  // ── Orders ───────────────────────────────────────────────────────────────
  console.log("  → orders");
  const [order1, order2, order3] = await db
    .insert(ordersTable)
    .values([
      {
        orderNumber: "SE-2024-001",
        customerId: customer1.id,
        status: "delivered",
        paymentMethod: "cash_on_delivery",
        deliveryAddress: {
          street: "15 Tahrir Square, Apt 3",
          district: "Downtown",
          city: "Cairo",
          postalCode: "11511",
          phone: "+20 12 5555 1234",
        },
        subtotal: "770.00",
        deliveryFee: "30.00",
        total: "800.00",
      },
      {
        orderNumber: "SE-2024-002",
        customerId: customer1.id,
        status: "shipped",
        paymentMethod: "fawry",
        deliveryAddress: {
          street: "15 Tahrir Square, Apt 3",
          district: "Downtown",
          city: "Cairo",
          postalCode: "11511",
          phone: "+20 12 5555 1234",
        },
        subtotal: "560.00",
        deliveryFee: "30.00",
        total: "590.00",
      },
      {
        orderNumber: "SE-2024-003",
        customerId: customer2.id,
        status: "processing",
        paymentMethod: "credit_card",
        deliveryAddress: {
          street: "42 Corniche El Nil",
          district: "Maadi",
          city: "Cairo",
          postalCode: "11431",
          phone: "+20 10 7777 8888",
        },
        subtotal: "430.00",
        deliveryFee: "30.00",
        total: "460.00",
      },
    ])
    .returning();

  // ── Order Items ──────────────────────────────────────────────────────────
  console.log("  → order items");
  await db.insert(orderItemsTable).values([
    // Order 1: wooden box + dates
    {
      orderId: order1.id,
      productId: products[0].id,
      productName: products[0].name,
      productImageUrl: products[0].imageUrl,
      price: "450.00",
      quantity: 1,
      subtotal: "450.00",
    },
    {
      orderId: order1.id,
      productId: products[5].id,
      productName: products[5].name,
      productImageUrl: products[5].imageUrl,
      price: "180.00",
      quantity: 1,
      subtotal: "180.00",
    },
    {
      orderId: order1.id,
      productId: products[11].id,
      productName: products[11].name,
      productImageUrl: products[11].imageUrl,
      price: "85.00",
      quantity: 1,
      subtotal: "85.00",
    },
    // Order 2: silver necklace
    {
      orderId: order2.id,
      productId: products[7].id,
      productName: products[7].name,
      productImageUrl: products[7].imageUrl,
      price: "560.00",
      quantity: 1,
      subtotal: "560.00",
    },
    // Order 3: tagine + karkade
    {
      orderId: order3.id,
      productId: products[10].id,
      productName: products[10].name,
      productImageUrl: products[10].imageUrl,
      price: "350.00",
      quantity: 1,
      subtotal: "350.00",
    },
    {
      orderId: order3.id,
      productId: products[12].id,
      productName: products[12].name,
      productImageUrl: products[12].imageUrl,
      price: "55.00",
      quantity: 1,
      subtotal: "55.00",
    },
  ]);

  // ── Order Status History ──────────────────────────────────────────────────
  console.log("  → order status history");
  await db.insert(orderStatusHistoryTable).values([
    { orderId: order1.id, status: "pending",    note: "Order placed" },
    { orderId: order1.id, status: "confirmed",  note: "Payment confirmed" },
    { orderId: order1.id, status: "processing", note: "Preparing your items" },
    { orderId: order1.id, status: "shipped",    note: "Handed to courier" },
    { orderId: order1.id, status: "delivered",  note: "Delivered successfully" },

    { orderId: order2.id, status: "pending",    note: "Order placed" },
    { orderId: order2.id, status: "confirmed",  note: "Fawry payment received" },
    { orderId: order2.id, status: "processing", note: "Preparing your items" },
    { orderId: order2.id, status: "shipped",    note: "On the way – ETA 2 days" },

    { orderId: order3.id, status: "pending",    note: "Order placed" },
    { orderId: order3.id, status: "confirmed",  note: "Payment confirmed" },
    { orderId: order3.id, status: "processing", note: "Preparing your items" },
  ]);

  // ── Reviews ──────────────────────────────────────────────────────────────
  console.log("  → reviews");
  await db.insert(reviewsTable).values([
    {
      productId: products[0].id,
      customerId: customer1.id,
      rating: 5,
      comment: "Absolutely stunning craftsmanship! The box arrived well-packed and looks even more beautiful in person.",
    },
    {
      productId: products[0].id,
      customerId: customer2.id,
      rating: 5,
      comment: "Bought as a gift – the recipient was delighted. The wood quality is excellent.",
    },
    {
      productId: products[2].id,
      customerId: customer1.id,
      rating: 5,
      comment: "The lantern creates the most magical atmosphere in the evening. Highly recommend!",
    },
    {
      productId: products[5].id,
      customerId: customer1.id,
      rating: 5,
      comment: "Best Medjool dates I've ever tasted – so fresh and plump. Will order again for Ramadan.",
    },
    {
      productId: products[5].id,
      customerId: customer2.id,
      rating: 5,
      comment: "Ordered 3 boxes as gifts. Everyone loved them. Fast delivery too!",
    },
    {
      productId: products[7].id,
      customerId: customer2.id,
      rating: 5,
      comment: "The cartouche looks beautiful and the engraving is very precise. Shipping was fast!",
    },
    {
      productId: products[10].id,
      customerId: customer2.id,
      rating: 5,
      comment: "Made the most amazing koshari in this tagine. Perfect size for two people.",
    },
    {
      productId: products[12].id,
      customerId: customer1.id,
      rating: 5,
      comment: "The karkade is so fragrant! Makes a wonderful iced tea. Very generous portion.",
    },
  ]);

  console.log("✅ Seed complete!");
  const productsByCategory = products.reduce<Record<string, number>>((acc, p) => {
    acc[p.categoryId] = (acc[p.categoryId] ?? 0) + 1;
    return acc;
  }, {});
  console.log(`   Categories: 6`);
  console.log(`   Users: 5 (2 sellers, 2 customers, 1 admin)`);
  console.log(`   Products: ${products.length}`);
  console.log(`     • Handicrafts: ${productsByCategory[catHandicrafts.id] ?? 0}`);
  console.log(`     • Textiles:    ${productsByCategory[catTextiles.id] ?? 0}`);
  console.log(`     • Food:        ${productsByCategory[catFood.id] ?? 0}`);
  console.log(`     • Jewelry:     ${productsByCategory[catJewelry.id] ?? 0}`);
  console.log(`     • Ceramics:    ${productsByCategory[catCeramics.id] ?? 0}`);
  console.log(`     • Spices:      ${productsByCategory[catSpices.id] ?? 0}`);
  console.log(`   Orders: 3`);
  console.log(`   Reviews: 8`);

  await pool.end();
}

seed().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
