/* =====================================================================
 *  NỘI DUNG CÓ THỂ CHỈNH SỬA — EDITABLE CONTENT
 *  ---------------------------------------------------------------------
 *  Toàn bộ chữ hiển thị trên trang nằm ở file này.
 *  Muốn đổi tên, xưng hô (anh/em), lời chúc hay thêm ảnh: chỉ cần sửa ở đây.
 *
 *  Thêm ảnh: bỏ ảnh vào thư mục /public/images/ rồi điền đường dẫn
 *  vào trường `image` của lá thư, ví dụ: image: '/images/memory-1.jpg'
 *  (Nếu ảnh không tồn tại, trang sẽ tự ẩn khung ảnh — không bị lỗi.)
 *
 *  Thêm nhạc: bỏ file nhạc vào /public/music/bgm.mp3
 *  (Không có file thì trang tự phát hộp nhạc Giáng Sinh tổng hợp.)
 * ===================================================================== */

export interface MemoryLetter {
  id: number;
  orbLabel: string;
  chapter: string;
  title: string;
  subtitle: string;
  paragraphs: string[];
  quote: string;
  signature: string;
  image?: string; // Optional: put photo in /public/images/ and add path like '/images/photo1.jpg'
}

/** Thông tin chung của trang */
export const SITE_CONFIG = {
  /** Tên người nhận (hiển thị to ở màn hình mở đầu) */
  recipientName: "Nguyễn Mỹ Phương",
  /** Tên gọi thân mật */
  nickname: "người đẹp",
  /** Tên người gửi */
  senderName: "Khôi",
  holidayLabel: "Giáng Sinh 2026",
  /** Dòng chữ nhỏ phía trên tên ở màn hình mở đầu */
  introEyebrow: "GỬI ĐẾN MỘT NGƯỜI ĐẶC BIỆT • NOEL 2026",
  introSubtitle: "Có một vũ trụ Giáng Sinh nhỏ anh làm riêng cho người đẹp...",
  introHint: "Nhấn giữ trái tim để thắp sáng đêm Noel",
  introTapHint: "Giữ lâu thêm một chút nữa nhé ✨",
  /** Dòng chào ở thanh trên cùng */
  headerGreeting: "Merry Christmas, Mỹ Phương ✨",
  finaleTitle: "Merry Christmas, Người Đẹp ✨",
  finaleMessage:
    "Chúc Nguyễn Mỹ Phương một mùa Giáng Sinh thật ấm áp, bình yên và lúc nào cũng cười thật tươi nhé!",
  finaleCta: "Nhận lời chúc & Thắp sáng trái tim ✨",
  screenshotLabel: "Chụp màn hình lưu niệm",
  /** Gợi ý hiển thị khi mới vào vũ trụ 3D */
  universeHint: "Chạm vào những ngôi sao đang bay để đọc thư nhé ✦",
};

/** Nhãn của các nút đổi hình trong thanh điều khiển */
export const SHAPE_LABELS = {
  tree: { emoji: "🎄", label: "Cây Thông" },
  heart: { emoji: "💖", label: "Trái Tim" },
  galaxy: { emoji: "🌌", label: "Vũ Trụ" },
} as const;

/** 4 lá thư tương ứng 4 ngôi sao kỷ niệm */
export const MEMORY_LETTERS: MemoryLetter[] = [
  {
    id: 1,
    orbLabel: "01 • Người đẹp",
    chapter: "Ngôi sao thứ nhất",
    title: "Gửi người đẹp Nguyễn Mỹ Phương",
    subtitle: "Lý do phía sau một cái tên gọi quen thuộc",
    paragraphs: [
      "Hôm nay là Giáng Sinh rồi, anh không giỏi nói mấy lời quá hoa mỹ, nên anh muốn tự tay gói ghém một chút ánh sáng, một chút tuyết rơi và cả những điều thật lòng nhất của mình vào vũ trụ nhỏ này để tặng em.",
      "Nhiều lúc anh cứ hay gọi Phương là “người đẹp”, nghe thì tưởng như đang trêu cho vui thôi, nhưng thật ra trong mắt anh em xinh thật — một kiểu xinh xắn rất riêng khiến mỗi lần nhìn thấy là mọi mệt mỏi trong ngày tự nhiên dịu lại hẳn.",
      "Giữa rất nhiều người đi ngang qua cuộc sống này, được quen biết và ở cạnh trò chuyện với em là một trong những điều may mắn và đáng trân trọng nhất với anh trong năm nay.",
    ],
    quote: "Giáng Sinh có hàng nghìn ánh đèn rực rỡ, nhưng nụ cười của em vẫn là thứ sáng nhất.",
    signature: "Người hay gọi em là người đẹp",
    // image: "/images/memory-1.jpg",
  },
  {
    id: 2,
    orbLabel: "02 • Hôm ấy",
    chapter: "Ngôi sao thứ hai",
    title: "King BBQ, Nhà Tù Hạnh Phúc & Một Cái Nắm Tay",
    subtitle: "Một buổi hẹn tưởng bình thường mà nhớ mãi không quên",
    paragraphs: [
      "Anh vẫn nhớ rất rõ buổi tụi mình đi chơi hôm ấy — từ lúc ngồi ăn nướng xèo xèo ở King BBQ Vincom Biên Hòa, cho đến lúc cùng nhau vào rạp xem bộ phim Nhà Tù Hạnh Phúc.",
      "Thú thật là nội dung phim hay tới đâu anh cũng không nhớ bằng khoảnh khắc anh được nắm tay em trong rạp. Bàn tay em vừa ấm áp, vừa mềm mại, cảm giác lúc đó vừa hồi hộp, vừa bình yên đến lạ.",
      "Có những khoảnh khắc nhỏ xíu thôi nhưng tự nhiên lại ở trong trí nhớ rất lâu. Và cái nắm tay hôm ấy chính là một trong những kỷ niệm ngọt ngào nhất mà anh luôn muốn giữ thật kỹ.",
    ],
    quote: "Nắm tay em hôm đó, tự nhiên thấy mùa đông ngoài kia chẳng còn lạnh chút nào nữa.",
    signature: "Vẫn nhớ cảm giác ấm áp hôm ấy",
    // image: "/images/memory-2.jpg",
  },
  {
    id: 3,
    orbLabel: "03 • Chuyến xe về",
    chapter: "Ngôi sao thứ ba",
    title: "Đoạn Đường Về & Lời Nhắc 'Ôm Kẻo Ngã'",
    subtitle: "Chỉ ước đèn đỏ lâu hơn một chút, đường về dài thêm một đoạn",
    paragraphs: [
      "Lúc chở em về sau buổi đi chơi, tụi mình cũng chỉ kể nhau nghe vài câu chuyện vu vơ đời thường thôi, vậy mà không hiểu sao anh lại thấy vui và thoải mái đến thế.",
      "Nhớ cái lúc anh bảo em ôm anh kẻo ngã trên xe không? Nói ra thì có vẻ hơi tranh thủ một tí, nhưng thật lòng lúc đó vừa muốn em ngồi thật chắc cho an toàn, vừa có một chút ích kỷ nhỏ xíu là muốn cảm nhận em ở ngay phía sau mình.",
      "Cảm ơn em vì đã khiến một đoạn đường quen thuộc ở Biên Hòa hôm đó trở thành một chuyến xe mà anh chỉ muốn chạy thật chậm.",
    ],
    quote: "Đường về nhà hôm ấy chẳng xa, chỉ là ở cạnh em nên thời gian trôi nhanh quá.",
    signature: "Tài xế riêng luôn sẵn sàng chở em đi chơi",
    // image: "/images/memory-3.jpg",
  },
  {
    id: 4,
    orbLabel: "04 • Giáng Sinh",
    chapter: "Ngôi sao cuối cùng",
    title: "Điều Ước Đêm Giáng Sinh",
    subtitle: "Chúc em luôn rạng rỡ, và cho anh cơ hội đi cùng em thêm nhiều mùa nữa",
    paragraphs: [
      "Bước sang mùa Giáng Sinh này, anh chúc Nguyễn Mỹ Phương lúc nào cũng thật khỏe mạnh, bình an, gặp nhiều niềm vui và luôn giữ mãi nét đáng yêu khiến người khác nhìn là thương như bây giờ.",
      "Anh không hứa sẽ mang lại cho em cả thế giới lộng lẫy ngoài kia, nhưng anh hứa sẽ luôn chân thành, luôn lắng nghe và sẵn sàng xuất hiện bất cứ khi nào em cần một người đi ăn ngon, xem một bộ phim hay, hay đơn giản là chở em dạo phố hóng gió.",
      "Mong rằng sau Giáng Sinh này, tụi mình sẽ còn có thêm thật nhiều buổi hẹn nữa, để vũ trụ này không chỉ dừng lại ở 4 ngôi sao kỷ niệm mà sẽ đầy ắp những câu chuyện của riêng hai đứa mình.",
    ],
    quote: "Giáng Sinh an lành nhé, người đẹp của anh. ❤️",
    signature: "Chân thành, Khôi",
    // image: "/images/memory-4.jpg",
  },
];
