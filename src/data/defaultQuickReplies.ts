import type { PropertyProfile, QuickReplyItem } from "../types";

export const RECOMMENDATIONS_IMAGE_URL = "/assets/aistudio/image_fd4fc097.png";

export const FULL_RESTAURANT_LIST_TEXT = `Restaurants, Cafés & Bars we recommend around PaChasi Bungalows:

In walking distance:
• Lay Lagom Cafe Bar Restaurant – Right opposite the resort, great food, coffee & cocktails, beachfront terrace: https://maps.app.goo.gl/bUBboi1h74JbRYdd6?g_st=ic
• Little King of Bread – Coffee, juices & bakery (takeaway available): https://maps.app.goo.gl/F38GVW4S4wPfhZfr7?g_st=ic
• Krua Bang Por Restaurant – Original Thai & seafood right on the beach: https://maps.app.goo.gl/8DzSErHfLaibmrkw6?g_st=ic
• 4 Monkeys Bar & Restaurant – Cosy café & restaurant with beachfront terrace: https://maps.app.goo.gl/hUCao8SoJaEPw9c89?g_st=ic
• Siriphoca Mr. Adul – Affordable, delicious Thai food on the beach (7 AM – 5 PM): https://maps.app.goo.gl/XpiDxFjW2gHonsCc6?g_st=ic
• Pad Thai – Great local Thai food, friendly family business beside 7-Eleven: https://maps.app.goo.gl/yDP81Rg1gbHAp4wJ7?g_st=ic
• Wanngram – Exceptional Thai dining (reservation recommended): https://maps.app.goo.gl/bqbgp25ZvZcfp9UJ7?g_st=ic
• Hug Samui – Upscale Thai & European cuisine on the beach with pool: https://maps.app.goo.gl/qH1z3NtFqiDkqxG46?g_st=ic
• Malie Eatery Samui – Delicious, affordable local lunch spot: https://maps.app.goo.gl/zS9GdQhLwf5VK6Z69?g_st=ic

About 15 minutes drive away:
• MiCasa Art Cafe – Chill café at Hin Lad Waterfall with good food & art: https://maps.app.goo.gl/3GMrYTL6DTXP7tPa9?g_st=ic
• For Rest Bar – Great spot for sundowners: https://maps.app.goo.gl/dpvaNBuANqyWXHiT9?g_st=ic
• Baannairai Farm & Cafe – Lovely cakes & healthy food: https://maps.app.goo.gl/ezm6ueh41XCMmLSu5?g_st=ic
• KHANG BAAN SAMUI Café – Art café with great cakes, coffee & vintage shop: https://maps.app.goo.gl/P8CwR3QqVEnjvnTp6
• Mr. Dee Chilling Hill Bar – Jungle hilltop garden, good food & cooking workshops: https://maps.app.goo.gl/6ww8gBTZb9BEGqKG8?g_st=ic
• I-Talay Beach Bar – Great food & sunset at Lipa Noi Beach: https://maps.app.goo.gl/6d9jAGWpSFVLqACdA?g_st=ic
• Treehouse Silent Beach – Cosy resort restaurant at Maenam Beach: https://maps.app.goo.gl/qRGPYRmkoK8GMmuc9?g_st=ic`;

export const DEFAULT_QUICK_REPLIES: QuickReplyItem[] = [
  {
    id: "qr-welcome-checkin",
    title: "1. ทักทายก่อนเข้าพัก + เสนอจองแท็กซี่",
    category: "pre_arrival",
    englishText: `Hello,

My name is Apple, and I am part of the team at PaChasi Bungalows. I will be happy to assist you with your check-in 🙏

Would you like me to help arrange a taxi for you?

Feel free to contact me anytime on WhatsApp: +66 84 210 1881

Warm regards,
Apple`,
    thaiMeaning:
      "สวัสดีค่ะ ชื่อเปิ้ล เป็นทีมผู้ดูแลของ PaChasi Bungalows ยินดีช่วยดูแลเรื่องเช็กอินให้ค่ะ ต้องการให้ช่วยจองแท็กซี่ให้ไหมคะ สามารถติดต่อได้ตลอดทาง WhatsApp: +66 84 210 1881 ด้วยความเคารพ เปิ้ล",
    improvementNote:
      "แก้คำผิด thbe → the, What number ± → WhatsApp: +, ปรับ handle check-in และ With respect ให้สุภาพเป็นธรรมชาติแบบงานบริการ",
  },
  {
    id: "qr-restaurant-recs",
    title: "2. แนะนำร้านอาหารและคาเฟ่ใกล้ที่พัก",
    category: "during_stay",
    englishText: `Hello,

Here are some recommendations for lovely restaurants, cafés, and bars around PaChasi Bungalows. Hope you enjoy them! 😊`,
    thaiMeaning:
      "สวัสดีค่ะ นี่คือรายชื่อร้านอาหาร คาเฟ่ และบาร์น่าไปรอบๆ PaChasi Bungalows ค่ะ ขอให้เอร็ดอร่อยและสนุกนะคะ",
    improvementNote:
      "เติมคำทักทาย ขึ้นต้นตัวพิมพ์ใหญ่ และปรับประโยคให้ดูอบอุ่นพร้อมแนบภาพรายชื่อร้าน + ปุ่มคัดลอกลิงก์แผนที่ครบทุกร้าน",
    imageUrl: RECOMMENDATIONS_IMAGE_URL,
    extraCopyLabel: "คัดลอกรายชื่อร้าน + ลิงก์ทั้งหมด",
    extraCopyText: FULL_RESTAURANT_LIST_TEXT,
  },
  {
    id: "qr-arrival-time",
    title: "3. ถามเวลาที่จะมาถึงวันนี้",
    category: "pre_arrival",
    englishText: `Hello,

May I kindly know your expected arrival time today, please?`,
    thaiMeaning: "สวัสดีค่ะ รบกวนขอทราบเวลาที่คาดว่าจะเดินทางมาถึงในวันนี้หน่อยได้ไหมคะ",
    improvementNote:
      "แก้ expect → expected และใส่เครื่องหมายจุลภาคก่อน please ให้ถูกหลักไวยากรณ์",
  },
  {
    id: "qr-checkout-time",
    title: "4. ถามเวลาเช็กเอาต์พรุ่งนี้",
    category: "check_out",
    englishText: `Hello,

May I know what time you plan to check out tomorrow, please?`,
    thaiMeaning:
      "สวัสดีค่ะ รบกวนขอทราบเวลาที่วางแผนว่าจะเช็กเอาต์ในวันพรุ่งนี้หน่อยได้ไหมคะ",
    improvementNote:
      "แก้ไวยากรณ์ประโยคคำถามซ้อน what time do you plan → what time you plan และตัดจุดไข่ปลาออกให้เรียบร้อย",
  },
  {
    id: "qr-checkout-farewell",
    title: "5. ส่งแขกตอนเช็กเอาต์ + แจ้งวางกุญแจในห้อง",
    category: "check_out",
    englishText: `Good morning,

I hope you enjoyed your stay with us at PaChasi Bungalows.

Please leave the key on the table in the room when you check out.

Wishing you a safe and smooth journey ahead! 🙏`,
    thaiMeaning:
      "สวัสดีตอนเช้าค่ะ หวังว่าคุณจะมีความสุขกับการเข้าพักที่ PaChasi Bungalows นะคะ ตอนเช็กเอาต์รบกวนวางกุญแจไว้บนโต๊ะในห้องได้เลยค่ะ ขอให้เดินทางปลอดภัยและราบรื่นนะคะ",
    improvementNote:
      "แก้ in room → in the room, แก้คำผิด Withing → Wishing และเลือกช่วงเวลาทักทาย (เช้า/บ่าย/เย็น) อัตโนมัติ",
    supportsTimeGreeting: true,
  },
  {
    id: "qr-google-maps",
    title: "6. ส่งพิกัดแผนที่ PaChasi Bungalows",
    category: "pre_arrival",
    englishText: `Here is the Google Maps location for PaChasi Bungalows:
https://maps.app.goo.gl/MiQx75FSFLLZmy9c8`,
    thaiMeaning: "นี่คือพิกัดแผนที่ Google Maps ของ PaChasi Bungalows ค่ะ",
    improvementNote:
      "เพิ่มข้อความนำสั้นๆ พร้อมปุ่มคัดลอกเฉพาะลิงก์แผนที่แยกไว้ให้เลือกใช้ตามสะดวก",
    extraCopyLabel: "คัดลอกเฉพาะลิงก์",
    extraCopyText: "https://maps.app.goo.gl/MiQx75FSFLLZmy9c8",
  },
];

export const DEFAULT_PACHASI_PROFILE: PropertyProfile = {
  propertyName: "PaChasi Bungalows",
  propertyType: "villa",
  hostName: "Apple",
  locationAndDirections:
    "PaChasi Bungalows, Koh Samui — Google Maps: https://maps.app.goo.gl/MiQx75FSFLLZmy9c8 (samui-bungalows.com)",
  checkInTime: "",
  checkOutTime: "",
  checkInDetails:
    "Apple (Team Assistant) handles check-in and can help arrange a taxi for guests. For check-out, guests can leave the key on the table in the room.",
  wifiInfo: "",
  facilitiesAndBreakfast: "",
  guestServices: "บริการช่วยจองแท็กซี่รับ-ส่ง และแนะนำร้านอาหาร คาเฟ่ บาร์ใกล้ที่พัก",
  houseRules: "",
  emergencyContact: "WhatsApp: +66 84 210 1881 (Apple)",
  customItems: [
    {
      id: "pachasi-website",
      label: "เว็บไซต์ที่พัก",
      value: "samui-bungalows.com",
    },
  ],
};
