import supportCenterImg from "../assets/contact/support-center.jpg";
import mobileAppImg from "../assets/contact/mobile-app.png";
import zaloBannerImg from "../assets/contact/zalo-banner.jpg";

import facebookIcon from "../assets/contact/facebook-icon.png";
import phoneIcon from "../assets/contact/phone-icon.png";
import locationIcon from "../assets/contact/location-icon.png";
import emailIcon from "../assets/contact/email-icon.png";
import serviceIcon from "../assets/contact/service-icon.png";
import chatbotIcon from "../assets/contact/chatbot-icon.png";

export const contactQuickItems = [
  {
    id: "support-center",
    type: "hero",
    titleTop: "Trung tâm",
    titleMain: "Chăm sóc khách hàng",
    description:
      "Hỗ trợ thông tin, giải đáp dịch vụ và kết nối khách hàng nhanh chóng.",
    image: supportCenterImg,
    href: "#cham-soc-khach-hang",
  },
  {
    id: "fanpage",
    type: "small",
    titleTop: "Fanpage chính thức",
    titleMain: "Phạm Hùng Cường",
    description: "Cập nhật thông báo và hoạt động mới nhất.",
    icon: facebookIcon,
    href: "#fanpage",
  },
  {
    id: "mobile-app",
    type: "feature",
    titleTop: "Ứng dụng",
    titleMain: "EVNHANOI",
    description: "Theo dõi điện năng, hóa đơn và dịch vụ trên thiết bị di động.",
    image: mobileAppImg,
    href: "#ung-dung",
  },
  {
    id: "hotline",
    type: "small",
    titleTop: "Hỗ trợ 24/7",
    titleMain: "0969 726 655",
    description: "Tổng đài hỗ trợ khách hàng liên tục.",
    icon: phoneIcon,
    href: "tel:0969726655",
  },
  {
    id: "transaction-office",
    type: "small",
    titleTop: "Phòng giao dịch",
    titleMain: "Khách hàng",
    description: "Tra cứu địa điểm giao dịch và hỗ trợ trực tiếp.",
    icon: locationIcon,
    href: "#phong-giao-dich",
  },
  {
    id: "email",
    type: "small",
    titleTop: "Hộp thư điện tử",
    titleMain: "cuongmp40@gmail.com",
    description: "Tiếp nhận phản hồi và yêu cầu hỗ trợ qua email.",
    icon: emailIcon,
    href: "mailto:cuongmp40@gmail.com",
  },
  {
    id: "public-service",
    type: "small",
    titleTop: "Cổng kết nối",
    titleMain: "Dịch vụ công quốc gia",
    description: "Kết nối các thủ tục và dịch vụ điện trực tuyến.",
    icon: serviceIcon,
    href: "#dich-vu-cong",
  },
  {
    id: "chatbot",
    type: "small",
    titleTop: "Trợ lý thông minh",
    titleMain: "CHATBOT",
    description: "Tư vấn tự động và hỗ trợ tra cứu nhanh.",
    icon: chatbotIcon,
    href: "#chatbot",
  },
  {
    id: "zalo",
    type: "hero-secondary",
    titleTop: "Zalo Official Account",
    titleMain: "EVNHANOI",
    description: "Theo dõi thông báo, tra cứu và kết nối dịch vụ qua Zalo.",
    image: zaloBannerImg,
    href: "#zalo",
  },
];