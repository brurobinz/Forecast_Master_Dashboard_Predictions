import "./ContactQuickSection.css";
import { contactQuickItems } from "../../data/contactQuickData";

function ContactCard({ item }) {
  const isImageCard = item.type === "hero" || item.type === "feature" || item.type === "hero-secondary";

  return (
    <a
      href={item.href}
      className={`contact-quick__card contact-quick__card--${item.type}`}
    >
      {isImageCard ? (
        <>
          <div className="contact-quick__image-wrap">
            <img
              src={item.image}
              alt={item.titleMain}
              className="contact-quick__image"
            />
          </div>
          <div className="contact-quick__overlay" />
        </>
      ) : null}

      <div className="contact-quick__content">
        <span className="contact-quick__label">{item.titleTop}</span>
        <h3 className="contact-quick__title">{item.titleMain}</h3>
        <p className="contact-quick__desc">{item.description}</p>
      </div>

      {!isImageCard && item.icon ? (
        <div className="contact-quick__icon-wrap">
          <img
            src={item.icon}
            alt={item.titleTop}
            className="contact-quick__icon"
          />
        </div>
      ) : null}
    </a>
  );
}

export default function ContactQuickSection() {
  const hero = contactQuickItems.find((item) => item.id === "support-center");
  const feature = contactQuickItems.find((item) => item.id === "mobile-app");
  const heroSecondary = contactQuickItems.find((item) => item.id === "zalo");

  const smallMiddleTop = contactQuickItems.filter((item) =>
    ["fanpage", "hotline"].includes(item.id)
  );

  const smallLeftBottom = contactQuickItems.filter((item) =>
    ["transaction-office", "public-service"].includes(item.id)
  );

  const smallMiddleBottom = contactQuickItems.filter((item) =>
    ["email", "chatbot"].includes(item.id)
  );

  return (
    <section className="contact-quick">
      <div className="contact-quick__header">
        <div>
          <span className="contact-quick__eyebrow">24/7</span>
          <h2 className="contact-quick__heading">Kết nối dịch vụ và hỗ trợ khách hàng</h2>
        </div>
        <p className="contact-quick__intro">
          Cung cấp các kênh hỗ trợ, liên hệ và kết nối dịch vụ quan trọng theo
          cách trực quan, hiện đại và dễ sử dụng.
        </p>
      </div>

      <div className="contact-quick__grid">
        <div className="contact-quick__col contact-quick__col--left-top">
          {hero && <ContactCard item={hero} />}
        </div>

        <div className="contact-quick__col contact-quick__col--middle-top">
          {smallMiddleTop.map((item) => (
            <ContactCard key={item.id} item={item} />
          ))}
        </div>

        <div className="contact-quick__col contact-quick__col--right-top">
          {feature && <ContactCard item={feature} />}
        </div>

        <div className="contact-quick__col contact-quick__col--left-bottom">
          {smallLeftBottom.map((item) => (
            <ContactCard key={item.id} item={item} />
          ))}
        </div>

        <div className="contact-quick__col contact-quick__col--middle-bottom">
          {smallMiddleBottom.map((item) => (
            <ContactCard key={item.id} item={item} />
          ))}
        </div>

        <div className="contact-quick__col contact-quick__col--right-bottom">
          {heroSecondary && <ContactCard item={heroSecondary} />}
        </div>
      </div>
    </section>
  );
}