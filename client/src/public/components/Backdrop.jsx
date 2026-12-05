export function Backdrop({ backdropRef }) {
  return (
    <div className="backdrop" id="backdrop" aria-hidden="true" ref={backdropRef}>
      <div className="backdrop__pan">
        <picture className="backdrop__art" data-art="home">
          <source media="(max-aspect-ratio: 3/4)" srcSet="/assets/bg/home-p720.webp 720w, /assets/bg/home-p1080.webp 1080w" sizes="100vw" />
          <img data-bg="home" src="/assets/bg/home-1920.webp" srcSet="/assets/bg/home-1280.webp 1280w, /assets/bg/home-1920.webp 1920w, /assets/bg/home-2560.webp 2560w" sizes="100vw" alt="" decoding="async" fetchPriority="high" />
        </picture>
        <picture className="backdrop__art" data-art="about">
          <source media="(max-aspect-ratio: 3/4)" srcSet="/assets/bg/about-p720.webp 720w, /assets/bg/about-p1080.webp 1080w" sizes="100vw" />
          <img data-bg="about" fetchPriority="low" src="/assets/bg/about-1920.webp" srcSet="/assets/bg/about-1280.webp 1280w, /assets/bg/about-1920.webp 1920w" sizes="100vw" alt="" decoding="async" />
        </picture>
        <picture className="backdrop__art" data-art="news">
          <source media="(max-aspect-ratio: 3/4)" srcSet="/assets/bg/news-p720.webp 720w, /assets/bg/news-p1080.webp 1080w" sizes="100vw" />
          <img data-bg="news" fetchPriority="low" src="/assets/bg/news-1920.webp" srcSet="/assets/bg/news-1280.webp 1280w, /assets/bg/news-1920.webp 1920w, /assets/bg/news-2560.webp 2560w" sizes="100vw" alt="" decoding="async" />
        </picture>
        <picture className="backdrop__art" data-art="discography">
          <source media="(max-aspect-ratio: 3/4)" srcSet="/assets/bg/discography-p720.webp 720w, /assets/bg/discography-p1080.webp 1080w" sizes="100vw" />
          <img data-bg="discography" fetchPriority="low" src="/assets/bg/discography-1920.webp" srcSet="/assets/bg/discography-1280.webp 1280w, /assets/bg/discography-1920.webp 1920w" sizes="100vw" alt="" decoding="async" />
        </picture>
        <picture className="backdrop__art" data-art="gallery">
          <source media="(max-aspect-ratio: 3/4)" srcSet="/assets/bg/gallery-p720.webp 720w, /assets/bg/gallery-p1080.webp 1080w" sizes="100vw" />
          <img data-bg="gallery" fetchPriority="low" src="/assets/bg/gallery-1920.webp" srcSet="/assets/bg/gallery-1280.webp 1280w, /assets/bg/gallery-1920.webp 1920w" sizes="100vw" alt="" decoding="async" />
        </picture>
      </div>
    </div>
  );
}
