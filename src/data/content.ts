export interface MemorySlide {
  image: string;
  imageCaption: string;
  /** Optional CSS object-position override (defaults to "50% 22%" in LetterModal) */
  imagePosition?: string;
  sticker: string;
  text: string;
  /** 1–2 short key phrases inside `text` to highlight with a pastel pink marker stroke */
  emphasis?: string[];
  highlight?: string;
  signature?: string;
  nextButtonText: string;
}

export interface MemoryChapter {
  id: number;
  orbLabel: string;
  dateTag: string;
  title: string;
  coverImage: string;
  slides: MemorySlide[];
}

export const SITE_CONFIG = {
  recipientName: "Nguyễn Mỹ Phương",
  introEyebrow: "25 • 12 • 2026",
  introSubtitle: "Có một góc Giáng Sinh màu hồng nhỏ tui làm riêng cho người đẹp nè. Nhấn giữ trái tim để mở nhé 🫶",
  senderName: "Khôi",
};

export interface HeartPhotoItem {
  url: string;
  /** Vertical UV bias in [0..1] (0 = bottom-aligned, 0.5 = centered, 1 = top-aligned / more headroom) */
  verticalBias: number;
}

/** Solo portraits of Phương displayed inside the 3D Crystal Heart Core (tap to cycle). */
export const HEART_CENTER_PHOTOS: string[] = [
  "/images/phuong-pink-hydrangea-heart.jpg",
  "/images/phuong-christmas-bears.jpg",
  "/images/phuong-kimono-pink.jpg",
  "/images/phuong-closeup-upright.jpg",
  "/images/phuong-ao-dai.jpg",
];

/** 5 mini Polaroids of Phương gently orbiting around the 3D Heart. */
export const HEART_ORBIT_PHOTOS: string[] = [
  "/images/phuong-red-flowers.jpg",
  "/images/phuong-koi-pond.jpg",
  "/images/phuong-frame-smile.jpg",
  "/images/phuong-winter-garden.jpg",
  "/images/phuong-pinwheel.jpg",
];

export const MEMORY_CHAPTERS: MemoryChapter[] = [
  {
    id: 1,
    orbLabel: "01 • Đá note",
    dateTag: "Khởi đầu bất ngờ",
    title: "Từ 'đề xuất bạn bè' tới màn đá note xuyên đêm",
    coverImage: "/images/phuong-ao-dai.jpg",
    slides: [
      {
        image: "/images/phuong-ao-dai.jpg",
        imageCaption: "Ghé xem chơi chơi ai ngờ đẹp thiệt 😳",
        sticker: "/stickers/sticker-flower-cat.png",
        text: "Ban đầu lướt FB thấy đề xuất bạn bè, tui ghé xem chơi chơi thôi ai ngờ thấy người đẹp thiệt 😳. Mấy bữa sau thấy story có bạn học cấp 2 của tui là Trúc, nhắn hỏi mới biết là bạn Trúc — lúc đó nhìn hai bà giống nhau quá trời tưởng chị em họ hàng luôn á 🤡.",
        emphasis: ["thấy người đẹp thiệt", "tưởng chị em họ hàng luôn á"],
        signature: "— ấn tượng đầu tiên —",
        nextButtonText: "Xong sao nữa nè →"
      },
      {
        image: "/images/phuong-window-smile.jpg",
        imageCaption: "Duyệt kết bạn nhanh bất ngờ luôn 🫣",
        sticker: "/stickers/sticker-camera-cat.png",
        text: "Xong tui bấm kết bạn thử, không nhớ tốc độ bà duyệt bao nhiêu giây mà nhanh bất ngờ luôn 🫣. Tối đó thấy bà đăng note, tui đá note chọc chơi thôi ai ngờ bà cũng để ý thật, thế là hai đứa đá qua đá lại hết 1–2 đêm 🐧.",
        emphasis: ["nhanh bất ngờ luôn", "đá qua đá lại hết 1–2 đêm"],
        signature: "— mấy đêm đá note —",
        nextButtonText: "Đọc tiếp khúc nhắn tin →"
      },
      {
        image: "/images/phuong-pinwheel.jpg",
        imageCaption: "Thẳng thắn & dễ thương theo cách riêng 🫶",
        sticker: "/stickers/sticker-flower-cat.png",
        text: "Đá note hoài thấy hơi mệt nên tui đánh liều nhắn tin trước luôn 😋. Mà lạ lắm nha, nhắn tin đêm với bà tự nhiên thấy vui ngang — ở cạnh một người thẳng thắn, không kiểu bánh bèo mà có nét dễ thương riêng như bà làm tui thoải mái cực kỳ 🫶.",
        emphasis: ["có nét dễ thương riêng", "thoải mái cực kỳ"],
        highlight: "Ở cạnh bà tui thấy thoải mái vì chẳng ai phải diễn vai gì cả.",
        signature: "— Khôi —",
        nextButtonText: "Mở khóa mảnh số 2 →"
      }
    ]
  },
  {
    id: 2,
    orbLabel: "02 • Chuyến xe đầu",
    dateTag: "Lần đầu đón bà",
    title: "Chuyến xe đầu tiên & lý do tui luôn chủ động",
    coverImage: "/images/phuong-ao-dai-desk.jpg",
    slides: [
      {
        image: "/images/phuong-ao-dai-desk.jpg",
        imageCaption: "Hên sao hôm đó được về sớm 🫶",
        sticker: "/stickers/sticker-envelope-cat.png",
        text: "Nhớ bữa bà đi học mà mẹ bà bị ốm không ai đón, phải tự đi xe bus rồi bắt xe về không? Tui nghe thấy bất tiện quá, hên sao hôm đó tui đi làm được về sớm nên chạy qua đón người đẹp về luôn 🫶.",
        emphasis: ["chạy qua đón người đẹp về luôn"],
        signature: "— chuyến xe bất ngờ —",
        nextButtonText: "Còn một chuyện trùng hợp nữa →"
      },
      {
        image: "/images/phuong-winter-garden.jpg",
        imageCaption: "Trái đất tròn thiệt sự 🗿",
        sticker: "/stickers/sticker-camera-cat.png",
        text: "Đó là lần đầu tui hẹn gặp riêng để chở bà về, cũng là lần đầu phát hiện nhà bà gần ngay nhà bạn học chung với tui hồi ở FPT luôn 🗿.",
        emphasis: ["lần đầu tui hẹn gặp riêng để chở bà về"],
        signature: "— duyên ngẫu nhiên —",
        nextButtonText: "Lý do tui hay chủ động →"
      },
      {
        image: "/images/phuong-pink-hydrangea.jpg",
        imageCaption: "Muốn giúp bà thấy bình yên hơn 💗",
        sticker: "/stickers/sticker-envelope-cat.png",
        text: "Nhiều lúc thấy tui hay chủ động, thật ra không chỉ vì muốn gặp bà nhiều hơn đâu. Tui biết bà cũng từng trải qua những chuyện không vui hay mấy lần hụt hẫng trước đây, nên tui muốn dùng cách riêng của mình để quan tâm và giúp bà thấy bình yên hơn.",
        emphasis: ["giúp bà thấy bình yên hơn"],
        highlight: "Đoạn đường phía trước có chông gai cỡ nào tui vẫn muốn thử đi cùng bà 💗.",
        signature: "— Khôi —",
        nextButtonText: "Mở khóa mảnh số 3 →"
      }
    ]
  },
  {
    id: 3,
    orbLabel: "03 • 13/12 King BBQ",
    dateTag: "Chủ Nhật 13/12",
    title: "Hủy sân cầu lông để đi 'mãn nguyện'",
    coverImage: "/images/date-kingbbq-selfie.jpg",
    slides: [
      {
        image: "/images/date-kingbbq-table.jpg",
        imageCaption: "King BBQ Vincom Biên Hòa 😋",
        sticker: "/stickers/sticker-camera-cat.png",
        text: "Hôm 13/12 ban đầu tui tính rủ bà đi đánh cầu lông đó chứ 🥸. Mà nghĩ lại bà đi làm đã mệt rồi còn bắt chạy sân cầu nữa thì đuối lắm, nên tui dẹp kế hoạch đặt sân luôn — chỉ muốn người đẹp được đi chơi thật vui và ăn ngon thôi 😋.",
        emphasis: ["người đẹp được đi chơi thật vui và ăn ngon thôi"],
        signature: "— Chủ Nhật 13/12 —",
        nextButtonText: "Bí mật nhỏ của tui nè 😳 →"
      },
      {
        image: "/images/date-kingbbq-selfie.jpg",
        imageCaption: "Lần đầu rủ được người khác giới đi riêng 🤡",
        sticker: "/stickers/sticker-heart-cat.png",
        text: "Thú thật với bà một bí mật nè: đó là lần đầu tiên tui rủ được một bạn khác giới đi chơi riêng luôn đó 😳. Trước giờ toàn đi với mấy ông bạn chán phèo à 🤡.",
        emphasis: ["lần đầu tiên tui rủ được một bạn khác giới đi chơi riêng"],
        signature: "— bí mật nhỏ của tui —",
        nextButtonText: "Coi Locket 5 sao của bà nè →"
      },
      {
        image: "/images/date-kingbbq-locket.jpg",
        imageCaption: "Caption: 'Mãn nguyện rồi :))' & Kitty 5 sao",
        sticker: "/stickers/sticker-bouquet-cat.png",
        text: "Thấy bà ngồi ăn King BBQ chụp Locket ghi 'Mãn nguyện rồi :))' rồi chấm bó hoa Hello Kitty 5 sao, cảm giác được chăm sóc người mình thích hôm đó tự nhiên làm tui thấy ngày hôm đó vui và trọn vẹn cực kỳ luôn 🫶.",
        emphasis: ["Mãn nguyện rồi :))", "vui và trọn vẹn cực kỳ"],
        highlight: "Được bảo vệ và chăm sóc người mình thích là cảm giác đặc biệt nhất.",
        signature: "— Khôi —",
        nextButtonText: "Mở khóa mảnh số 4 →"
      }
    ]
  },
  {
    id: 4,
    orbLabel: "04 • Rạp phim & Khăn giấy",
    dateTag: "Nhà Tù Hạnh Phúc",
    title: "Cái nắm tay & câu chuyện tờ khăn giấy",
    coverImage: "/images/date-cinema-mirror.jpg",
    slides: [
      {
        image: "/images/date-cinema-mirror.jpg",
        imageCaption: "Nhà Tù Hạnh Phúc • Tay bà vừa ấm vừa mềm 🫣",
        sticker: "/stickers/sticker-heart-cat.png",
        text: "Ăn xong tụi mình qua rạp coi Nhà Tù Hạnh Phúc. Phim công nhận hay, nhưng lúc được nắm tay bà trong rạp — bàn tay vừa ấm vừa mềm — thú thật đầu tui trống rỗng mất mấy nhịp, quên luôn cả đoạn phim lúc đó 🫣.",
        emphasis: ["bàn tay vừa ấm vừa mềm", "quên luôn cả đoạn phim lúc đó"],
        signature: "— tối hôm 13/12 —",
        nextButtonText: "Khúc tui nhớ nhất trong rạp →"
      },
      {
        image: "/images/date-cinema-movie.jpg",
        imageCaption: "Chuyện tờ khăn giấy chuẩn bị sẵn 🫶",
        sticker: "/stickers/sticker-envelope-cat.png",
        text: "Khúc tui nhớ nhất là lúc thấy bà rơi lệ. Lúc đó tui thấy thương bà ghê, bối rối không biết làm sao luôn, muốn tự tay lau nước mắt cho bà liền, mà ngặt nỗi tay ăn nướng xong chưa kịp rửa nên hem dám chạm lên mặt bà 😅. Tui chỉ dám đưa khăn giấy chuẩn bị sẵn, rồi cầm lại giấy bà lau cất tới lúc về mới vứt — chứ vứt lại rạp tội mấy cô chú dọn dẹp lắm, tui cũng đi làm nên hiểu cực kỳ 🫶.",
        emphasis: ["tay ăn nướng xong chưa kịp rửa nên hem dám chạm lên mặt bà"],
        highlight: "Phim hay tới đâu cũng chưa bằng sự quan tâm tui muốn dành cho bà.",
        signature: "— chi tiết nhỏ tui nhớ mãi —",
        nextButtonText: "Tới đoạn đường chở bà về →"
      },
      {
        image: "/images/gift-khoi-holding.jpg",
        imageCaption: "Cứ ôm tui kẻo ngã nha 🫢💗",
        imagePosition: "50% 8%",
        sticker: "/stickers/sticker-heart-cat.png",
        text: "Lúc chở bà về, kể nhau nghe mấy chuyện vu vơ thôi mà vui ghê. Cái câu 'ôm tui kẻo ngã' nói cho có lý do an toàn vậy thôi chứ thật ra tại tui muốn được ôm người đẹp thêm xíu đó 🫢💗.",
        emphasis: ["muốn được ôm người đẹp thêm xíu đó"],
        signature: "— Khôi —",
        nextButtonText: "Mở khóa mảnh số 5 →"
      }
    ]
  },
  {
    id: 5,
    orbLabel: "05 • 15/12 & Điều để ý",
    dateTag: "15 tháng 12",
    title: "Pha 'scam' của Google Maps & góc bình yên",
    coverImage: "/images/food-miquang-locket.jpg",
    slides: [
      {
        image: "/images/food-miquang-locket.jpg",
        imageCaption: "Vẫn được bà chấm 5 sao 'Tuyệt vời' 😋",
        sticker: "/stickers/sticker-flower-cat.png",
        text: "Tới hôm 15/12 mua đồ ăn cho bà ở quán mà bị Google Maps nó 'scam' chỉ đi lòng vòng mất quá trời thời gian 🤡. May là bà vẫn khen ngon, mỗi tội phải tự bóc vỏ tôm... tui xin lũi người đẹp vì những sự bất tiện này nha 😅, lần sau tui rút kinh nghiệm kiếm chỗ ngon hơn bù lại!",
        emphasis: ["tui xin lũi người đẹp vì những sự bất tiện này nha"],
        signature: "— lần sau tui bù nha —",
        nextButtonText: "Mấy điều nhỏ xíu tui hay để ý →"
      },
      {
        image: "/images/phuong-window-calm.jpg",
        imageCaption: "Hiểu bà qua từng điều nhỏ xíu 🥸",
        sticker: "/stickers/sticker-bouquet-cat.png",
        text: "Tui biết bà ít khi tự nói ra mình muốn gì hay đang buồn chuyện gì, nên tui hay âm thầm để ý mấy bài bà đăng lại trên TikTok hay story Facebook để hiểu bà hơn một chút 🥸.",
        emphasis: ["âm thầm để ý", "hiểu bà hơn một chút"],
        signature: "— lắng nghe bà theo cách riêng —",
        nextButtonText: "Gửi những lúc bà mệt →"
      },
      {
        image: "/images/phuong-lake-sunset.jpg",
        imageCaption: "Đừng gồng một mình nhé 💗",
        sticker: "/stickers/sticker-envelope-cat.png",
        text: "Nên mấy lúc bà thấy mệt, tự ti hay tụt mood thì cứ quăng qua tui nghe, đừng gồng một mình. Dù có lúc bà bận hay ít nhắn hơn bình thường, tui vẫn ở đây và tình cảm của tui vẫn vậy, không đổi đâu 💗.",
        emphasis: ["đừng gồng một mình", "tình cảm của tui vẫn vậy, không đổi đâu"],
        highlight: "Ngoài kia bà mạnh mẽ đủ rồi. Lúc nào mệt cứ ở đây, tui không đánh giá cũng không bỏ đi đâu.",
        signature: "— Khôi —",
        nextButtonText: "Mở khóa mảnh cuối cùng →"
      }
    ]
  },
  {
    id: 6,
    orbLabel: "06 • Noel 25/12",
    dateTag: "25 tháng 12, 2026",
    title: "Chân tình vụng về & quyền chọn ở bà",
    coverImage: "/images/phuong-christmas-bears.jpg",
    slides: [
      {
        image: "/images/phuong-christmas-bears.jpg",
        imageCaption: "Hơi vụng về nhưng 100% thật lòng 🤡😅",
        sticker: "/stickers/sticker-heart-cat.png",
        text: "Tính ra từ hôm 13/12 tới giờ tụi mình mới nhắn tin qua lại thôi mà tui đã thổ lộ tình cảm rồi, công nhận tui cũng nhanh thật chứ 🤡😅. Nhưng tui muốn bà biết là tuy tui hơi vụng về, mọi thứ tui trao cho người đẹp đều là chân tình, thật lòng 100%, có sao nói vậy giống tính bà luôn.",
        emphasis: ["thật lòng 100%, có sao nói vậy giống tính bà luôn"],
        signature: "— 100% thật lòng —",
        nextButtonText: "Lời chúc thực tế nhất nè →"
      },
      {
        image: "/images/phuong-graduation.jpg",
        imageCaption: "Chúc Nguyễn Mỹ Phương thật an lành & đủ đầy 2026 💗",
        sticker: "/stickers/sticker-bouquet-cat.png",
        text: "Giáng Sinh 2026 chúc Nguyễn Mỹ Phương luôn giữ được cá tính riêng, bớt tự ti lại, lúc nào cũng vui vẻ bình an — và kiếm thật nhiều tiền để thích món gì màu hồng là mua luôn không cần nhìn giá 💗🫶.",
        emphasis: ["thích món gì màu hồng là mua luôn không cần nhìn giá"],
        signature: "— chúc người đẹp luôn tỏa sáng —",
        nextButtonText: "Lời cuối cho hôm nay 25/12 →"
      },
      {
        image: "/images/phuong-frame-smile.jpg",
        imageCaption: "Chúc tụi mình có buổi 25/12 thật vui 🫶",
        sticker: "/stickers/sticker-bouquet-cat.png",
        text: "Hy vọng buổi đi chơi hôm nay 25/12/2026 sẽ giúp tui có thêm nhiều khoảnh khắc ở bên và chăm sóc bà theo cách riêng của tui. Tui không ép buộc bà phải chọn hay trả lời vội gì đâu — xem xong bà cứ thoải mái kể cho tui nghe cảm nhận thật của bà nhé 🫶.",
        emphasis: ["chăm sóc bà theo cách riêng của tui", "cảm nhận thật của bà nhé"],
        highlight: "Cảm ơn bà vì những kỷ niệm thật đẹp này. Quyền lựa chọn luôn ở bà.",
        signature: "— Khôi, Giáng Sinh 25.12.2026 —",
        nextButtonText: "Mở bất ngờ cuối cùng 💗"
      }
    ]
  }
];

export const COMFORT_NOTES: string[] = [
  "Bà mạnh mẽ quen rồi nên hay quên là mình cũng được phép mệt. Hôm nay nghỉ ngơi chút đi nha 🫶",
  "Đừng tự so sánh mình với ai khác. Cá tính thẳng thắn và cái nét riêng của bà là thứ người khác muốn bắt chước cũng không được đâu 💗",
  "Nếu hôm nay có ai làm bà tụt mood, kể tui nghe đi — tui đứng về phe bà vô điều kiện 🗿",
  "Thở sâu một cái. Chuyện hôm nay tệ thì mai làm lại, còn bà vẫn luôn rất giỏi và rất xứng đáng được đối xử dịu dàng 🫶",
  "Đói thì đi ăn liền đi nha người đẹp, ăn no rồi mới có sức làm việc và mua mọi món màu hồng bà thích chứ 😋",
  "Có những lúc chẳng cần cố tỏ ra ổn đâu. Lúc nào muốn im lặng hoặc muốn than trời, cứ nhắn tui 🫣",
  "Nhắc nhẹ: bữa 13/12 bà cười tươi lắm, nhớ giữ nụ cười đó nha 😳",
  "Bà không cần phải vội vàng đưa ra quyết định gì cả. Tui vẫn ở đây, bình tĩnh và thật lòng 🫶"
];

export const CHRISTMAS_PRAYER = {
  badge: "HỒNG ÂN GIÁNG SINH • 25.12.2026",
  title: "Lời Nguyện Gửi Người Đẹp",
  verse: "Tình yêu thì nhẫn nại, hiền hậu… không giả dối, luôn tin tưởng và hy vọng.",
  verseRef: "— 1 Cr 13",
  paragraphs: [
    "Giáng Sinh là mùa của tình yêu Chúa trao ban, nên điều quý nhất tui muốn gửi cho Nguyễn Mỹ Phương chỉ là một lời cầu nguyện thật lòng.",
    "Nguyện xin Chúa Hài Đồng luôn ở cùng và ban cho bà thật nhiều bình an trong tâm hồn — đủ mạnh mẽ khi chênh vênh, đủ dịu dàng để thương lấy chính mình và bớt tự ti lại.",
    "Cầu chúc mọi dự định, việc học và công việc năm mới của bà đều được Chúa chúc lành, thuận lợi và dư dả đủ đầy, để bà luôn tự tin, tự chủ và thoải mái mua mọi món màu hồng mà bà thích 🫶.",
    "Chúc người đẹp một đêm Giáng Sinh thật an lành trong tình yêu và hồng ân của Chúa."
  ],
  signature: "— Khôi, cầu chúc bình an cho bà —"
};
