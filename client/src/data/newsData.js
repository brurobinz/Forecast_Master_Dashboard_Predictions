import news1 from "../assets/news/news1.jpg";
import news2 from "../assets/news/news2.jpg";
import news3 from "../assets/news/news3.jpg";
import news4 from "../assets/news/news4.jpg";
import news5 from "../assets/news/news5.jpg";
import news6 from "../assets/news/news6.jpg";
import news7 from "../assets/news/news7.jpg";
import news8 from "../assets/news/news8.jpg";
export const newsTabs = [
  { key: "general", label: "Tin tức / Sự kiện" },
  { key: "industry", label: "Tin ngành điện" },
];

export const newsData = {
  general: [
    {
      id: "general-1",
      category: "Tin tức EVNHANOI",
      title:
        "EVNHANOI lan tỏa thông điệp “Sáng tạo xanh – Tương lai xanh” hưởng ứng Giờ Trái đất 2026",
      date: "09/03/2026 08:00:03",
      summary:
        "Nhằm nâng cao nhận thức cộng đồng về sử dụng hiệu quả tài nguyên và bảo vệ môi trường, EVNHANOI tiếp tục triển khai nhiều hoạt động truyền thông và lan tỏa lối sống xanh trong xã hội.",
      image: news1,
      featured: true,
    },
    {
      id: "general-2",
      category: "Điều hành phụ tải",
      title:
        "Điều chỉnh phụ tải: “Chìa khóa vàng” cho doanh nghiệp Thủ đô trong cao điểm mùa hè",
      date: "06/03/2026 08:00:22",
      summary:
        "Trong bối cảnh nhu cầu điện tại Hà Nội tăng mạnh vào các tháng nắng nóng, chương trình điều chỉnh phụ tải tiếp tục đóng vai trò quan trọng trong việc tối ưu vận hành hệ thống điện.",
      image: news2,
      featured: true,
    },
    {
      id: "general-3",
      category: "Văn hóa doanh nghiệp",
      title: "EVNHANOI trong thời đại mới: đổi mới quản trị, nâng cao trải nghiệm khách hàng",
      date: "09/03/2026 10:45:27",
      summary:
        "EVNHANOI thúc đẩy chuyển đổi số toàn diện và đặt khách hàng làm trung tâm trong mọi hoạt động vận hành.",
      image: news3,
      featured: false,
    },
    {
      id: "general-4",
      category: "Hoạt động cộng đồng",
      title: "Lan tỏa yêu thương nhân dịp Xuân Bính Ngọ 2026",
      date: "11/02/2026 11:06:12",
      summary:
        "Nhiều chương trình an sinh xã hội được triển khai nhằm hỗ trợ các hoàn cảnh khó khăn trên địa bàn thành phố.",
      image: news4,
      featured: false,
    },
    {
      id: "general-5",
      category: "Chuyển đổi số",
      title: "Ứng dụng công nghệ số trong giám sát và vận hành lưới điện Hà Nội",
      date: "04/03/2026 14:18:00",
      summary:
        "Các nền tảng giám sát, phân tích dữ liệu và cảnh báo sớm giúp nâng cao hiệu quả quản lý vận hành.",
      image: news5,
      featured: false,
    },
    {
      id: "general-6",
      category: "Đại hội Điện lực",
      title: "Lãnh đạo Tập đoàn Điện lực Việt Nam làm việc với Tổng công ty Phát điện 1",
      date: "27/02/2026 08:30:10",
      summary:
        "Thành viên HĐTV Tập đoàn Điện lực Việt Nam (EVN) Đinh Thế Phúc vừa có buổi làm việc với Tổng công ty Phát điện 1 (EVNGENCO1) về tình hình thực hiện các chỉ tiêu sản xuất, kinh doanh 6 tháng đầu năm 2024 và thực hiện nhiệm vụ 6 tháng cuối năm.",
      image: news7,
      featured: false,
    },
  ],
  industry: [
    {
      id: "industry-1",
      category: "Tin ngành điện",
      title: "Xu hướng tối ưu phụ tải điện và quản lý nhu cầu trong đô thị lớn",
      date: "03/03/2026 09:10:00",
      summary:
        "Các thành phố lớn đang tăng cường giải pháp quản lý nhu cầu điện nhằm giảm áp lực cho hệ thống trong giờ cao điểm.",
      image: news6,
      featured: true,
    },
    {
      id: "industry-2",
      category: "Năng lượng xanh",
      title: "Hệ thống điện hướng tới phát triển bền vững với dữ liệu và AI",
      date: "02/03/2026 16:00:00",
      summary:
        "AI và phân tích dữ liệu ngày càng trở thành công cụ trọng tâm trong dự báo phụ tải và tối ưu vận hành hệ thống điện.",
      image: news3,
      featured: true,
    },
    {
      id: "industry-3",
      category: "Vận hành hệ thống",
      title: "Tăng cường hiện đại hóa hạ tầng giám sát lưới điện phân phối",
      date: "01/03/2026 13:22:11",
      summary:
        "Hạ tầng đo đếm và giám sát thời gian thực là nền tảng cho hệ thống điện thông minh trong tương lai.",
      image: news2,
      featured: false,
    },
    {
      id: "industry-4",
      category: "Dự báo phụ tải",
      title: "Mô hình học máy trong bài toán dự báo tiêu thụ điện đa chân trời",
      date: "28/02/2026 17:40:55",
      summary:
        "Các mô hình như XGBoost, LSTM và PatchTST đang được ứng dụng mạnh trong bài toán dự báo điện năng.",
      image: news1,
      featured: false,
    },
    {
      id: "industry-5",
      category: "Thị trường điện",
      title: "Vai trò của dữ liệu trong nâng cao hiệu quả điều hành ngành điện",
      date: "27/02/2026 08:30:10",
      summary:
        "Khai thác dữ liệu tốt giúp nâng cao năng lực điều hành, dự báo và hỗ trợ ra quyết định trong ngành điện.",
      image: news4,
      featured: false,
    },
    {
      id: "industry-6",
      category: "Doanh nghiệp hiện nay",
      title: "Tổng Công ty Điện lực miền Nam có tân Chủ tịch Hội đồng thành viên",
      date: "27/02/2026 08:30:10",
      summary:
        "Thay mặt EVN, ông Dương Quang Thành – Bí thư Đảng ủy, Chủ tịch Hội đồng thành viên - đã trao quyết định của Hội đồng thành viên EVN về việc điều động và bổ nhiệm ông Lê Văn Trang, Phó Tổng Giám đốc Tổng công ty Điện lực miền Bắc (EVNNPC), giữ chức Chủ tịch Hội đồng thành viên EVNSPC, thay ông Nguyễn Văn Hợp vừa nghỉ chế độ trước đó.",
      image: news8,
      featured: false,
    },
  ],
};