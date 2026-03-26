import { useMemo, useState } from "react";
import "./FeaturedNewsSection.css";
import { newsData, newsTabs } from "../../data/newsData";

function NewsLargeCard({ item }) {
  return (
    <article className="featured-news__large-card">
      <div className="featured-news__large-image-wrap">
        <img
          src={item.image}
          alt={item.title}
          className="featured-news__large-image"
        />
      </div>

      <div className="featured-news__large-content">
        <span className="featured-news__category">{item.category}</span>
        <h3 className="featured-news__large-title">{item.title}</h3>
        <time className="featured-news__date">{item.date}</time>
        <p className="featured-news__summary">{item.summary}</p>
      </div>
    </article>
  );
}

function NewsSmallCard({ item }) {
  return (
    <article className="featured-news__small-card">
      <div className="featured-news__small-thumb-wrap">
        <img
          src={item.image}
          alt={item.title}
          className="featured-news__small-thumb"
        />
      </div>

      <div className="featured-news__small-content">
        <span className="featured-news__category">{item.category}</span>
        <h4 className="featured-news__small-title">{item.title}</h4>
        <time className="featured-news__date">{item.date}</time>
      </div>
    </article>
  );
}

export default function FeaturedNewsSection() {
  const [activeTab, setActiveTab] = useState("general");

  const { featuredItems, secondaryItems } = useMemo(() => {
    const items = newsData[activeTab] || [];
    const featured = items.filter((item) => item.featured).slice(0, 2);
    const secondary = items.filter((item) => !item.featured).slice(0, 4);

    return {
      featuredItems: featured,
      secondaryItems: secondary,
    };
  }, [activeTab]);

  return (
    <section className="featured-news">
      <div className="featured-news__header">
        <div className="featured-news__tabs" role="tablist" aria-label="News tabs">
          {newsTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.key}
              className={`featured-news__tab ${
                activeTab === tab.key ? "is-active" : ""
              }`}
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="featured-news__body">
        <div className="featured-news__left">
          {featuredItems.map((item) => (
            <NewsLargeCard key={item.id} item={item} />
          ))}
        </div>

        <div className="featured-news__right">
          {secondaryItems.map((item) => (
            <NewsSmallCard key={item.id} item={item} />
          ))}
        </div>
      </div>
    </section>
  );
}